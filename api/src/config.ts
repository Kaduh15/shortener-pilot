import path from "node:path";

export interface AppConfig {
  port: number;
  baseUrl: string;
  databasePath: string;
}

function defaultBaseUrl(port: number): string {
  return `http://localhost:${port}`;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const port = Number.parseInt(env.PORT ?? "3000", 10);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error("PORT inválida: informe um número entre 1 e 65535.");
  }

  const baseUrl = (env.BASE_URL?.trim() || defaultBaseUrl(port)).replace(/\/+$/, "");
  const databasePath = path.resolve(env.DATABASE_PATH?.trim() || "data/app.db");

  return { port, baseUrl, databasePath };
}
