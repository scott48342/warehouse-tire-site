import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import pg from "pg";

export const runtime = "nodejs";

const clean = (value: unknown) => String(value ?? "").trim();
const norm = (value: unknown) => clean(value).toUpperCase().replace(/[^A-Z0-9]/g, "");
const partKey = (value: unknown) => clean(value).toUpperCase().replace(/\s+/g, "");
const money = (value: unknown) => value == null || value === "" ? null : Number(value);
let pool: pg.Pool | null = null;

function allowed(req: Request) {
  const url = new URL(req.url);
  if (url.hostname !== "pos.warehousetiredirect.com" && process.env.NODE_ENV !== "development") return false;
  const expected = process.env.WTD_COMPETITOR_QUOTES_TOKEN;
  const supplied = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  if (!expected || !supplied) return false;
  const a = Buffer.from(supplied), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function validate(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const kind = r.kind, retailer = r.retailer;
  const date = new Date(clean(r.checkedAt));
  const qty = kind === "installed" ? Number(r.qty) : null;
  const amount = kind === "not_carried" ? null : money(r.amount);
  const protectionAmount = money(r.protectionAmount);
  if (!["belle", "walmart", "discount"].includes(clean(retailer)) || !["installed", "tire", "not_carried"].includes(clean(kind))) return null;
  if (![r.brand, r.part, r.model, r.size, r.location].every(v => clean(v).length > 0 && clean(v).length <= 120)) return null;
  if (!Number.isFinite(date.getTime()) || date.getTime() > Date.now() + 86400000) return null;
  if (kind === "installed" && (!Number.isInteger(qty) || qty! < 1 || qty! > 40)) return null;
  if (kind !== "not_carried" && (amount == null || !Number.isFinite(amount) || amount <= 0 || amount >= 100000)) return null;
  if (protectionAmount != null && (!Number.isFinite(protectionAmount) || protectionAmount <= 0 || protectionAmount >= 100000)) return null;
  if (kind === "not_carried" && (retailer !== "discount" || r.confirmed !== true || r.availability !== "unavailable" || r.amount != null || r.qty != null || r.protectionAmount != null)) return null;
  if (r.confirmed !== true) return null;
  const record = { ...r, checkedAt: date.toISOString() };
  const key = [norm(r.brand) + "|" + partKey(r.part), retailer, norm(r.location), qty || 0, kind].join("|");
  return { key, record };
}

async function table() {
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) throw new Error("Missing quote database connection");
  const db = pool ||= new pg.Pool({ connectionString, ssl: { rejectUnauthorized: false }, max: 3 });
  await db.query(`CREATE TABLE IF NOT EXISTS staff_competitor_quotes (
    quote_key text PRIMARY KEY,
    record_json jsonb NOT NULL,
    checked_at timestamptz NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now()
  )`);
  return db;
}

export async function GET(req: Request) {
  if (!allowed(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const db = await table();
    const result = await db.query("SELECT record_json FROM staff_competitor_quotes ORDER BY checked_at DESC LIMIT 20000");
    return NextResponse.json({ schema: 1, records: result.rows.map(row => row.record_json) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[staff/competitor-quotes] GET", error);
    return NextResponse.json({ error: "Quote storage unavailable" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!allowed(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    if (body?.schema !== 1 || !Array.isArray(body.records) || body.records.length < 1 || body.records.length > 1000) {
      return NextResponse.json({ error: "Invalid quote batch" }, { status: 400 });
    }
    const records = body.records.map(validate);
    if (records.some((record: ReturnType<typeof validate>) => !record)) return NextResponse.json({ error: "Invalid quote record" }, { status: 400 });
    const db = await table();
    const client = await db.connect();
    let updated = 0;
    try {
      await client.query("BEGIN");
      for (const item of records) {
        const result = await client.query(`INSERT INTO staff_competitor_quotes (quote_key, record_json, checked_at)
          VALUES ($1, $2::jsonb, $3::timestamptz)
          ON CONFLICT (quote_key) DO UPDATE SET record_json = EXCLUDED.record_json,
            checked_at = EXCLUDED.checked_at, received_at = now()
          WHERE staff_competitor_quotes.checked_at < EXCLUDED.checked_at`,
          [item!.key, JSON.stringify(item!.record), item!.record.checkedAt]);
        updated += result.rowCount || 0;
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
    return NextResponse.json({ ok: true, received: records.length, updated });
  } catch (error) {
    console.error("[staff/competitor-quotes] POST", error);
    return NextResponse.json({ error: "Quote save failed" }, { status: 500 });
  }
}
