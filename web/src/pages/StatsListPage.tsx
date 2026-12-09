import { useEffect, useState } from "react";
import {
  ApiError,
  listLinks,
  STATS_ERROR_MESSAGE,
  type LinkStats,
} from "../api";
import { StatsListItem } from "../components/StatsListItem";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; links: LinkStats[] };

export function StatsListPage() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });

    listLinks()
      .then((links) => {
        if (active) {
          setState({ status: "success", links });
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setState({
            status: "error",
            message: cause instanceof ApiError ? cause.message : STATS_ERROR_MESSAGE,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  return (
    <main className="page">
      <section className="card" aria-labelledby="stats-title">
        <a className="back-link" href="/">
          ← Voltar ao início
        </a>

        <header className="card-header">
          <h1 id="stats-title">Estatísticas</h1>
          <p className="subtitle">
            Todos os links encurtados, com cliques e data de criação.
          </p>
        </header>

        {state.status === "loading" ? (
          <div className="stats-loading" aria-busy="true" aria-live="polite">
            <p className="stats-loading-text">Carregando estatísticas…</p>
            {[0, 1, 2].map((item) => (
              <div className="stats-skeleton" key={item} aria-hidden="true" />
            ))}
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

        {state.status === "success" && state.links.length === 0 ? (
          <div className="stats-empty">
            <h2>Nenhum link criado ainda</h2>
            <p>
              Quando você encurtar um link, ele aparecerá aqui com os cliques e
              a data de criação.
            </p>
            <a className="button button--primary button--block" href="/">
              Encurtar um link
            </a>
          </div>
        ) : null}

        {state.status === "success" && state.links.length > 0 ? (
          <ul className="stats-list">
            {state.links.map((link) => (
              <StatsListItem key={link.code} link={link} />
            ))}
          </ul>
        ) : null}

        <footer className="footer">Links curtos, sem complicação.</footer>
      </section>
    </main>
  );
}
