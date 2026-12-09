export interface ShortLink {
  code: string;
  shortUrl: string;
  originalUrl: string;
  clicks: number;
}

export const INVALID_URL_MESSAGE = "Informe uma URL válida.";
export const NETWORK_ERROR_MESSAGE =
  "Não foi possível encurtar agora. Tente novamente.";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "")
  .trim()
  .replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Cria o link curto na API da Issue #2.
 * `400` devolve a mensagem do contrato; falha de rede recebe texto próprio.
 */
export async function shortenUrl(url: string): Promise<ShortLink> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE}/api/links`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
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
    throw new ApiError(message);
  }

  return (await response.json()) as ShortLink;
}
