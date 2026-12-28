import { ChatGoogle } from "@langchain/google";

for (const nome of ["gemini-3.8-flash", "gemini-3.5-flash-lite"]) {
    const model = new ChatGoogle({ model: nome, maxRetries: 0 });
    console.time(nome);
    try {
        await model.invoke("Em uma frase, quem foi Bach?");
    } catch (error) {
        console.log((error as Error).message);
    }
    console.timeEnd(nome);
}
