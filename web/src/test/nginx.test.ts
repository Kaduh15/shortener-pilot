import { describe, expect, it } from "vitest";
import nginxConf from "../../nginx.conf?raw";

// Regressão do bug em produção: /stats (um segmento) era capturado pela regex
// de código curto e chegava à API como se "stats" fosse um código de link.
describe("nginx.conf: rotas SPA de um segmento", () => {
  it("serve /stats pela SPA com exceção exata", () => {
    const match = nginxConf.match(/location\s*=\s*\/stats\s*\{([^}]*)\}/);
    expect(match, "falta location = /stats").not.toBeNull();
    expect(match?.[1]).toContain("try_files $uri /index.html");
  });

  it("declara a exceção de /stats antes da regex de código curto", () => {
    const statsIndex = nginxConf.search(/location\s*=\s*\/stats\s*\{/);
    const shortCodeIndex = nginxConf.search(
      /location\s*~\s*\^\/\[A-Za-z0-9_-\]\+\$/,
    );
    expect(statsIndex, "falta location = /stats").toBeGreaterThanOrEqual(0);
    expect(shortCodeIndex, "falta a regex de código curto").toBeGreaterThanOrEqual(0);
    expect(statsIndex).toBeLessThan(shortCodeIndex);
  });
});
