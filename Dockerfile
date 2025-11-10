# Etapa de build
FROM node:20-alpine AS builder

WORKDIR /app

# Copiar arquivos de dependências
COPY package.json yarn.lock ./
COPY prisma ./prisma/

# Instala dependências do sistema, incluindo openssl e git (git pode ser necessário para alguma dependência durante o install)
# Embora o erro de git tenha ocorrido no 'runner', é mais seguro tê-lo aqui caso alguma dependência do yarn install precise.
# Se 'yarn install' funcionar sem ele, você pode remover 'git' daqui.
RUN apk add --no-cache openssl git 

# Instalar dependências (incluindo devDependencies como 'prisma')
# --frozen-lockfile garante que as versões do lockfile sejam usadas
RUN yarn install --frozen-lockfile

# Copiar o resto do código
COPY . .

# Gerar Prisma Client (necessário antes do build do Next.js)
# O 'yarn install' acima já deve ter rodado 'prisma generate' como postinstall, 
# mas executar explicitamente garante que esteja atualizado antes do build.
RUN yarn prisma generate 

# Build da aplicação Next.js (que inclui o prisma db push e next build)
# Garanta que 'output: standalone' está ativo no next.config.ts
RUN yarn build 

# -- Etapa de produção --
FROM node:20-alpine AS runner

WORKDIR /app

# Definir variáveis de ambiente ANTES de qualquer outra coisa, se possível
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

# Copiar APENAS os artefatos necessários da etapa 'builder'
# Isso é crucial para o 'standalone' funcionar
COPY --from=builder /app/public ./public
# O next.config.ts pode não ser estritamente necessário no runtime standalone, 
# mas não prejudica tê-lo se alguma lógica sua depender dele.
COPY --from=builder /app/next.config.ts ./ 
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# NÃO precisamos copiar a pasta /prisma inteira para a imagem final geralmente.
# O Prisma Client gerado e necessário já está dentro de .next/standalone/node_modules/@prisma/client
# A menos que você precise dos arquivos de schema ou migração no runtime (incomum para 'standalone'), remova a linha abaixo.
# Se precisar do schema para algo no runtime (ex: ler o datasource url), copie apenas o schema:
# COPY --from=builder /app/prisma/schema.prisma ./prisma/schema.prisma 

# ---> REMOVIDO <---
# RUN yarn add @prisma/client 
# Explicação: Desnecessário. O @prisma/client necessário já foi copiado dentro de .next/standalone/node_modules.
# Executar 'yarn add' aqui iria requerer 'yarn' e 'git' na imagem final, aumentando o tamanho e complexidade.

# ---> REMOVIDO <---
# RUN yarn prisma generate
# Explicação: Desnecessário. O Client já foi gerado na etapa de build e incluído no output standalone.
# Executar 'prisma generate' aqui exigiria a CLI do Prisma (devDependency) na imagem final.

# Expor a porta que a aplicação Next.js standalone vai ouvir (definida via ENV PORT ou padrão 3000)
EXPOSE 3000

# Healthcheck simples verificando se a aplicação responde na porta interna 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=5 \
  CMD node -e "require('http').get('http://localhost:3000', r => r.statusCode < 400 ? process.exit(0) : process.exit(1)).on('error', () => process.exit(1));"

# Comando para iniciar a aplicação standalone Next.js
# O ponto de entrada padrão para o output standalone é 'server.js' no diretório raiz.
CMD ["node", "server.js"]

# -- Etapa para migrações Prisma (one-off) --
FROM node:20-alpine AS migrator
WORKDIR /app
# Dependências necessárias para Prisma
RUN apk add --no-cache openssl
# Copiar node_modules (inclui devDependencies do builder) e prisma
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./package.json
ENV NODE_ENV=production
# Comando padrão para executar migrações
CMD ["npx", "prisma", "migrate", "deploy"]