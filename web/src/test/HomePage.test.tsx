import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomePage } from "../pages/HomePage";
import { NotFoundPage } from "../pages/NotFoundPage";

const LINK = {
  code: "Ab3xY9z",
  shortUrl: "https://sho.rt/Ab3xY9z",
  originalUrl: "https://exemplo.com/caminho",
  clicks: 0,
};

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

const fetchMock = vi.fn();
const writeText = vi.fn();

function installClipboard() {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  writeText.mockReset();
  writeText.mockResolvedValue(undefined);
  vi.stubGlobal("fetch", fetchMock);
  installClipboard();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function shorten(url = "https://exemplo.com/caminho") {
  const user = userEvent.setup();
  render(<HomePage />);
  await user.type(screen.getByLabelText("URL longa"), url);
  await user.click(screen.getByRole("button", { name: "Encurtar" }));
  return user;
}

describe("HomePage", () => {
  it("mostra o link curto e a URL original no sucesso", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, LINK));

    await shorten();

    const shortLink = await screen.findByRole("link", {
      name: LINK.shortUrl,
    });
    expect(shortLink).toHaveAttribute("href", LINK.shortUrl);
    expect(shortLink).toHaveAttribute("target", "_blank");
    expect(screen.getByText(LINK.originalUrl)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/links",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ url: LINK.originalUrl }),
      })
    );
  });

  it("exibe a mensagem de erro devolvida pela API (400)", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, { error: "Informe uma URL válida." })
    );

    await shorten("nao-e-uma-url");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Informe uma URL válida."
    );
    expect(screen.queryByText(LINK.shortUrl)).not.toBeInTheDocument();
  });

  it("mantém erro de rede/5xx no campo de URL mesmo com nome preenchido", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(500, { error: "Falha inesperada no servidor." })
    );

    const user = userEvent.setup();
    render(<HomePage />);
    await user.type(
      screen.getByLabelText("URL longa"),
      "https://exemplo.com/caminho"
    );
    await user.type(
      screen.getByLabelText("Nome do link (opcional)"),
      "promocao"
    );
    await user.click(screen.getByRole("button", { name: "Encurtar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Falha inesperada no servidor."
    );
    expect(screen.getByLabelText("URL longa")).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    expect(screen.getByLabelText("Nome do link (opcional)")).toHaveAttribute(
      "aria-invalid",
      "false"
    );
  });

  it("exibe mensagem própria quando a rede falha", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await shorten();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível encurtar agora. Tente novamente."
    );
  });

  it("envia o nome escolhido junto da URL", async () => {
    const namedLink = {
      ...LINK,
      code: "promocao",
      shortUrl: "https://sho.rt/promocao",
    };
    fetchMock.mockResolvedValue(jsonResponse(201, namedLink));

    const user = userEvent.setup();
    render(<HomePage />);
    await user.type(
      screen.getByLabelText("URL longa"),
      LINK.originalUrl
    );
    await user.type(
      screen.getByLabelText("Nome do link (opcional)"),
      "promocao"
    );
    await user.click(screen.getByRole("button", { name: "Encurtar" }));

    expect(
      await screen.findByRole("link", { name: namedLink.shortUrl })
    ).toBeVisible();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/links",
      expect.objectContaining({
        body: JSON.stringify({
          url: LINK.originalUrl,
          customCode: "promocao",
        }),
      })
    );
  });

  it.each([
    [400, "Esse nome é reservado. Escolha outro nome.", "stats"],
    [409, "Esse nome já está em uso. Escolha outro nome.", "promocao"],
  ])(
    "mostra a mensagem do servidor (%i) junto ao campo de nome sem apagar o digitado",
    async (status, message, typedName) => {
      fetchMock.mockResolvedValue(jsonResponse(status, { error: message }));

      const user = userEvent.setup();
      render(<HomePage />);
      await user.type(
        screen.getByLabelText("URL longa"),
        LINK.originalUrl
      );
      const nameInput = screen.getByLabelText("Nome do link (opcional)");
      await user.type(nameInput, typedName);
      await user.click(screen.getByRole("button", { name: "Encurtar" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(message);
      expect(nameInput).toHaveValue(typedName);
      expect(nameInput).toHaveAttribute("aria-invalid", "true");
      expect(screen.queryByText(LINK.shortUrl)).not.toBeInTheDocument();
    }
  );

  it("valida campo vazio e não chama a API", async () => {
    const user = userEvent.setup();
    render(<HomePage />);
    await user.click(screen.getByRole("button", { name: "Encurtar" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Informe uma URL válida."
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("desabilita input e botão durante o carregamento", async () => {
    let resolveRequest: (value: Response) => void = () => undefined;
    fetchMock.mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveRequest = resolve;
      })
    );

    const user = userEvent.setup();
    render(<HomePage />);
    await user.type(
      screen.getByLabelText("URL longa"),
      "https://exemplo.com/caminho"
    );
    await user.click(screen.getByRole("button", { name: "Encurtar" }));

    const loadingButton = screen.getByRole("button", {
      name: "Encurtando...",
    });
    expect(loadingButton).toBeDisabled();
    expect(screen.getByLabelText("URL longa")).toBeDisabled();
    expect(screen.getByLabelText("Nome do link (opcional)")).toBeDisabled();

    resolveRequest(jsonResponse(201, LINK));
    expect(await screen.findByRole("link", { name: LINK.shortUrl })).toBeVisible();
  });

  it("copia o link curto e confirma com Copiado!", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, LINK));

    const user = await shorten();
    installClipboard();

    await user.click(
      await screen.findByRole("button", { name: "Copiar link curto" })
    );

    expect(writeText).toHaveBeenCalledWith(LINK.shortUrl);
    const copiedButton = await screen.findByRole("button", { name: "Copiado!" });
    expect(copiedButton).toBeInTheDocument();
    expect(screen.getAllByText("Copiado!")).toHaveLength(1);
  });

  it("orienta a cópia manual quando o clipboard é negado", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, LINK));
    writeText.mockRejectedValue(new Error("permission denied"));

    const user = await shorten();
    installClipboard();
    await user.click(
      await screen.findByRole("button", { name: "Copiar link curto" })
    );

    expect(
      await screen.findByText(/Selecione o link e copie manualmente/)
    ).toBeInTheDocument();
  });

  it("permite reiniciar o fluxo após o sucesso", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, LINK));

    const user = await shorten();
    await user.click(
      await screen.findByRole("button", { name: "Encurtar outra URL" })
    );

    expect(screen.getByLabelText("URL longa")).toHaveValue("");
    expect(screen.getByLabelText("URL longa")).toHaveFocus();
    expect(screen.queryByRole("link", { name: LINK.shortUrl })).toBeNull();
  });
});

describe("NotFoundPage", () => {
  it("mostra a mensagem de link não encontrado e o caminho de volta", () => {
    render(<NotFoundPage />);

    expect(
      screen.getByRole("heading", { name: "Link não encontrado" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Este link não existe ou foi removido.")
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute(
      "href",
      "/"
    );
  });
});
