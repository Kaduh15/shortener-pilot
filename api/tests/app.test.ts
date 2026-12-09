import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { createDatabase } from "../src/db";
import { createLink, findByCode } from "../src/links";

const BASE_URL = "https://sho.rt";

function countLinks(db: Database.Database): number {
  return (db.prepare("SELECT COUNT(*) AS total FROM links").get() as { total: number }).total;
}

describe("API de links", () => {
  let db: Database.Database;
  let tempDir: string;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "shortener-"));
    db = createDatabase(path.join(tempDir, "app.db"));
    app = createApp({ db, baseUrl: BASE_URL });
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("GET /health responde ok", async () => {
    const response = await request(app).get("/health").expect(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  describe("POST /api/links", () => {
    it("cria link com URL válida e retorna 201", async () => {
      const response = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/caminho" })
        .expect(201);

      expect(response.body).toMatchObject({
        originalUrl: "https://exemplo.com/caminho",
        clicks: 0,
      });
      expect(response.body.code).toMatch(/^[0-9A-Za-z]{7}$/);
      expect(response.body.shortUrl).toBe(`${BASE_URL}/${response.body.code}`);
      expect(countLinks(db)).toBe(1);
    });

    it.each([
      ["vazia", ""],
      ["só espaços", "   "],
      ["sem protocolo", "exemplo.com"],
      ["texto qualquer", "nao e url"],
      ["protocolo não permitido", "ftp://exemplo.com"],
      ["javascript:", "javascript:alert(1)"],
      ["data:", "data:text/html,<h1>x</h1>"],
    ])("rejeita URL %s com 400 e não cria registro", async (_label, url) => {
      const response = await request(app).post("/api/links").send({ url }).expect(400);

      expect(response.body).toEqual({ error: "Informe uma URL válida." });
      expect(countLinks(db)).toBe(0);
    });

    it("rejeita corpo sem o campo url", async () => {
      const response = await request(app).post("/api/links").send({}).expect(400);
      expect(response.body).toEqual({ error: "Informe uma URL válida." });
      expect(countLinks(db)).toBe(0);
    });

    it("rejeita JSON malformado com a mesma mensagem", async () => {
      const response = await request(app)
        .post("/api/links")
        .set("Content-Type", "application/json")
        .send("{ url: ")
        .expect(400);
      expect(response.body).toEqual({ error: "Informe uma URL válida." });
    });

    it("urls iguais recebem códigos diferentes", async () => {
      const first = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/mesma" })
        .expect(201);
      const second = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/mesma" })
        .expect(201);

      expect(first.body.code).not.toBe(second.body.code);
      expect(countLinks(db)).toBe(2);
    });
  });

  describe("POST /api/links com nome personalizado", () => {
    it("cria com nome válido, redireciona e soma clique", async () => {
      const created = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/promo", customCode: "MinhaPromo" })
        .expect(201);

      expect(created.body).toMatchObject({
        code: "MinhaPromo",
        shortUrl: `${BASE_URL}/MinhaPromo`,
        originalUrl: "https://exemplo.com/promo",
        clicks: 0,
      });

      const redirect = await request(app).get("/MinhaPromo").expect(302);
      expect(redirect.headers.location).toBe("https://exemplo.com/promo");

      const details = await request(app).get("/api/links/MinhaPromo").expect(200);
      expect(details.body.clicks).toBe(1);
    });

    it.each([
      ["ausente", undefined],
      ["vazia", ""],
      ["só espaços", "   "],
    ])("sem nome (%s) gera código automático como antes", async (_label, customCode) => {
      const body: Record<string, string> = { url: "https://exemplo.com/auto" };
      if (customCode !== undefined) {
        body.customCode = customCode;
      }
      const created = await request(app).post("/api/links").send(body).expect(201);
      expect(created.body.code).toMatch(/^[0-9A-Za-z]{7}$/);
      expect(created.body.shortUrl).toBe(`${BASE_URL}/${created.body.code}`);
    });

    it("duplicado exato retorna 409 sem criar nem sobrescrever", async () => {
      await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/original", customCode: "Promo" })
        .expect(201);

      const conflict = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/outra", customCode: "Promo" })
        .expect(409);
      expect(conflict.body).toEqual({ error: "Esse nome já está em uso. Escolha outro nome." });
      expect(countLinks(db)).toBe(1);

      const redirect = await request(app).get("/Promo").expect(302);
      expect(redirect.headers.location).toBe("https://exemplo.com/original");
    });

    it("duplicado variando só a caixa retorna 409", async () => {
      await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/original", customCode: "Promocao" })
        .expect(201);

      const conflict = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/outra", customCode: "promocao" })
        .expect(409);
      expect(conflict.body).toEqual({ error: "Esse nome já está em uso. Escolha outro nome." });
      expect(countLinks(db)).toBe(1);
    });

    it.each([
      ["curto demais", "ab"],
      ["longo demais", "a".repeat(31)],
      ["com espaço interno", "minha promo"],
      ["com acento", "promoção"],
      ["com barra", "minha/promo"],
      ["com ponto", "minha.promo"],
    ])("nome inválido (%s) retorna 400 com mensagem e não cria registro", async (_label, customCode) => {
      const response = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/x", customCode })
        .expect(400);
      expect(response.body.error).toContain("Nome inválido.");
      expect(countLinks(db)).toBe(0);
    });

    it.each(["stats", "API", "health", "Assets"])(
      "nome reservado (%s) retorna 400 sem criar registro",
      async (customCode) => {
        const response = await request(app)
          .post("/api/links")
          .send({ url: "https://exemplo.com/x", customCode })
          .expect(400);
        expect(response.body).toEqual({ error: "Esse nome é reservado. Escolha outro nome." });
        expect(countLinks(db)).toBe(0);
      }
    );
  });

  describe("GET /:code", () => {
    it("redireciona 302 para a URL original com Cache-Control no-store", async () => {
      const created = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/destino" })
        .expect(201);

      const response = await request(app).get(`/${created.body.code}`).expect(302);
      expect(response.headers.location).toBe("https://exemplo.com/destino");
      expect(response.headers["cache-control"]).toBe("no-store");
    });

    it("soma exatamente +1 por acesso válido", async () => {
      const created = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/contar" })
        .expect(201);
      const { code } = created.body;

      await request(app).get(`/${code}`).expect(302);
      await request(app).get(`/${code}`).expect(302);
      await request(app).get(`/${code}`).expect(302);

      const details = await request(app).get(`/api/links/${code}`).expect(200);
      expect(details.body.clicks).toBe(3);
    });

    it("não conta cliques concorrentes a menos", async () => {
      const created = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/concorrente" })
        .expect(201);
      const { code } = created.body;

      await Promise.all(Array.from({ length: 10 }, () => request(app).get(`/${code}`)));

      const details = await request(app).get(`/api/links/${code}`).expect(200);
      expect(details.body.clicks).toBe(10);
    });
  });

  describe("GET /:code inexistente", () => {
    it("retorna 404 com página de erro, sem redirecionar e sem contar clique", async () => {
      const created = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/existente" })
        .expect(201);

      const response = await request(app).get("/codigoInexistente").expect(404);
      expect(response.headers.location).toBeUndefined();
      expect(response.headers["content-type"]).toContain("text/html");
      expect(response.text).toContain("Link não encontrado");
      expect(response.text).toContain('href="/"');

      const details = await request(app).get(`/api/links/${created.body.code}`).expect(200);
      expect(details.body.clicks).toBe(0);
      expect(countLinks(db)).toBe(1);
    });
  });

  describe("GET /api/links/:code", () => {
    it("retorna os dados do link incluindo createdAt ISO-8601", async () => {
      const created = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/detalhe" })
        .expect(201);

      const response = await request(app).get(`/api/links/${created.body.code}`).expect(200);
      expect(response.body).toMatchObject({
        code: created.body.code,
        shortUrl: `${BASE_URL}/${created.body.code}`,
        originalUrl: "https://exemplo.com/detalhe",
        clicks: 0,
      });
      expect(new Date(response.body.createdAt).toISOString()).toBe(response.body.createdAt);
    });

    it("retorna 404 para código inexistente", async () => {
      const response = await request(app).get("/api/links/naoExiste").expect(404);
      expect(response.body).toEqual({ error: "Link não encontrado." });
    });
  });

  describe("GET /api/links", () => {
    it("retorna lista vazia com 200 quando não há links", async () => {
      const response = await request(app).get("/api/links").expect(200);
      expect(response.body).toEqual({ links: [] });
    });

    it("retorna todos os links do mais recente para o mais antigo, com valores reais do banco", async () => {
      const first = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/primeiro" })
        .expect(201);
      const second = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/segundo" })
        .expect(201);
      const third = await request(app)
        .post("/api/links")
        .send({ url: "https://exemplo.com/terceiro" })
        .expect(201);

      // Um acesso no link do meio para conferir o contador real na listagem.
      await request(app).get(`/${second.body.code}`).expect(302);

      // Valores persistidos, conferidos direto no SQLite.
      const rows = db
        .prepare("SELECT code, original_url, clicks, created_at FROM links ORDER BY id ASC")
        .all() as Array<{
        code: string;
        original_url: string;
        clicks: number;
        created_at: string;
      }>;
      expect(rows).toHaveLength(3);

      const response = await request(app).get("/api/links").expect(200);
      expect(response.body.links).toHaveLength(3);
      expect(response.body.links.map((link: { code: string }) => link.code)).toEqual([
        third.body.code,
        second.body.code,
        first.body.code,
      ]);
      expect(response.body.links[0]).toEqual({
        code: rows[2].code,
        shortUrl: `${BASE_URL}/${rows[2].code}`,
        originalUrl: rows[2].original_url,
        clicks: rows[2].clicks,
        createdAt: rows[2].created_at,
      });
      expect(response.body.links[1]).toMatchObject({
        code: second.body.code,
        shortUrl: `${BASE_URL}/${second.body.code}`,
        originalUrl: "https://exemplo.com/segundo",
        clicks: 1,
      });
      expect(response.body.links[2]).toMatchObject({
        code: first.body.code,
        originalUrl: "https://exemplo.com/primeiro",
        clicks: 0,
      });
    });
  });
});

describe("colisão de códigos", () => {
  it("retorna o id real do registro criado", () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "shortener-id-"));
    const db = createDatabase(path.join(tempDir, "app.db"));

    try {
      const first = createLink(db, "https://exemplo.com/1", () => "AAAAAAA");
      const second = createLink(db, "https://exemplo.com/2", () => "BBBBBBB");

      expect(first.id).toBe(1);
      expect(second.id).toBe(2);
      expect(findByCode(db, first.code)?.id).toBe(first.id);
      expect(findByCode(db, second.code)?.id).toBe(second.id);
    } finally {
      db.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("tenta outro código quando o banco já tem o código sorteado", () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "shortener-collision-"));
    const db = createDatabase(path.join(tempDir, "app.db"));
    const sequence = ["AAAAAAA", "AAAAAAA", "BBBBBBB"];
    let index = 0;
    const generator = () => sequence[index++];

    try {
      const first = createLink(db, "https://exemplo.com/1", generator);
      const second = createLink(db, "https://exemplo.com/2", generator);

      expect(first.code).toBe("AAAAAAA");
      expect(second.code).toBe("BBBBBBB");
      expect(findByCode(db, "AAAAAAA")?.originalUrl).toBe("https://exemplo.com/1");
      expect(findByCode(db, "BBBBBBB")?.originalUrl).toBe("https://exemplo.com/2");
    } finally {
      db.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("desiste após 5 colisões e não grava registro extra", () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "shortener-collision-"));
    const db = createDatabase(path.join(tempDir, "app.db"));

    try {
      createLink(db, "https://exemplo.com/1", () => "FIXED00");
      expect(() =>
        createLink(db, "https://exemplo.com/2", () => "FIXED00", 5)
      ).toThrow();
      expect(countLinks(db)).toBe(1);
    } finally {
      db.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
