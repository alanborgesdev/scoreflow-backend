# ScoreFlow backend

API do ScoreFlow, plataforma para encontrar e abrir partituras em PDF.

## Demonstração

API publicada: https://scoreflow-backend-w750.onrender.com/musicas

A leitura é pública. Alterações exigem login de administrador.

Documentação: https://scoreflow-backend-w750.onrender.com/docs

## Tecnologias

Node.js, TypeScript, Fastify, Prisma, PostgreSQL no Supabase, Zod, JWT, Vitest, GitHub Actions e Render.

## Como rodar

Crie um arquivo `.env` na raiz com as variáveis `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `JWT_SECRET`, `ADMIN_EMAIL` e `ADMIN_SENHA`. Depois rode:

    npm install
    npx prisma generate
    npx prisma migrate deploy
    npx prisma db seed
    npm run dev

A API fica disponível na porta 3000, com a documentação em `/docs`.

## Repositório relacionado

[Frontend](https://github.com/alanborgesdev/scoreflow-frontend)
