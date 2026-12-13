import { client, MODELO } from "./config.ts";
import type { SearchFn, SearchResult } from "./search.ts";
import { Recorder, type Resultado } from "./trace.ts";

const SYSTEM_PROMPT = `Eres el asistente de atención al cliente de bet4bet, una casa de apuestas deportivas online.
Responde en español, de forma breve, usando SOLO la información del contexto que se te da.
Cita entre corchetes el id de los documentos que uses, por ejemplo [doc-07].
Si el contexto no contiene la respuesta, dilo claramente: no inventes datos.`;

export function formatContext(chunks: SearchResult[]): string {
  return chunks
    .map((c) => `[${c.id}] ${c.titulo} (fuente: ${c.fuente}, fecha: ${c.fecha})\n${c.texto}`)
    .join("\n\n");
}

/** Naive RAG: una sola búsqueda con k chunks y una sola llamada al modelo. */
export async function answerQuestion(
  search: SearchFn,
  pregunta: string,
  k = 3,
): Promise<Resultado> {
  const recorder = new Recorder();
  const buscar = recorder.wrapSearch(search);

  const chunks = await buscar(pregunta, k);

  const respuesta = await client.chat.completions.create({
    model: MODELO,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Contexto:\n${formatContext(chunks)}\n\nPregunta: ${pregunta}` },
    ],
  });
  recorder.registerCall(respuesta.usage);

  const texto = respuesta.choices[0]?.message.content ?? "";
  return recorder.finish(pregunta, "naive", texto);
}
