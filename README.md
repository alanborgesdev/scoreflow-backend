# ScoreFlow backend

API do ScoreFlow, plataforma para encontrar e abrir partituras em PDF.

## Demonstração

API publicada em modo somente leitura: https://scoreflow-backend-w750.onrender.com/musicas

Documentação: https://scoreflow-backend-w750.onrender.com/docs

## Tecnologias

Node.js, TypeScript, Fastify, Prisma, PostgreSQL no Supabase, Zod, Vitest, GitHub Actions e Render.

## Como rodar

Crie um arquivo `.env` na raiz com a variável `DATABASE_URL` apontando para o seu banco PostgreSQL. Depois rode:

    npm install
    npx prisma generate
    npx prisma migrate deploy
    npx prisma db seed
    npm run dev

A API fica disponível na porta 3000, com a documentação em `/docs`.

## Repositório relacionado

[Frontend](https://github.com/alanborgesdev/scoreflow-frontend)
