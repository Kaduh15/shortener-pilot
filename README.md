# Shortener Pilot

Monorepo do encurtador de links (MVP), separado por responsabilidade:

| Pasta | Conteúdo | Dono |
|---|---|---|
| `api/` | API Node.js + TypeScript + Express + SQLite: encurtar, redirecionar e contar cliques | Back (Issue #2) |
| `web/` | Página inicial do encurtador (React/Vite) | Front (Issue #3) |
| `docs/` | Design system e documentos do produto | Design/PO |

## Subir tudo com Docker

```bash
cp api/.env.example api/.env   # ajuste BASE_URL se necessário
docker compose up -d --build
```

- API: `docker compose up -d --build api` em `http://localhost:3000`
- Web: serviço `web` preparado no `docker-compose.yml`; o `web/Dockerfile` é responsabilidade do Dev Front (Issue #3)

## Rodar sem Docker

```bash
cd api
npm install
cp .env.example .env
npm run dev
```

Detalhes de rotas, payloads e testes estão em [`api/README.md`](api/README.md).
