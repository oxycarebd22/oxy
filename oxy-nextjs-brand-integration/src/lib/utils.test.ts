import { describe, it, expect } from "@jest/globals";

describe("basic utils", () => {
  it("should pass a simple test", () => {
    expect(1 + 1).toBe(2);
  });

  it("should validate string operations", () => {
    expect("hello".toUpperCase()).toBe("HELLO");
  });
});
