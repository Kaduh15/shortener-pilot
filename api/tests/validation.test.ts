import { describe, expect, it } from "vitest";
import { MAX_URL_LENGTH, validateUrl } from "../src/validation";

describe("validateUrl", () => {
  it("aceita http e https válidos", () => {
    expect(validateUrl("https://exemplo.com/caminho")).toEqual({
      ok: true,
      url: "https://exemplo.com/caminho",
    });
    expect(validateUrl("http://exemplo.com")).toEqual({ ok: true, url: "http://exemplo.com" });
  });

  it("normaliza espaços nas bordas", () => {
    expect(validateUrl("  https://exemplo.com  ")).toEqual({
      ok: true,
      url: "https://exemplo.com",
    });
  });

  it.each([
    [undefined],
    [null],
    [""],
    ["   "],
    ["exemplo.com"],
    ["nao e url"],
    ["ftp://exemplo.com"],
    ["javascript:alert(1)"],
    ["data:text/html,<h1>x</h1>"],
    ["file:///etc/passwd"],
  ])("rejeita entrada inválida: %s", (value) => {
    expect(validateUrl(value)).toEqual({ ok: false });
  });

  it("rejeita URL acima de 2048 caracteres", () => {
    const longUrl = `https://exemplo.com/${"a".repeat(MAX_URL_LENGTH)}`;
    expect(validateUrl(longUrl)).toEqual({ ok: false });
  });
});
