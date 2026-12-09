export function NotFoundPage() {
  return (
    <main className="page">
      <section className="card" aria-labelledby="not-found-title">
        <header className="card-header">
          <h1 id="not-found-title">Link não encontrado</h1>
          <p className="subtitle">Este link não existe ou foi removido.</p>
        </header>

        <a className="button button--primary button--block" href="/">
          Voltar ao início
        </a>
      </section>
    </main>
  );
}
