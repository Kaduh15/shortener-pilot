export interface ShortLink {
  code: string;
  shortUrl: string;
  originalUrl: string;
  clicks: number;
}

export interface LinkStats extends ShortLink {
  createdAt: string;
}

export const INVALID_URL_MESSAGE = "Informe uma URL válida.";
export const NETWORK_ERROR_MESSAGE =
  "Não foi possível encurtar agora. Tente novamente.";
export const STATS_ERROR_MESSAGE =
  "Não foi possível carregar as estatísticas. Tente novamente.";
export const STATS_DETAIL_ERROR_MESSAGE =
  "Não foi possível carregar este link. Tente novamente.";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "")
  .trim()
  .replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export class NotFoundError extends Error {
  constructor() {
    super("Link não encontrado.");
    this.name = "NotFoundError";
  }
}

async function requestJson<T>(path: string): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE}${path}`);
  } catch {
    throw new ApiError(STATS_ERROR_MESSAGE);
  }

  if (response.status === 404) {
    throw new NotFoundError();
  }

  if (!response.ok) {
    throw new ApiError(STATS_ERROR_MESSAGE);
  }

  return (await response.json()) as T;
}

/** Lista todos os links, do mais recente para o mais antigo. */
export async function listLinks(): Promise<LinkStats[]> {
  const body = await requestJson<{ links: LinkStats[] }>("/api/links");
  return body.links;
}

/** Detalhe de um link pelo código. Lança NotFoundError em 404. */
export async function getLink(code: string): Promise<LinkStats> {
  return requestJson<LinkStats>(`/api/links/${encodeURIComponent(code)}`);
}

/**
 * Cria o link curto na API da Issue #2.
 * `customCode` é opcional (Issue #29): ausente/vazio gera o código automático.
 * `400`/`409` devolvem a mensagem do contrato; falha de rede recebe texto próprio.
 */
export async function shortenUrl(
  url: string,
  customCode?: string
): Promise<ShortLink> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE}/api/links`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(customCode ? { url, customCode } : { url }),
    });
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE);
  }

  if (!response.ok) {
    let message = INVALID_URL_MESSAGE;
    try {
      const body = (await response.json()) as { error?: unknown };
      if (typeof body.error === "string" && body.error.trim()) {
        message = body.error;
      }
    } catch {
      // Corpo sem JSON: mantém a mensagem padrão do contrato.
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as ShortLink;
}
