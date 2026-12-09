import { useRef, useState, type FormEvent } from "react";
import {
  ApiError,
  INVALID_URL_MESSAGE,
  NETWORK_ERROR_MESSAGE,
  shortenUrl,
  type ShortLink,
} from "../api";
import { CustomLinkNameField } from "../components/CustomLinkNameField";
import { ResultCard } from "../components/ResultCard";

type Status = "idle" | "loading" | "success";

export function HomePage() {
  const [url, setUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [result, setResult] = useState<ShortLink | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isLoading = status === "loading";
  const hasUrlError = urlError !== null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) {
      return;
    }

    const trimmed = url.trim();
    const trimmedName = customCode.trim();
    if (!trimmed) {
      setUrlError(INVALID_URL_MESSAGE);
      return;
    }

    setUrlError(null);
    setNameError(null);
    setStatus("loading");

    try {
      const link = await shortenUrl(trimmed, trimmedName || undefined);
      setResult(link);
      setStatus("success");
    } catch (cause) {
      const message =
        cause instanceof ApiError ? cause.message : NETWORK_ERROR_MESSAGE;
      // A API não diz qual campo falhou: só 400 de nome (mensagem diferente da
      // de URL) e 409 pertencem ao campo de nome. Rede/5xx ficam no campo de URL.
      const isNameError =
        cause instanceof ApiError &&
        trimmedName !== "" &&
        (cause.status === 409 ||
          (cause.status === 400 && message !== INVALID_URL_MESSAGE));
      if (isNameError) {
        setNameError(message);
      } else {
        setUrlError(message);
      }
      setStatus("idle");
    }
  }

  function restart() {
    setUrl("");
    setCustomCode("");
    setResult(null);
    setUrlError(null);
    setNameError(null);
    setStatus("idle");
    inputRef.current?.focus();
  }

  function handleUrlChange(value: string) {
    setUrl(value);
    if (urlError) {
      setUrlError(null);
    }
    if (result) {
      setResult(null);
      setStatus("idle");
    }
  }

  function handleCustomCodeChange(value: string) {
    setCustomCode(value);
    if (nameError) {
      setNameError(null);
    }
    if (result) {
      setResult(null);
      setStatus("idle");
    }
  }

  return (
    <main className="page">
      <section className="card" aria-labelledby="page-title">
        <header className="card-header">
          <h1 id="page-title">Encurtador de links</h1>
          <p className="subtitle">
            Cole uma URL longa e gere um link curto para compartilhar.
          </p>
        </header>

        <form className="shorten-form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label className="field-label" htmlFor="url-input">
              URL longa
            </label>
            <input
              id="url-input"
              name="url"
              type="url"
              ref={inputRef}
              inputMode="url"
              autoComplete="url"
              spellCheck={false}
              className={`text-input${hasUrlError ? " text-input--error" : ""}`}
              placeholder="https://exemplo.com/caminho"
              value={url}
              disabled={isLoading}
              aria-invalid={hasUrlError}
              aria-describedby="url-error"
              onChange={(event) => handleUrlChange(event.target.value)}
              autoFocus
            />
            <p
              id="url-error"
              className="field-error"
              role={urlError ? "alert" : undefined}
              aria-live="polite"
            >
              {urlError}
            </p>
          </div>

          <CustomLinkNameField
            value={customCode}
            onChange={handleCustomCodeChange}
            disabled={isLoading}
            error={nameError}
          />

          <button
            type="submit"
            className="button button--primary button--block"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Encurtando...
              </>
            ) : (
              "Encurtar"
            )}
          </button>
        </form>

        {result ? <ResultCard link={result} onRestart={restart} /> : null}

        <a className="button button--secondary button--block stats-link" href="/stats">
          Ver estatísticas
        </a>

        <footer className="footer">
          Links curtos, sem complicação.
        </footer>
      </section>
    </main>
  );
}
