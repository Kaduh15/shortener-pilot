# Shortener Pilot

Encurtador de links: você cola uma URL longa, recebe um link curto para
compartilhar, pode escolher o nome do link, baixar um QR Code dele e
acompanhar quantos cliques cada link recebeu.

Monorepo, separado por responsabilidade:

| Pasta | Conteúdo |
|---|---|
| `api/` | API Node.js + TypeScript + Express + SQLite: criar links, redirecionar e contar cliques |
| `web/` | Interface web em React/Vite: encurtar, estatísticas e QR Code |
| `docs/` | Design system e documentos do produto |

## O que o produto faz

- **Encurtar**: URL longa válida gera um código curto único; cada acesso ao
  link curto redireciona para a URL original e soma +1 no contador. URL
  inválida mostra erro e não cria link.
- **Nome escolhido**: opcionalmente, o encurtamento aceita um nome próprio
  para o link (ver regras abaixo), em vez do código automático.
- **Estatísticas**: página pública com todos os links encurtados e seus
  cliques, e uma página de detalhe por link.
- **QR Code**: gerado no navegador a partir do link curto, exibido no
  resultado do encurtamento e no detalhe da estatística (nunca na lista),
  com download do arquivo `qr-code-{code}.png`.

### Nome escolhido: regras

- 3 a 30 caracteres, apenas letras, números, hífen e sublinhado
  (`^[A-Za-z0-9_-]+$`); sem espaços ou acentos. A caixa digitada é mantida
  no link criado.
- Nomes reservados ao sistema não são aceitos (comparação sem diferenciar
  caixa): `stats`, `api`, `health`, `assets`.
- Nome repetido — exato ou variando só a caixa (`Promocao` = `promocao`) —
  é recusado com erro claro e nunca sobrescreve o link existente.
- Sem nome (ou vazio), vale o código automático de sempre.

## Telas e rotas

| Rota | O que é |
|---|---|
| `/` | Página inicial: colar a URL, encurtar (com nome automático ou escolhido), copiar o link curto e baixar o QR Code |
| `/<codigo>` | Redireciona (302) para a URL original, somando +1 clique; código inexistente mostra a página "Link não encontrado" |
| `/stats` | Lista pública de todos os links com cliques, do mais recente para o mais antigo |
| `/stats/<codigo>` | Detalhe de um link: URL original, link curto, contador, data de criação e QR Code com download |

Na API, os endpoints são `GET /health`, `POST /api/links`,
`GET /api/links` (lista pública) e `GET /api/links/:code` (detalhe).
Contrato, payloads e erros estão em [`api/README.md`](api/README.md) — este
README não duplica o contrato da API.

## Como rodar

### Sem Docker (desenvolvimento)

Dois terminais, um para cada serviço:

```bash
# Terminal 1 — API (porta 3000)
cd api
cp .env.example .env
npm install
npm run dev
```

```bash
# Terminal 2 — Web (porta 5173, com proxy /api para a API)
cd web
npm install
npm run dev
```

Depois, abra `http://localhost:5173`. As variáveis da API (`PORT`,
`BASE_URL`, `DATABASE_PATH`) estão em `api/.env.example`; detalhes de uso da
web em [`web/README.md`](web/README.md).

### Com Docker

A raiz tem um `docker-compose.yml` versionado com os dois serviços
(`api/` e `web/`, esta com `web/Dockerfile` e nginx que encaminha `/api` e
os links curtos para a API):

```bash
cp api/.env.example api/.env   # ajuste BASE_URL se necessário
docker compose up -d --build
```

- Web: `http://localhost:8080` (`WEB_PORT`, padrão 8080)
- API: `http://localhost:3000` (`API_PORT`, padrão 3000), com healthcheck em `/health`

> Observação: a validação do runtime Docker ponta a ponta é o card #9
> (Blocked); a configuração está versionada, mas o `compose up` ainda não
> foi validado em servidor com daemon acessível.

## Estrutura e documentos

- [`api/README.md`](api/README.md) — rotas, payloads, erros, testes e como
  rodar/buildar só a API
- [`web/README.md`](web/README.md) — interface, decisão de mesma origem com
  proxy `/api` (sem CORS) e comandos do front
- [`docs/design-system.md`](docs/design-system.md) — especificação visual
  (cores, tipografia, componentes) seguida pela interface
