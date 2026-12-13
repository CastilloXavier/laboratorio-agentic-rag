/**
 * Prueba una pregunta suelta con los dos sistemas y muestra la traza.
 *   npm run preguntar -- "¿Puedo hacer cash out en pádel?"
 */
import { runAgent } from "./agent.ts";
import { answerQuestion } from "./naive.ts";
import { createSearch } from "./search.ts";

const pregunta = process.argv.slice(2).join(" ");
if (!pregunta) {
  console.error('Uso: npm run preguntar -- "tu pregunta"');
  process.exit(1);
}

const search = await createSearch();
for (const [nombre, fn] of [
  ["NAIVE", () => answerQuestion(search, pregunta, 3)],
  ["AGENTIC", () => runAgent(search, pregunta)],
] as const) {
  const { respuesta, traza } = await fn();
  console.log(`\n=== ${nombre} ===\n${respuesta}\n`);
  console.log({ ...traza, respuesta: undefined });
}
