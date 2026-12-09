import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatsDetailPage } from "../pages/StatsDetailPage";
import { StatsListPage } from "../pages/StatsListPage";

const LINKS = [
  {
    code: "Ab3xY9z",
    shortUrl: "https://sho.rt/Ab3xY9z",
    originalUrl: "https://exemplo.com/caminho",
    clicks: 2,
    createdAt: "2026-12-09T13:48:52.000Z",
  },
  {
    code: "Zz9Yx3A",
    shortUrl: "https://sho.rt/Zz9Yx3A",
    originalUrl: "https://outro.com/pagina",
    clicks: 0,
    createdAt: "2026-12-08T10:00:00.000Z",
  },
];

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("StatsListPage", () => {
  it("lista todos os links com link curto, URL, cliques e data", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { links: LINKS }));

    render(<StatsListPage />);

    expect(
      await screen.findByRole("link", {
        name: /Ver estatísticas de https:\/\/sho\.rt\/Ab3xY9z: 2 cliques/,
      })
    ).toHaveAttribute("href", "/stats/Ab3xY9z");

    expect(screen.getByText("https://exemplo.com/caminho")).toBeInTheDocument();
    expect(screen.getByText("https://sho.rt/Zz9Yx3A")).toBeInTheDocument();
    expect(screen.getAllByText(/criado em/)).toHaveLength(2);
    expect(screen.queryByText("QR Code do link curto")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/links");
  });

  it("mostra estado vazio com chamada para encurtar", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { links: [] }));

    render(<StatsListPage />);

    expect(
      await screen.findByRole("heading", { name: "Nenhum link criado ainda" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Encurtar um link" })
    ).toHaveAttribute("href", "/");
  });

  it("mostra erro de rede e permite tentar novamente", async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(jsonResponse(200, { links: LINKS }));

    const user = userEvent.setup();
    render(<StatsListPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar as estatísticas. Tente novamente."
    );

    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByText("https://sho.rt/Ab3xY9z")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("StatsDetailPage", () => {
  it("mostra somente os dados do link escolhido", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, LINKS[0]));

    render(<StatsDetailPage code="Ab3xY9z" />);

    expect(await screen.findByText("https://sho.rt/Ab3xY9z")).toBeInTheDocument();
    expect(screen.getByText("https://exemplo.com/caminho")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("cliques")).toBeInTheDocument();
    expect(screen.queryByText("https://sho.rt/Zz9Yx3A")).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith("/api/links/Ab3xY9z");
  });

  it("mostra a página de não encontrado quando a API responde 404", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(404, { error: "Link não encontrado." })
    );

    render(<StatsDetailPage code="naoexiste" />);

    expect(
      await screen.findByRole("heading", { name: "Link não encontrado" })
    ).toBeInTheDocument();
    expect(screen.getByText("Este link não existe ou foi removido.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute(
      "href",
      "/"
    );
    expect(
      screen.getByRole("link", { name: "Ver todas as estatísticas" })
    ).toHaveAttribute("href", "/stats");
  });

  it("distingue erro de rede do 404", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    render(<StatsDetailPage code="Ab3xY9z" />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar este link. Tente novamente."
    );
    expect(screen.queryByText("Link não encontrado")).toBeNull();
  });
});
