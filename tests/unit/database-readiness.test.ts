import { describe, expect, it, vi } from "vitest";
import { createReadinessCheck } from "@/server/database/readiness";

describe("database readiness", () => {
  it("shares concurrent probes and caches success", async () => {
    let time = 0;
    const probe = vi.fn(async () => true);
    const check = createReadinessCheck(probe, () => time);

    expect(await Promise.all([check(), check(), check()])).toEqual([true, true, true]);
    expect(await check()).toBe(true);
    expect(probe).toHaveBeenCalledTimes(1);

    time = 10_001;
    expect(await check()).toBe(true);
    expect(probe).toHaveBeenCalledTimes(2);
  });

  it("caches failure briefly and allows recovery", async () => {
    let time = 0;
    const probe = vi.fn<() => Promise<boolean>>()
      .mockRejectedValueOnce(new Error("private database failure"))
      .mockResolvedValue(true);
    const check = createReadinessCheck(probe, () => time);
    expect(await check()).toBe(false);
    expect(await check()).toBe(false);
    expect(probe).toHaveBeenCalledTimes(1);
    time = 10_001;
    expect(await check()).toBe(true);
    expect(probe).toHaveBeenCalledTimes(2);
  });
});
