# Shortener Pilot — API

API do encurtador de links (MVP): cria códigos curtos únicos, redireciona e conta cliques.

## Stack

- Node.js 20 + TypeScript + Express
- SQLite (`better-sqlite3`) com migrações versionadas
- Validação com Zod
- Testes com Vitest + Supertest

## Rodando localmente

```bash
npm install
cp .env.example .env   # opcional, ajuste as variáveis
npm run dev
```

O banco é criado no caminho de `DATABASE_PATH` (padrão `data/app.db`, ignorado no git). Para produção:

```bash
npm run build
npm start
```

Com Docker (a partir da raiz do monorepo):

```bash
docker compose up -d --build api
```

## Variáveis de ambiente

| Variável        | Padrão                | Descrição                                    |
| --------------- | --------------------- | -------------------------------------------- |
| `PORT`          | `3000`                | Porta HTTP                                   |
| `BASE_URL`      | `http://localhost:PORT` | Base usada para montar o `shortUrl`        |
| `DATABASE_PATH` | `data/app.db`         | Caminho do arquivo SQLite                    |

## Endpoints

### `POST /api/links`

```json
{ "url": "https://exemplo.com/caminho" }
```

`201`:

```json
{
  "code": "Ab3xY9z",
  "shortUrl": "https://<BASE_URL>/Ab3xY9z",
  "originalUrl": "https://exemplo.com/caminho",
  "clicks": 0
}
```

`400` (vazia, inválida, não `http/https` ou acima de 2048 caracteres):

```json
{ "error": "Informe uma URL válida." }
```

Nome personalizado opcional: `customCode` com 3 a 30 caracteres
(`^[A-Za-z0-9_-]+$`, caixa preservada; ausente/vazio gera código automático).
Nomes reservados (`stats`, `api`, `health`, `assets`, sem diferenciar caixa)
retornam `400`; nome já em uso (exato ou variando só a caixa) retorna `409`,
sem sobrescrever o link existente:

```json
{ "url": "https://exemplo.com/promo", "customCode": "MinhaPromo" }
```

```json
{ "error": "Esse nome já está em uso. Escolha outro nome." }
```

### `GET /:code`

- Código existente: `302` para a URL original, com `Cache-Control: no-store`, e incremento atômico de `clicks`.
- Código inexistente: `404` com página HTML "Link não encontrado" e link para a página inicial. Não incrementa contador.

### `GET /api/links`

Lista pública de todos os links (sem autenticação no MVP), do mais recente
para o mais antigo (`created_at DESC, id DESC`), sem paginação. Lista vazia
retorna `200` com `"links": []`.

`200`:

```json
{
  "links": [
    {
      "code": "Ab3xY9z",
      "shortUrl": "https://<BASE_URL>/Ab3xY9z",
      "originalUrl": "https://exemplo.com/caminho",
      "clicks": 1,
      "createdAt": "2026-12-09T13:48:52.000Z"
    }
  ]
}
```

### `GET /api/links/:code`

Detalhe de um link (apoio ao QA e à página de estatísticas).

`200`:

```json
{
  "code": "Ab3xY9z",
  "shortUrl": "https://<BASE_URL>/Ab3xY9z",
  "originalUrl": "https://exemplo.com/caminho",
  "clicks": 1,
  "createdAt": "2026-12-09T13:48:52.000Z"
}
```

`404`:

```json
{ "error": "Link não encontrado." }
```

### `GET /health`

```json
{ "status": "ok" }
```

## Testes e qualidade

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Os testes de integração usam banco SQLite temporário por teste, incluindo colisão de código e incremento concorrente de cliques.
