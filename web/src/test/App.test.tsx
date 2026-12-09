import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../App";

afterEach(() => {
  window.history.pushState({}, "", "/");
});

describe("App", () => {
  it("renderiza a página inicial na raiz", () => {
    window.history.pushState({}, "", "/");
    render(<App />);
    expect(
      screen.getByRole("heading", { name: "Encurtador de links" })
    ).toBeInTheDocument();
  });

  it("renderiza a página de não encontrado em rota desconhecida", () => {
    window.history.pushState({}, "", "/algum/caminho");
    render(<App />);
    expect(
      screen.getByRole("heading", { name: "Link não encontrado" })
    ).toBeInTheDocument();
  });
});
