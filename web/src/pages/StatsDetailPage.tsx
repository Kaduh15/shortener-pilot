import { useEffect, useState } from "react";
import {
  getLink,
  NotFoundError,
  STATS_DETAIL_ERROR_MESSAGE,
  type LinkStats,
} from "../api";
import { formatClicks, formatDate, formatDateTime } from "../format";
import { QrCodeBlock } from "../components/QrCodeBlock";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "notfound" }
  | { status: "success"; link: LinkStats };

interface StatsDetailPageProps {
  code: string;
}

export function StatsDetailPage({ code }: StatsDetailPageProps) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });

    getLink(code)
      .then((link) => {
        if (active) {
          setState({ status: "success", link });
        }
      })
      .catch((cause: unknown) => {
        if (!active) {
          return;
        }
        if (cause instanceof NotFoundError) {
          setState({ status: "notfound" });
          return;
        }
        setState({
          status: "error",
          message: STATS_DETAIL_ERROR_MESSAGE,
        });
      });

    return () => {
      active = false;
    };
  }, [code, attempt]);

  if (state.status === "notfound") {
    return (
      <main className="page">
        <section className="card" aria-labelledby="not-found-title">
          <a className="back-link" href="/stats">
            ← Voltar para a lista
          </a>
          <header className="card-header">
            <h1 id="not-found-title">Link não encontrado</h1>
            <p className="subtitle">Este link não existe ou foi removido.</p>
          </header>
          <div className="stack-actions">
            <a className="button button--primary" href="/">
              Voltar ao início
            </a>
            <a className="button button--secondary" href="/stats">
              Ver todas as estatísticas
            </a>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <section className="card" aria-labelledby="detail-title">
        <a className="back-link" href="/stats">
          ← Voltar para a lista
        </a>

        <header className="card-header">
          <h1 id="detail-title">Estatísticas do link</h1>
          <p className="subtitle">Somente os dados do link escolhido.</p>
        </header>

        {state.status === "loading" ? (
          <div className="stats-loading" aria-busy="true" aria-live="polite">
            <p className="stats-loading-text">Carregando estatísticas…</p>
            <div className="stats-skeleton" aria-hidden="true" />
          </div>
        ) : null}

        {state.status === "error" ? (
          <div className="stats-error">
            <p className="message-error" role="alert" aria-live="polite">
              {state.message}
            </p>
            <button
              type="button"
              className="button button--secondary button--block"
              onClick={() => setAttempt((value) => value + 1)}
            >
              Tentar novamente
            </button>
          </div>
        ) : null}

        {state.status === "success" ? (
          <dl className="detail-list">
            <div className="detail-row">
              <dt>Link curto</dt>
              <dd className="detail-short">{state.link.shortUrl}</dd>
            </div>
            <div className="detail-row">
              <dt>URL original</dt>
              <dd className="detail-original">{state.link.originalUrl}</dd>
            </div>
            <div className="detail-row">
              <dt>Cliques</dt>
              <dd className="detail-clicks">
                <span className="detail-clicks-value">
                  {formatClicks(state.link.clicks)}
                </span>
                <span className="detail-clicks-label">cliques</span>
              </dd>
            </div>
            <div className="detail-row">
              <dt>Criado em</dt>
              <dd>
                <time
                  dateTime={state.link.createdAt}
                  title={formatDateTime(state.link.createdAt)}
                >
                  {formatDate(state.link.createdAt)}
                </time>
              </dd>
            </div>
          </dl>
        ) : null}

        {state.status === "success" ? (
          <QrCodeBlock
            shortUrl={state.link.shortUrl}
            code={state.link.code}
          />
        ) : null}

        <footer className="footer">Links curtos, sem complicação.</footer>
      </section>
    </main>
  );
}
