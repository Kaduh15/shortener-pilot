import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const MIGRATIONS_DIR = path.resolve(__dirname, "..", "migrations");

/**
 * Aplica as migrações .sql da pasta migrations em ordem de nome.
 * A versão atual fica em PRAGMA user_version, então cada arquivo roda uma vez.
 */
export function migrate(db: Database.Database, migrationsDir: string = MIGRATIONS_DIR): void {
  const currentVersion = db.pragma("user_version", { simple: true }) as number;
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  files.forEach((file, index) => {
    const version = index + 1;
    if (version <= currentVersion) {
      return;
    }
    // A migração 002 cria índice UNIQUE em lower(code): se já houver códigos
    // que colidem ignorando a caixa, abortar com mensagem clara, sem apagar
    // ou alterar dados, em vez de deixar o erro cru do SQLite.
    if (file.startsWith("002")) {
      const collisions = db
        .prepare(
          "SELECT lower(code) AS lowered, COUNT(*) AS total FROM links GROUP BY lowered HAVING total > 1"
        )
        .all() as Array<{ lowered: string; total: number }>;
      if (collisions.length > 0) {
        const codes = collisions.map((row) => row.lowered).join(", ");
        throw new Error(
          `Migração 002 abortada: há códigos duplicados ignorando maiúsculas/minúsculas (${codes}). Resolva os duplicados manualmente; nenhum dado foi apagado.`
        );
      }
    }
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    db.exec(sql);
    db.pragma(`user_version = ${version}`);
  });
}

export function createDatabase(databasePath: string, migrationsDir?: string): Database.Database {
  if (databasePath !== ":memory:") {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  }
  const db = new Database(databasePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrate(db, migrationsDir);
  return db;
}
