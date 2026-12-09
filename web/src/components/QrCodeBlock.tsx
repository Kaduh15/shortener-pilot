import { useEffect, useState } from "react";
import QRCode from "qrcode";

type QrState =
  | { status: "loading" }
  | { status: "ready"; dataUrl: string }
  | { status: "error" };

interface QrCodeBlockProps {
  shortUrl: string;
  code: string;
}

const QR_SIZE = 512;
const QR_MARGIN = 4;

/**
 * QR Code do link curto (Issue #32). O conteúdo é sempre o shortUrl
 * completo, para que o acesso continue contando cliques na API.
 */
export function QrCodeBlock({ shortUrl, code }: QrCodeBlockProps) {
  const [state, setState] = useState<QrState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });

    QRCode.toDataURL(shortUrl, {
      errorCorrectionLevel: "M",
      margin: QR_MARGIN,
      width: QR_SIZE,
      color: { dark: "#000000", light: "#FFFFFF" },
    })
      .then((dataUrl) => {
        if (active) {
          setState({ status: "ready", dataUrl });
        }
      })
      .catch(() => {
        if (active) {
          setState({ status: "error" });
        }
      });

    return () => {
      active = false;
    };
  }, [shortUrl]);

  // Falha na geração esconde o bloco inteiro sem quebrar o restante da tela.
  if (state.status === "error") {
    return null;
  }

  function handleDownload() {
    if (state.status !== "ready") {
      return;
    }
    const anchor = document.createElement("a");
    anchor.href = state.dataUrl;
    anchor.download = `qr-code-${code}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  return (
    <section className="qr-block" aria-labelledby="qr-title">
      <h3 id="qr-title" className="qr-title">
        QR Code do link curto
      </h3>

      {state.status === "loading" ? (
        <div className="qr-image qr-image--loading" aria-hidden="true" />
      ) : (
        <img
          className="qr-image"
          src={state.dataUrl}
          alt={`QR Code do link curto: ${shortUrl}`}
          width={160}
          height={160}
        />
      )}

      <p className="qr-caption">Aponte a câmera para abrir o link</p>

      {state.status === "ready" ? (
        <button
          type="button"
          className="button button--secondary qr-download"
          onClick={handleDownload}
        >
          Baixar QR Code
        </button>
      ) : null}
    </section>
  );
}
