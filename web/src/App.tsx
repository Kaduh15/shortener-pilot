import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { StatsDetailPage } from "./pages/StatsDetailPage";
import { StatsListPage } from "./pages/StatsListPage";

function currentPath(): string {
  const path = window.location.pathname.replace(/\/+$/, "");
  return path === "" ? "/" : path;
}

export function App() {
  const segments = currentPath().split("/").filter(Boolean);

  if (segments.length === 0) {
    return <HomePage />;
  }

  if (segments[0] === "stats" && segments.length === 1) {
    return <StatsListPage />;
  }

  if (segments[0] === "stats" && segments.length === 2) {
    return <StatsDetailPage code={decodeURIComponent(segments[1])} />;
  }

  // O backend serve o 404 de links curtos; aqui cobrimos rotas desconhecidas do SPA.
  return <NotFoundPage />;
}
