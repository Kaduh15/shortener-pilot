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

Para apontar para outra API, crie `web/.env` a partir de `.env.example`:

```bash
VITE_API_BASE_URL=https://api.seu-dominio.com
```

## Telas

- `/`: campo de URL longa, botão "Encurtar", estados de carregamento/erro/sucesso,
  link curto clicável, botão "Copiar link curto" com confirmação "Copiado!" e
  "Encurtar outra URL".
- Qualquer rota desconhecida do SPA: página "Link não encontrado" com retorno ao
  início. O 404 de links curtos continua sendo servido pelo backend.

## Qualidade

```bash
npm run lint
npm run build
npm run test
```

Os testes cobrem sucesso, erro da API, falha de rede, campo vazio, carregamento,
cópia (incluindo clipboard negado), reinício do fluxo e a página 404.
