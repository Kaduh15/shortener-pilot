import { useRef, useState, type FormEvent } from "react";
import {
  ApiError,
  INVALID_URL_MESSAGE,
  shortenUrl,
  type ShortLink,
} from "../api";
import { ResultCard } from "../components/ResultCard";

type Status = "idle" | "loading" | "success";

export function HomePage() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ShortLink | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isLoading = status === "loading";
  const hasError = error !== null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) {
      return;
    }

    const trimmed = url.trim();
    if (!trimmed) {
      setError(INVALID_URL_MESSAGE);
      return;
    }

    setError(null);
    setStatus("loading");

    try {
      const link = await shortenUrl(trimmed);
      setResult(link);
      setStatus("success");
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Não foi possível encurtar agora. Tente novamente."
      );
      setStatus("idle");
    }
  }

  function restart() {
    setUrl("");
    setResult(null);
    setError(null);
    setStatus("idle");
    inputRef.current?.focus();
  }

  function handleUrlChange(value: string) {
    setUrl(value);
    if (error) {
      setError(null);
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
              className={`text-input${hasError ? " text-input--error" : ""}`}
              placeholder="https://exemplo.com/caminho"
              value={url}
              disabled={isLoading}
              aria-invalid={hasError}
              aria-describedby="url-error"
              onChange={(event) => handleUrlChange(event.target.value)}
              autoFocus
            />
            <p
              id="url-error"
              className="field-error"
              role="alert"
              aria-live="polite"
            >
              {error}
            </p>
          </div>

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
