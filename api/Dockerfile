FROM node:22-alpine AS deps

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts

RUN npm ci

FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/prisma ./prisma
COPY --from=deps /app/package.json ./package.json
COPY --from=deps /app/prisma.config.ts ./prisma.config.ts

COPY src ./src
COPY tsconfig.json ./tsconfig.json

RUN npx prisma generate

EXPOSE 4000

CMD ["npm", "run", "start"]
