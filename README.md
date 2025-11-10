# CascataGrill Delivery (Next.js)

Aplicação de delivery e gestão operacional construída com Next.js (App Router), React e Prisma, integrando envio de mensagens via Evolution API/WhatsApp.

O projeto inclui páginas de administração (Dashboard, Usuários, Produtos, Pedidos, Vendas, Caixa, Configurações) e rotas de API para operações do domínio e integrações.

## Visão Geral
- Stack: `Next.js 15` (App Router), `React 19`, `TypeScript`, `Tailwind CSS`, `Radix UI`, `Prisma`, `PostgreSQL`.
- Integração WhatsApp: uso da Evolution API para envio de mensagens e webhook.
- Autenticação: `JWT` via middleware com proteção de rotas privadas.
- Deploy: Docker (output `standalone` do Next.js) e `docker-compose` com serviço Postgres.

## Requisitos
- Node.js 20+ (recomendado 20.x).
- Yarn ou npm (exemplos usam `yarn`).
- PostgreSQL acessível (local, em container ou serviço gerenciado).
- Docker e Docker Compose (opcional, para execução conteinerizada).

## Estrutura do Projeto
- Código fonte: `src/`
  - Páginas App Router: `src/app/(pages)/{dashboard,usuarios,produtos,pedidos,vendas,caixa,configuracoes,whatsapp}`
  - Login: `src/app/(auth)/login/page.tsx`
  - API Routes: `src/app/api/*` (login/logout, usuário, produto, pedido, transação, caixa, dashboard, whatsapp/enviar, webhook/whatsapp, evolution/*)
  - Middleware de autenticação: `src/middleware.ts`
  - Prisma Client: `src/lib/prisma.ts`
  - Integração WhatsApp: `src/lib/whatsapp.ts`
  - Utilitários: `src/lib/utils.ts`
- Configuração Next: `next.config.ts` (inclui `output: 'standalone'` para Docker).
- Banco de dados: `prisma/schema.prisma` e `prisma/migrations/*`.

## Variáveis de Ambiente
Crie um arquivo `.env` na raiz. Um exemplo está em `exemple-env`.

Principais variáveis:
- `DATABASE_URL`: string de conexão Postgres utilizada pelo Prisma.
- `JWT_SECRET`: segredo para assinar/validar tokens JWT (padrão definido em `next.config.ts`, ajuste em produção).
- `EVOLUTION_API_URL`: base URL da Evolution API.
- `EVOLUTION_API_KEY`: chave de API da Evolution.
- `SESSION_FILE_PATH` e `WHATSAPP_SESSION`: caminhos de sessão (opcional, se aplicável à integração).
- Para Docker Compose:
  - `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_SSLMODE`.

## Instalação
```bash
yarn install
# ou
npm install
```

O `postinstall` gera o Prisma Client automaticamente.

## Banco de Dados (Prisma)
- Gerar client: `yarn prisma generate`
- Aplicar migrações em desenvolvimento: `yarn prisma migrate dev`
- Aplicar migrações em produção: `yarn prisma migrate deploy`
- Sincronizar schema com DB existente: `yarn prisma db pull`

Certifique-se de que `DATABASE_URL` aponta para seu banco antes de rodar os comandos.

## Execução em Desenvolvimento
Inicia um servidor HTTP custom (Next.js) com `tsx`:
```bash
yarn dev
```
Abre em `http://localhost:3000`.

## Build e Produção (sem Docker)
```bash
yarn build   # gera artefatos
yarn start   # inicia servidor Next.js lendo PORT (default 3000)
```

## Conta de Teste
Para facilitar a avaliação, utilize a conta de teste abaixo.

- Login via interface: acesse `http://localhost:3000/login`.
- Credenciais:
  - `email`: `teste@cascatagrill.com.br`
  - `password`: `test123`
- Login via API: `POST /api/login`

Exemplo de payload:
```json
{
  "email": "teste@cascatagrill.com.br",
  "password": "test123"
}
```

Após autenticação bem-sucedida, o cookie `token` (JWT) é definido e permite acesso às rotas privadas.

## Docker e Docker Compose
O projeto está pronto para build `standalone` do Next.js e execução com Compose.

1. Configure o `.env` com as variáveis acima.
2. Suba com Compose:
```bash
docker compose up -d --build
```
- App disponível em `http://localhost:3001` (mapeado para porta interna 3000).
- Serviço `db` exposto em `localhost:5433` (mapeado para 5432 interno).

Migrações do Prisma:
- Recomenda-se aplicar as migrações no host antes do `docker compose up` ou executá-las contra o banco do container usando seu `DATABASE_URL` (ex.: `postgresql://USER:PASSWORD@localhost:5433/DB`).

## Scripts
- `dev`: `tsx watch src/server.ts`
- `build`: `next build`
- `start`: `tsx src/server.ts`
- `generate`: `prisma generate`
- `dbpull`: `prisma db pull`
- `lint`: `next lint`
- `postinstall`: `prisma generate`
- Auxiliares (seeding): `generate-seed`, `push-seed`

## Rotas de API (Resumo)
- Autenticação:
  - `POST /api/login`
  - `POST /api/logout`
- Domínio:
  - `GET/POST /api/usuario`, `GET/PUT/DELETE /api/usuario/[id]`, `GET /api/usuario/cpf/[cpf]`, `GET /api/usuario/telefone/[telefone]`
  - `GET/POST /api/produto`, `GET/PUT/DELETE /api/produto/[id]`
  - `GET/POST /api/pedido`, `GET/PUT/DELETE /api/pedido/[id]`
  - `GET/POST /api/transacao`, `GET/PUT/DELETE /api/transacao/[id]`, `GET /api/transacao/pedidoId/[pedidoId]`
  - `GET /api/caixa`
  - `GET /api/dashboard`
- WhatsApp/Evolution:
  - `POST /api/whatsapp/enviar` (envio de mensagens)
  - `POST /api/webhook/whatsapp` (recebimento de eventos)
  - `GET/POST /api/evolution/*` (status, disconnect, envio de texto/imagem, etc.)

As rotas privadas são protegidas pelo `middleware.ts` e exigem JWT válido no cookie `token`.

## Páginas Principais
- `/login` (autenticação)
- `/dashboard`
- `/usuarios`, `/produtos`, `/pedidos`, `/vendas`, `/caixa`, `/configuracoes`
- `/whatsapp` (envio massivo, mensagens)

## Dicas e Solução de Problemas
- Porta de desenvolvimento: `3000`; porta via Compose: `3001`.
- Se ocorrer erro de Prisma Client, rode `yarn prisma generate` e verifique `DATABASE_URL`.
- Mantenha `JWT_SECRET` seguro e diferente do exemplo em produção.
- Node 20+ evita incompatibilidades com Next 15/React 19.

## Licença
Uso interno. Ajuste conforme sua necessidade de distribuição.
