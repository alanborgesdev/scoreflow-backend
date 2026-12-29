# ScoreFlow backend

API do ScoreFlow, plataforma para encontrar e abrir partituras em PDF.

## Demonstração

API publicada: https://scoreflow-backend-w750.onrender.com/musicas

A leitura é pública. Alterações exigem login de administrador.

Documentação: https://scoreflow-backend-w750.onrender.com/docs

## Tecnologias

Node.js, TypeScript, Fastify, Prisma, PostgreSQL no Supabase, Zod, JWT, LangChain, Google Gemini, Vitest, GitHub Actions e Render.

## Decisões técnicas

- **Proteção das escritas:** criar, editar e excluir exigem um token JWT de administrador. O visitante de demonstração recebe um token, mas a API recusa qualquer alteração.
- **Login:** senha armazenada com bcrypt e limite de 5 tentativas por minuto.
- **Arquivos:** os PDFs ficam no Supabase Storage e o banco guarda o endereço.
- **Upload:** a API aceita até 10 MB e confere se o arquivo é mesmo um PDF.
- **Direitos autorais:** toda partitura exige fonte, licença e crédito.
- **Paginação no servidor:** a API devolve 10 músicas por vez.
- **Sem duplicatas:** título e compositor são comparados sem diferenciar maiúsculas.
- **Download por link:** a API só acessa sites permitidos e confere cada redirecionamento, como proteção contra SSRF.
- **Assistente com IA:** um agente LangChain com Gemini consulta o catálogo por uma ferramenta somente de leitura. Os links das respostas vêm do banco, não do texto do modelo.
- **Proteção do assistente:** limite de 5 perguntas por minuto, tempo máximo de 30 segundos e testes com o modelo simulado.

## Como rodar

Crie um arquivo `.env` na raiz com as variáveis `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_SENHA` e `GOOGLE_API_KEY`. Depois rode:

    npm install
    npx prisma generate
    npx prisma migrate deploy
    npx prisma db seed
    npm run dev

A API fica disponível na porta 3000, com a documentação em `/docs`.

## Repositório relacionado

[Frontend](https://github.com/alanborgesdev/scoreflow-frontend)
