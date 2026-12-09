# Design System — Shortener Pilot (MVP)

Base visual única do MVP. Consolida a spec do Designer na Issue #3 e vale para as telas de encurtamento e de link não encontrado.

## Princípios

- Uma ação principal por tela: encurtar.
- Feedback sempre visível e próximo do elemento que causou a ação.
- Contraste e foco acessíveis; alvos de toque de no mínimo 44px.
- Sem dependência de biblioteca de UI no MVP: CSS puro com os tokens abaixo.

## Tokens

### Cores

| Token | Valor | Uso |
|---|---|---|
| `--color-primary` | `#6366F1` | Botão principal e link do resultado |
| `--color-primary-hover` | `#4F46E5` | Hover do botão principal |
| `--color-on-primary` | `#FFFFFF` | Texto sobre a cor primária |
| `--color-text-primary` | `#1E293B` | Títulos e texto principal |
| `--color-text-secondary` | `#64748B` | Subtítulo, labels e texto auxiliar |
| `--color-text-tertiary` | `#94A3B8` | Rodapé |
| `--color-border` | `#E2E8F0` | Borda padrão de input e cards |
| `--color-border-focus` | `#6366F1` | Borda do input em foco |
| `--color-error` | `#EF4444` | Erro e borda de input inválido |
| `--color-success` | `#22C55E` | Confirmação "Copiado!" |
| `--color-bg-page` | `#F8FAFC` | Fundo da página |
| `--color-bg-surface` | `#FFFFFF` | Fundo do container e do resultado |

### Tipografia

| Token | Valor |
|---|---|
| `--font-family` | `Inter, system-ui, -apple-system, sans-serif` |
| `--font-size-h1` | `32px` no desktop, `24px` no mobile |
| `--font-size-body` | `16px` |
| `--font-size-sm` | `14px` |
| `--font-size-xs` | `12px` |
| `--font-weight-regular` | `400` |
| `--font-weight-semibold` | `600` |
| `--font-weight-bold` | `700` |

### Espaçamento, raio e sombra

| Token | Valor | Uso |
|---|---|---|
| `--spacing-sm` | `8px` | Espaço interno de componentes |
| `--spacing-md` | `16px` | Entre elementos do formulário |
| `--spacing-lg` | `24px` | Entre seções |
| `--spacing-xl` | `32px` | Padding do container |
| `--radius-md` | `8px` | Input e botões |
| `--radius-lg` | `12px` | Container principal |
| `--shadow-card` | `0 1px 3px rgba(0,0,0,.10), 0 1px 2px rgba(0,0,0,.06)` | Container principal |

## Layout

### Desktop (≥1024px)

- Container centralizado na viewport, `max-width: 560px`, padding `48px 32px`.
- Ordem: título, subtítulo, input, botão "Encurtar", resultado, rodapé.
- Resultado em linha: link à esquerda e botão "Copiar" à direita.

### Mobile (≤767px)

- Container com `max-width: 100%`, padding `32px 20px`.
- Título com `24px`; input e botão com altura mínima de `44px`.
- Resultado empilhado: link com ellipsis e botão "Copiar" abaixo.
- Espaçamento vertical de `16px` entre elementos.

## Componentes

### `InputField`

- Label visível "URL longa", `type="url"`, placeholder `https://exemplo.com/caminho`.
- Altura `48px` no desktop e `44px` no mobile.
- Borda `1px solid var(--color-border)` e raio `var(--radius-md)`.
- Foco: borda `2px solid var(--color-border-focus)` e `outline` visível.
- Erro: borda `1px solid var(--color-error)` e mensagem abaixo do campo.

### `ButtonPrimary`

- Largura total no formulário, altura `48px` no desktop e `44px` no mobile.
- Fundo `var(--color-primary)`, texto `var(--color-on-primary)`, raio `var(--radius-md)`.
- Hover com `var(--color-primary-hover)`; `disabled` com opacidade `0.6` e cursor bloqueado.
- Durante o envio, exibe spinner e o texto "Encurtando...".

### `ButtonSecondary`

- Fundo transparente, borda `1px solid var(--color-border)`.
- Usado em "Encurtar outra URL".

### `MessageError`

- Ícone de alerta + texto em `var(--color-error)`, `font-size: var(--font-size-sm)`.
- `aria-live="polite"` para leitores de tela.

### `MessageSuccess`

- Confirmação "Copiado!" em `var(--color-success)`, exibida por cerca de 2 segundos.

### `ResultCard`

- Fundo `var(--color-bg-surface)`, borda `1px solid var(--color-border)`, raio `var(--radius-lg)`.
- Link curto em destaque: `var(--color-primary)`, `font-size: 18px`, `font-weight: 600`.
- Link original truncado em até 2 linhas, com `title` para o valor completo.

### `QrCodeBlock` (Issue #32, feature #28)

Bloco do QR Code do link curto. Aparece **somente** em dois lugares: no resultado da criação (`ResultCard` da Home) e no detalhe das estatísticas. **Nunca na lista** de estatísticas. O conteúdo do QR é sempre o `shortUrl` completo (o mesmo do botão “Copiar”), nunca a URL original longa — assim o clique continua contado. Nenhuma regra de negócio nova: geração e download vêm da #28/#33.

- **Estrutura (topo → baixo):** separador `1px solid var(--color-border)`; rótulo curto **`QR Code do link curto`** (`--font-size-sm`, `--font-weight-semibold`, `--color-text-primary`); imagem do QR; legenda **`Aponte a câmera para abrir o link`** (`--font-size-sm`, `--color-text-secondary`); botão secundário **`Baixar QR Code`**.
- **Imagem:** módulos escuros sobre fundo branco, sem inverter cores e sem usar cores da marca (exceção consciente aos tokens de cor: QR exige preto `#000000` sobre branco `#FFFFFF` para leitura impressa; não trocar por `--color-primary`). Zona de silêncio (quiet zone) mínima de **4 módulos** em volta, incluída na própria imagem gerada — não é padding CSS.
- **Tamanho de exibição:** 160px × 160px no desktop, `max-width: 100%` e `height: auto` no mobile (nunca maior que a largura do card, nunca com rolagem lateral), centralizado no bloco; `image-rendering: pixelated` para manter os módulos nítidos ao ampliar na tela.
- **Download:** botão `ButtonSecondary` “Baixar QR Code” (fundo transparente, borda `--color-border`, altura 48px no desktop / 44px no mobile) gerando **PNG** com pelo menos 512×512px (legível impresso em tamanho razoável, independente do tamanho de exibição de 160px), fundo branco e quiet zone de 4 módulos já embutidas. Nome do arquivo: **`qr-code-{code}.png`** (código como na URL). Desktop: botão abaixo da legenda, alinhado ao centro do bloco. Mobile: largura total do bloco, abaixo da legenda.
- **Acessibilidade:** `alt` descrevendo o destino — **`QR Code do link curto: {shortUrl}`**; o QR nunca é a única forma de obter o link (o `shortUrl` clicável/selecionável e o botão “Copiar” continuam ao lado, como hoje). O botão de download tem nome acessível “Baixar QR Code” e foco visível no padrão dos demais botões.
- **Gerando:** enquanto a imagem é produzida, reservar o mesmo espaço de 160px (caixa `--color-bg-page`, `--radius-md`) para não deslocar o restante do card; sem spinner nem texto extra.
- **Erro de geração:** esconder o bloco inteiro (rótulo, imagem, legenda e botão) sem mensagem de erro e sem quebrar copiar, link curto nem estatísticas — para o usuário é como se o bloco não existisse. Nada de placeholder quebrado ou ícone genérico.
- **Mobile (390×844):** bloco em coluna única ocupando a largura do card, QR limitado a essa largura, botão em largura total com alvo ≥44px, separador e espaçamentos `--spacing-md`; sem rolagem lateral.

## Estados

### Inicial

- Campo vazio com foco automático, botão "Encurtar" habilitado.
- Sem mensagem de erro nem resultado.

### Carregando

- Botão desabilitado com spinner e texto "Encurtando...".
- Input desabilitado para evitar envios duplicados.

### Erro

- Mensagem junto ao campo. Para validação da API, exibir exatamente a mensagem retornada:
  `Informe uma URL válida.`
- Para falha de rede: `Não foi possível encurtar agora. Tente novamente.`
- Borda do input em `var(--color-error)`; botão volta ao estado normal.

### Sucesso

- `ResultCard` com fade-in, link curto completo e botão "Copiar".
- Ao copiar: "Copiado!" por 2 segundos; se o clipboard for negado, manter o link selecionável e orientar a cópia manual.
- Exibir "Encurtar outra URL" para reiniciar o fluxo.

### Link não encontrado

- Título "Link não encontrado".
- Texto "Este link não existe ou foi removido."
- Botão "Voltar ao início".
- Mesmo container e centralização da página inicial.

## Acessibilidade

- Todo input tem label associada; erros são anunciados com `aria-live`.
- Foco visível em todos os controles interativos.
- Contraste mínimo de 4.5:1 para texto normal.
- A cópia deve funcionar por teclado; o botão tem nome acessível ("Copiar link curto").
- Não usar apenas cor para indicar estado: acompanhar com texto ou ícone.

## Governança

- Este arquivo é a fonte canônica do visual do MVP.
- Alterações entram por branch e PR para `dev`, com revisão do Tech Lead.
- O Front Dev segue estes tokens; valores novos exigem atualização deste documento, não CSS solto.
