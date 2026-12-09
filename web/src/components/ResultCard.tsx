import { useEffect, useRef, useState } from "react";
import type { ShortLink } from "../api";
import { QrCodeBlock } from "./QrCodeBlock";

interface ResultCardProps {
  link: ShortLink;
  onRestart: () => void;
}

const COPY_FEEDBACK_MS = 2000;
const COPY_ERROR_MESSAGE =
  "Não foi possível copiar automaticamente. Selecione o link e copie manualmente.";

function selectElementText(element: HTMLElement | null) {
  if (!element) {
    return;
  }
  const selection = window.getSelection();
  if (!selection) {
    return;
  }
  const range = document.createRange();
  range.selectNodeContents(element);
  selection.removeAllRanges();
  selection.addRange(range);
}

export function ResultCard({ link, onRestart }: ResultCardProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    },
    []
  );

  async function handleCopy() {
    setCopyError(null);

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard indisponível");
      }
      await navigator.clipboard.writeText(link.shortUrl);
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, COPY_FEEDBACK_MS);
    } catch {
      selectElementText(linkRef.current);
      setCopyError(COPY_ERROR_MESSAGE);
    }
  }

  return (
    <section className="result-card" aria-labelledby="result-title">
      <h2 id="result-title" className="sr-only">
        Link encurtado
      </h2>

      <div className="result-row">
        <div className="result-content">
          <a
            ref={linkRef}
            className="result-link"
            href={link.shortUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {link.shortUrl}
          </a>
          <p className="result-original" title={link.originalUrl}>
            {link.originalUrl}
          </p>
        </div>

        <button
          type="button"
          className={`button button--secondary result-copy${
            copied ? " result-copy--copied" : ""
          }`}
          onClick={handleCopy}
        >
          {copied ? "Copiado!" : "Copiar link curto"}
        </button>
      </div>

      <p
        className={`copy-feedback${copyError ? " copy-feedback--error" : ""}`}
        role={copyError ? "alert" : undefined}
        aria-live="polite"
      >
        {copyError ?? ""}
      </p>

      <QrCodeBlock shortUrl={link.shortUrl} code={link.code} />

      <button
        type="button"
        className="button button--secondary button--block restart"
        onClick={onRestart}
      >
        Encurtar outra URL
      </button>
    </section>
  );
}
