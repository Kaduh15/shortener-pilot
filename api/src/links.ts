import type Database from "better-sqlite3";
import { generateCode } from "./code";

export const MAX_CODE_ATTEMPTS = 5;

export interface LinkRecord {
  id: number;
  code: string;
  originalUrl: string;
  clicks: number;
  createdAt: string;
}

export interface AccessResult {
  originalUrl: string;
  clicks: number;
}

interface LinkRow {
  id: number;
  code: string;
  original_url: string;
  clicks: number;
  created_at: string;
}

function toLinkRecord(row: LinkRow): LinkRecord {
  return {
    id: row.id,
    code: row.code,
    originalUrl: row.original_url,
    clicks: row.clicks,
    createdAt: row.created_at,
  };
}

function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  return (
    (error as Error & { code?: string }).code === "SQLITE_CONSTRAINT_UNIQUE" ||
    error.message.includes("UNIQUE constraint failed")
  );
}

/** Nome personalizado já em uso (exato ou variando só a caixa). */
export class LinkCodeConflictError extends Error {
  constructor(code: string) {
    super(`Código já em uso: ${code}`);
    this.name = "LinkCodeConflictError";
  }
}

/**
 * Cria um link com o nome escolhido, sem retry: se o nome já existe (exato
 * ou ignorando a caixa, via índice UNIQUE em lower(code)), lança
 * LinkCodeConflictError e nunca sobrescreve o registro existente.
 */
export function createLinkWithCode(
  db: Database.Database,
  originalUrl: string,
  code: string
): LinkRecord {
  const createdAt = new Date().toISOString();
  try {
    const info = db
      .prepare("INSERT INTO links (code, original_url, clicks, created_at) VALUES (?, ?, 0, ?)")
      .run(code, originalUrl, createdAt);
    return {
      id: Number(info.lastInsertRowid),
      code,
      originalUrl,
      clicks: 0,
      createdAt,
    };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new LinkCodeConflictError(code);
    }
    throw error;
  }
}

/**
 * Insere um novo link com código único. Tenta até MAX_CODE_ATTEMPTS códigos
 * em caso de colisão; a constraint UNIQUE do banco é a garantia final.
 */
export function createLink(
  db: Database.Database,
  originalUrl: string,
  generate: () => string = () => generateCode(),
  maxAttempts: number = MAX_CODE_ATTEMPTS
): LinkRecord {
  const insert = db.prepare(
    "INSERT INTO links (code, original_url, clicks, created_at) VALUES (?, ?, 0, ?)"
  );
  const createdAt = new Date().toISOString();

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const code = generate();
    try {
      const info = insert.run(code, originalUrl, createdAt);
      return {
        id: Number(info.lastInsertRowid),
        code,
        originalUrl,
        clicks: 0,
        createdAt,
      };
    } catch (error) {
      if (!isUniqueViolation(error) || attempt === maxAttempts) {
        throw error;
      }
    }
  }

  throw new Error("Não foi possível gerar um código único.");
}

/**
 * Lista todos os links, mais recentes primeiro (created_at DESC, id DESC).
 * Consulta somente leitura; sem paginação neste MVP.
 */
export function listLinks(db: Database.Database): LinkRecord[] {
  const rows = db
    .prepare(
      "SELECT id, code, original_url, clicks, created_at FROM links ORDER BY created_at DESC, id DESC"
    )
    .all() as LinkRow[];
  return rows.map(toLinkRecord);
}

export function findByCode(db: Database.Database, code: string): LinkRecord | null {
  const row = db
    .prepare("SELECT id, code, original_url, clicks, created_at FROM links WHERE code = ?")
    .get(code) as LinkRow | undefined;
  return row ? toLinkRecord(row) : null;
}

/**
 * Registra um acesso de forma atômica: o UPDATE condicional só incrementa
 * quando o código existe, então 404 nunca conta clique.
 */
export function registerAccess(db: Database.Database, code: string): AccessResult | null {
  const row = db
    .prepare(
      "UPDATE links SET clicks = clicks + 1 WHERE code = ? RETURNING original_url, clicks"
    )
    .get(code) as { original_url: string; clicks: number } | undefined;

  if (!row) {
    return null;
  }
  return { originalUrl: row.original_url, clicks: row.clicks };
}
