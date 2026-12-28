import { ChatGoogle } from "@langchain/google";

async function main() {
  const model = new ChatGoogle("gemini-3.8-flash");
  const resposta = await model.invoke("Em uma frase, quem foi Bach?");
  console.log(resposta.text);
}

main().catch(console.error);
