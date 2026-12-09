import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDatabase, migrate } from "../src/db";

const MIGRATIONS_DIR = path.resolve(__dirname, "..", "migrations");

describe("migrações", () => {
  let tempDir: string;
  let dbPath: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "shortener-migrations-"));
    dbPath = path.join(tempDir, "app.db");
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("migração 002 aborta com mensagem clara se houver colisão ignorando a caixa, sem apagar dados", () => {
    // Banco só com a migração 001 + códigos que colidem em lower(code).
    const db = new Database(dbPath);
    db.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, "001_create_links.sql"), "utf8"));
    db.pragma("user_version = 1");
    const insert = db.prepare(
      "INSERT INTO links (code, original_url, clicks, created_at) VALUES (?, ?, 0, ?)"
    );
    insert.run("Promo", "https://exemplo.com/a", new Date().toISOString());
    insert.run("promo", "https://exemplo.com/b", new Date().toISOString());

    expect(() => migrate(db, MIGRATIONS_DIR)).toThrow(/Migração 002 abortada/);
    expect((db.prepare("SELECT COUNT(*) AS total FROM links").get() as { total: number }).total).toBe(2);
    db.close();
  });

  it("migração 002 aplica índice único em lower(code) sem colisões", () => {
    const db = createDatabase(dbPath, MIGRATIONS_DIR);
    db.prepare("INSERT INTO links (code, original_url, clicks, created_at) VALUES (?, ?, 0, ?)")
      .run("Promo", "https://exemplo.com/a", new Date().toISOString());

    expect(() =>
      db
        .prepare("INSERT INTO links (code, original_url, clicks, created_at) VALUES (?, ?, 0, ?)")
        .run("promo", "https://exemplo.com/b", new Date().toISOString())
    ).toThrow(/UNIQUE constraint failed/);
    db.close();
  });
});
