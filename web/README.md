# Shortener Pilot — Web

Interface web do encurtador de links (MVP), consumindo a API da Issue #2.

## Stack

- React 18 + Vite + TypeScript
- CSS puro com os tokens de [`docs/design-system.md`](../docs/design-system.md)
- Testes com Vitest + Testing Library

## Rodando localmente

O front fica em `web/` para coexistir com a API no root do repositório.

```bash
cd web
npm install
npm run dev
```

O dev server roda em `http://localhost:5173`. Com `VITE_API_BASE_URL` vazio, as
chamadas a `/api` são encaminhadas pelo proxy do Vite para
`http://localhost:3000` (API da Issue #2).

### Mesma origem (padrão do MVP)

O MVP assume **mesma origem**: o web e a API são servidos sob o mesmo domínio,
com um proxy reverso encaminhando `/api` para a API. Assim não há CORS e o
navegador não bloqueia o `POST /api/links`.

- Desenvolvimento: o proxy do Vite já faz esse papel (veja `vite.config.ts`).
- Produção: configure o proxy reverso do seu servidor para `/api` e mantenha
  `VITE_API_BASE_URL` vazio no build.

`VITE_API_BASE_URL` só é necessário se você optar por uma API cross-origin.
Nesse caso, a API precisa enviar CORS restrito para a origem do web; isso não
faz parte deste MVP e deve ser combinado com o Dev Back.


## Telas

- `/`: campo de URL longa, botão "Encurtar", estados de carregamento/erro/sucesso,
  link curto clicável, botão "Copiar link curto" com confirmação "Copiado!" e
  "Encurtar outra URL".
- Qualquer rota desconhecida do SPA: página "Link não encontrado" com retorno ao
  início. O 404 de links curtos continua sendo servido pelo backend.

## Docker

Na raiz do repositório, `docker-compose.yml` sobe os serviços `web` e `api`:

```bash
docker compose up --build
```

- `web` (porta `8080`): build do Vite servido por nginx, com `/api` e links
  curtos encaminhados para a API na mesma origem.
- `api`: código da API no root do repositório (Issue #2 / PR #4).

## Qualidade

```bash
npm run lint
npm run build
npm run test
```

Os testes cobrem sucesso, erro da API, falha de rede, campo vazio, carregamento,
cópia (incluindo clipboard negado), reinício do fluxo e a página 404.
