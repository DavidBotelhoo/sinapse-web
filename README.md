# Sinapse · web

Landing page e app do Sinapse, um app de flashcards por assinatura para estudantes de Medicina. Next.js 16 (App Router), Tailwind CSS v4 e TanStack Query. A API fica no repositório `sinapse-api`.

## Requisitos

- Node 24 LTS (mínimo 20.9) e pnpm 9.
- A API rodando em `http://localhost:3333` (veja abaixo).

## Rodar com a API local

1. Suba a API, no repositório `sinapse-api`:

   ```bash
   docker compose up -d        # postgres, redis e mailpit
   pnpm prisma migrate dev
   pnpm prisma db seed         # curso de Medicina e as matérias
   pnpm start:dev              # http://localhost:3333 (docs em /docs)
   ```

   No `.env` da API, `WEB_URL=http://localhost:3000` e `COOKIE_DOMAIN=localhost`.

2. Aqui no front:

   ```bash
   pnpm install
   cp .env.example .env.local
   pnpm dev                    # http://localhost:3000
   ```

   `.env.local`:

   ```
   NEXT_PUBLIC_API_URL=http://localhost:3333   # navegador
   API_URL=http://localhost:3333               # servidor (Server Components)
   ```

Abra o app em `localhost`, não em `127.0.0.1`: a API grava os cookies de sessão no domínio `localhost`.

Para testar a assinatura sem gateway, a API usa o provedor de teste (`BILLING_PROVIDER=fake`). Os eventos de pagamento são simulados na API com `pnpm billing:simulate <email> <aprovado|recusado|cancelado|teste-terminado>`.

## Comandos

| Comando | O que faz |
| --- | --- |
| `pnpm dev` | Desenvolvimento, em `http://localhost:3000` |
| `pnpm build` | Build de produção |
| `pnpm start` | Serve o build de produção |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm api:types` | Gera `src/lib/api/schema.d.ts` a partir de `${API_URL}/docs-json`; rode depois de cada mudança na API |
| `pnpm cf:build` | Build para o Cloudflare Workers (roda o `next build` e empacota o worker em `.open-next/`) |
| `pnpm cf:preview` | Serve o build do `cf:build` no motor do Cloudflare, na sua máquina |
| `pnpm cf:deploy` | Publica o build no Cloudflare; quem roda é o Workers Builds, a cada push na `main` |

## Deploy (Cloudflare Workers)

O site roda no Cloudflare Workers pelo adaptador OpenNext (`@opennextjs/cloudflare`). O worker está em `wrangler.jsonc`, e o cache das páginas em `open-next.config.ts`. A API fica em outro lugar (README do `sinapse-api`).

Precisa do plano pago do Workers (US$ 5 por mês, por conta). No grátis, o limite de CPU é de 10 ms por requisição, e a landing gasta uns 20 ms para ser montada: o Cloudflare corta quem passa do limite com frequência.

Uma vez, no painel do Cloudflare:

1. **Plano:** Workers & Pages > Plans > Workers Paid.
2. **Cache:** R2 > Create bucket `sinapse-web-cache`, com localização automática. É o cache das páginas, separado do bucket das fotos da API.
3. **Worker:** Workers & Pages > Create > Import a repository > `sinapse-web`.
   - Build command: `pnpm cf:build`. Deploy command: `pnpm cf:deploy`. Production branch: `main`.
   - Build variable `NEXT_PUBLIC_API_URL=https://api.<dominio>`. Ela vai para o navegador e fica fixa no build: mudou, faça um novo deploy. O servidor usa o mesmo endereço quando não existe `API_URL` (`src/lib/api/base.ts`), então o worker não precisa de variável.
   - Node vem do `.node-version` (24), e o pnpm, do `packageManager` do `package.json`.
4. **Domínio:** o DNS do `<dominio>` precisa estar no Cloudflare (domínio próprio em Workers exige a zona ativa). O site precisa ficar no mesmo domínio pai da API, senão os cookies de login não passam.
   - O registro `api` (Render) fica em **DNS only** (nuvem cinza). Com o proxy do Cloudflare, as requisições ganham mais um salto e o `TRUST_PROXY` da API deixa de valer.
   - Ligue o domínio pelo `wrangler.jsonc`: acrescente `"routes": [{ "pattern": "<dominio>", "custom_domain": true }]` e `"workers_dev": false`, para o site não ficar também em `*.workers.dev`, onde o login não funciona. O domínio não pode ter outro registro (A, CNAME) criado à mão: o Cloudflare recusa o deploy (código 100117). Apague o antigo logo antes do deploy; entre um e outro o site fica fora do ar.
   - `www`: registro `CNAME www → <dominio>` com proxy (nuvem laranja) e, em Rules > Redirect Rules, o modelo "Redirect from WWW to root".
5. **Confira:** a landing mostra os preços (vêm de `GET /v1/billing/plans`), dá para criar conta, entrar e abrir `/inicio`.

A cada push na `main`, o Cloudflare compila e publica. Não publique da sua máquina: o build local lê o `.env.local`, e o site sairia apontando para `localhost`.

**Testar no motor do Cloudflare, na sua máquina** (com a API local, como em "Rodar com a API local"):

```bash
pnpm cf:build
pnpm cf:preview --port 3000   # na porta 3000, a mesma que o WEB_URL da API libera
```

**Cuidados com o adaptador:** o `proxy.ts` (middleware em Node) ainda é experimental no OpenNext, e cada versão nova do Next precisa ser suportada por ele. Antes de atualizar o Next, rode `pnpm cf:build` e `pnpm cf:preview` e confira as telas; o CI também roda o `cf:build`.

## Deploy antigo (Netlify), até a troca de DNS

O `netlify.toml` já traz o build (`pnpm build`, Node 24); o adaptador de Next.js da Netlify entra sozinho. Quando o domínio estiver no Cloudflare e o site no ar por lá, apague o projeto da Netlify e o `netlify.toml`.

1. Na Netlify: Add new project > o repositório `sinapse-web`. Production branch: `main`.
2. Variáveis (Site configuration > Environment variables):
   - `NEXT_PUBLIC_API_URL=https://api.<dominio>` (vai para o navegador e fica fixa no build: mudou, faça um novo deploy)
   - `API_URL=https://api.<dominio>` (Server Components)
3. Domain management: adicione `<dominio>` e crie no Cloudflare o registro que a Netlify pedir. O web precisa ficar no mesmo domínio pai da API, senão os cookies de login não passam.
4. Confira: a landing mostra os preços (vêm de `GET /v1/billing/plans`), dá para criar conta, entrar e abrir `/inicio`.

**Créditos do plano grátis:** são 300 por mês e cada deploy de produção gasta 15. O `netlify.toml` pula o build quando o commit só muda documentação (`docs/`, `*.md`, `.github/`). Com umas 10 pessoas, tráfego e requisições gastam pouco; o que pesa é a quantidade de deploys.

## Onde está cada coisa

- `CLAUDE.md`: stack, estrutura de pastas e regras do design system.
- `docs/produto.md`: o que o app faz, tela por tela.
- `docs/telas/`: as telas aprovadas (PNG, SVG e HTML), nos dois temas, no desktop e no celular.
- `docs/design-system/`: tokens, guia da marca e componentes.
