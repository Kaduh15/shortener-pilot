const dateFormatter = new Intl.DateTimeFormat("pt-BR");
const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

function toDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Data curta (DD/MM/AAAA), usada no texto visível. */
export function formatDate(iso: string): string {
  const date = toDate(iso);
  return date ? dateFormatter.format(date) : "data desconhecida";
}

/** Data e hora completas, usadas no title do <time>. */
export function formatDateTime(iso: string): string {
  const date = toDate(iso);
  return date ? dateTimeFormatter.format(date) : iso;
}

/** Número de cliques com separador de milhar pt-BR. */
export function formatClicks(clicks: number): string {
  return clicks.toLocaleString("pt-BR");
}
