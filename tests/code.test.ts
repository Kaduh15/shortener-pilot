import { describe, expect, it } from "vitest";
import { CODE_LENGTH, generateCode } from "../src/code";

const BASE62 = /^[0-9A-Za-z]+$/;

describe("generateCode", () => {
  it("gera código com 7 caracteres base62", () => {
    for (let i = 0; i < 200; i += 1) {
      const code = generateCode();
      expect(code).toHaveLength(CODE_LENGTH);
      expect(code).toMatch(BASE62);
    }
  });

  it("mapeia bytes determinísticos para o alfabeto base62", () => {
    const code = generateCode(() => Buffer.from([0, 1, 9, 10, 35, 36, 61]));
    expect(code).toBe("019AZaz");
  });

  it("rejeita fonte de bytes curta", () => {
    expect(() => generateCode(() => Buffer.from([1, 2]))).toThrow();
  });
});
