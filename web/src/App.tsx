import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";

function currentPath(): string {
  const path = window.location.pathname.replace(/\/+$/, "");
  return path === "" ? "/" : path;
}

export function App() {
  // O backend serve o 404 de links curtos; aqui cobrimos rotas desconhecidas do SPA.
  return currentPath() === "/" ? <HomePage /> : <NotFoundPage />;
}
