import { Redis } from "@upstash/redis";
import { cacheInventoryData, type WheelInventoryRecord } from "../inventorySync";

jest.mock("@upstash/redis", () => ({ Redis: jest.fn() }));

const redisConstructor = Redis as jest.Mock;

function record(index: number): WheelInventoryRecord {
  return {
    sku: `SKU-${index}`,
    inventoryType: "STOCK",
    totalQty: 4,
    mapPrice: null,
    msrp: null,
    brand: null,
    style: null,
    runDate: null,
  };
}

describe("wheel inventory Redis batches", () => {
  const previousUrl = process.env.UPSTASH_REDIS_REST_URL;
  const previousToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  beforeEach(() => {
    process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
    redisConstructor.mockReset();
  });

  afterAll(() => {
    if (previousUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = previousUrl;
    if (previousToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = previousToken;
  });

  it.each([1000, 1001])("writes each of %i records exactly once", async (size) => {
    const executedKeys: string[] = [];
    const pipelines: Array<{ exec: jest.Mock }> = [];
    redisConstructor.mockImplementation(() => ({
      pipeline: () => {
        const queuedKeys: string[] = [];
        const pipeline = {
          set: (key: string) => { queuedKeys.push(key); },
          length: () => queuedKeys.length,
          // Match Upstash's behavior: exec does not clear the queued commands.
          exec: jest.fn(async () => { executedKeys.push(...queuedKeys); }),
        };
        pipelines.push(pipeline);
        return pipeline;
      },
    }));

    const count = await cacheInventoryData(Array.from({ length: size }, (_, i) => record(i)));

    expect(count).toBe(size);
    expect(executedKeys).toHaveLength(size);
    expect(new Set(executedKeys).size).toBe(size);
    expect(pipelines.reduce((total, pipeline) => total + pipeline.exec.mock.calls.length, 0))
      .toBe(Math.ceil(size / 1000));
  });
});
