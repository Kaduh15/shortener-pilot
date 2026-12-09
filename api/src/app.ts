import express, { type NextFunction, type Request, type Response } from "express";
import type Database from "better-sqlite3";
import {
  createLink,
  createLinkWithCode,
  findByCode,
  LinkCodeConflictError,
  listLinks,
  registerAccess,
} from "./links";
import { validateCustomCode, validateUrl } from "./validation";

export interface AppOptions {
  db: Database.Database;
  baseUrl: string;
  codeGenerator?: () => string;
}

export const INVALID_URL_MESSAGE = "Informe uma URL válida.";
export const NOT_FOUND_MESSAGE = "Link não encontrado.";
export const CUSTOM_CODE_CONFLICT_MESSAGE = "Esse nome já está em uso. Escolha outro nome.";

function notFoundPage(): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Link não encontrado</title>
</head>
<body>
  <main>
    <h1>Link não encontrado</h1>
    <p>O link que você tentou acessar não existe.</p>
    <p><a href="/">Voltar para a página inicial</a></p>
  </main>
</body>
</html>`;
}

function logAccess(code: string, status: number): void {
  // Sem IP, headers ou dados pessoais: apenas código e status.
  console.log(`[links] code=${code} status=${status}`);
}

export function createApp({ db, baseUrl, codeGenerator }: AppOptions): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));

  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({ status: "ok" });
  });

  app.post("/api/links", (req: Request, res: Response) => {
    const validation = validateUrl(req.body?.url);
    if (!validation.ok) {
      res.status(400).json({ error: INVALID_URL_MESSAGE });
      return;
    }

    const customCode = validateCustomCode(req.body?.customCode);
    if (!customCode.ok) {
      res.status(400).json({ error: customCode.message });
      return;
    }

    let link;
    try {
      link = customCode.customCode
        ? createLinkWithCode(db, validation.url, customCode.customCode)
        : createLink(db, validation.url, codeGenerator);
    } catch (error) {
      if (error instanceof LinkCodeConflictError) {
        res.status(409).json({ error: CUSTOM_CODE_CONFLICT_MESSAGE });
        return;
      }
      throw error;
    }
    res.status(201).json({
      code: link.code,
      shortUrl: `${baseUrl}/${link.code}`,
      originalUrl: link.originalUrl,
      clicks: link.clicks,
    });
  });

  app.get("/api/links", (_req: Request, res: Response) => {
    const links = listLinks(db).map((link) => ({
      code: link.code,
      shortUrl: `${baseUrl}/${link.code}`,
      originalUrl: link.originalUrl,
      clicks: link.clicks,
      createdAt: link.createdAt,
    }));
    res.status(200).json({ links });
  });

  app.get("/api/links/:code", (req: Request, res: Response) => {
    const link = findByCode(db, req.params.code);
    if (!link) {
      res.status(404).json({ error: NOT_FOUND_MESSAGE });
      return;
    }
    res.status(200).json({
      code: link.code,
      shortUrl: `${baseUrl}/${link.code}`,
      originalUrl: link.originalUrl,
      clicks: link.clicks,
      createdAt: link.createdAt,
    });
  });

  app.get("/:code", (req: Request, res: Response) => {
    const access = registerAccess(db, req.params.code);
    res.set("Cache-Control", "no-store");

    if (!access) {
      logAccess(req.params.code, 404);
      res.status(404).type("html").send(notFoundPage());
      return;
    }

    logAccess(req.params.code, 302);
    res.redirect(302, access.originalUrl);
  });

  // JSON inválido e outros erros previsíveis do express.
  app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    if (error instanceof SyntaxError) {
      res.status(400).json({ error: INVALID_URL_MESSAGE });
      return;
    }
    console.error("[links] erro inesperado", error instanceof Error ? error.message : error);
    res.status(500).json({ error: "Erro interno." });
  });

  return app;
}
