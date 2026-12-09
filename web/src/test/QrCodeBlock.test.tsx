import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import jsQR from "jsqr";
import { Buffer } from "node:buffer";
import { PNG } from "pngjs";
import QRCode from "qrcode";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QrCodeBlock } from "../components/QrCodeBlock";
import { ResultCard } from "../components/ResultCard";

const SHORT_URL = "https://sho.rt/Ab3xY9z";
const CODE = "Ab3xY9z";
const LINK = {
  code: CODE,
  shortUrl: SHORT_URL,
  originalUrl: "https://exemplo.com/caminho",
  clicks: 2,
};

const toDataURL = vi.hoisted(() => vi.fn());

vi.mock("qrcode", async (importOriginal) => {
  const actual = await importOriginal<typeof import("qrcode")>();
  return { ...actual, default: { ...actual, toDataURL } };
});

/** Gera um PNG real a partir da matriz do QR, com quiet zone de 4 módulos. */
function qrPngDataUrl(text: string): string {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const margin = 4;
  const scale = 8;
  const size = qr.modules.size;
  const dimension = (size + margin * 2) * scale;
  const png = new PNG({ width: dimension, height: dimension });

  for (let y = 0; y < dimension; y += 1) {
    for (let x = 0; x < dimension; x += 1) {
      const moduleX = Math.floor(x / scale) - margin;
      const moduleY = Math.floor(y / scale) - margin;
      const dark =
        moduleX >= 0 &&
        moduleY >= 0 &&
        moduleX < size &&
        moduleY < size &&
        qr.modules.get(moduleX, moduleY);
      const index = (y * dimension + x) * 4;
      const value = dark ? 0 : 255;
      png.data[index] = value;
      png.data[index + 1] = value;
      png.data[index + 2] = value;
      png.data[index + 3] = 255;
    }
  }

  return `data:image/png;base64,${PNG.sync.write(png).toString("base64")}`;
}

function base64ToBytes(dataUrl: string): Uint8Array {
  const binary = atob(dataUrl.split(",")[1]);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function decodeQr(dataUrl: string): string | null {
  const png = PNG.sync.read(Buffer.from(base64ToBytes(dataUrl)));
  const result = jsQR(
    new Uint8ClampedArray(png.data),
    png.width,
    png.height
  );
  return result?.data ?? null;
}

beforeEach(() => {
  toDataURL.mockReset();
  toDataURL.mockImplementation(async (text: string) => qrPngDataUrl(text));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("QrCodeBlock", () => {
  it("gera um QR cujo conteúdo decodificado é exatamente o shortUrl", async () => {
    render(<QrCodeBlock shortUrl={SHORT_URL} code={CODE} />);

    const image = await screen.findByRole("img", {
      name: `QR Code do link curto: ${SHORT_URL}`,
    });
    expect(decodeQr(image.getAttribute("src") ?? "")).toBe(SHORT_URL);
  });

  it("baixa um PNG válido com o nome do arquivo do código", async () => {
    const clicked: HTMLAnchorElement[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
      function (this: HTMLAnchorElement) {
        clicked.push(this);
      }
    );

    const user = userEvent.setup();
    render(<QrCodeBlock shortUrl={SHORT_URL} code={CODE} />);
    await user.click(
      await screen.findByRole("button", { name: "Baixar QR Code" })
    );

    expect(clicked).toHaveLength(1);
    const anchor = clicked[0];
    expect(anchor.download).toBe(`qr-code-${CODE}.png`);
    expect(decodeQr(anchor.href)).toBe(SHORT_URL);
  });

  it("esconde o bloco quando a geração falha sem quebrar o restante da tela", async () => {
    toDataURL.mockRejectedValueOnce(new Error("falha ao gerar"));
    const onRestart = vi.fn();

    render(<ResultCard link={LINK} onRestart={onRestart} />);

    await waitFor(() => {
      expect(screen.queryByText("QR Code do link curto")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("link", { name: SHORT_URL })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Copiar link curto" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Encurtar outra URL" })
    ).toBeInTheDocument();
  });
});
