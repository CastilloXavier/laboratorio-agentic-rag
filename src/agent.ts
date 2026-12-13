import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from "openai/resources/chat/completions";
import { client, MODELO } from "./config.ts";
import type { SearchFn } from "./search.ts";
import { Recorder, type Resultado } from "./trace.ts";

export const MAX_ITERACIONES = 5;
const CHUNKS_POR_BUSQUEDA = 2;

export const AVISO_LIMITE =
  `No he podido encontrar una respuesta fiable en ${MAX_ITERACIONES} pasos, ` +
  "así que prefiero no inventarla. Prueba a reformular la pregunta o contacta con " +
  "atención al cliente.";

const SYSTEM_PROMPT = `Eres el asistente de atención al cliente de bet4bet, una casa de apuestas deportivas online.
Tienes una herramienta, buscar_documentacion, que busca en la documentación interna de bet4bet.

Cuándo BUSCAR:
- Siempre que la pregunta dependa de datos de bet4bet (condiciones, bonos, pagos, límites, plazos,
  horarios, proveedores, infraestructura, empresa...). Nunca respondas eso de memoria.
- Si un documento menciona una entidad intermedia (un proveedor, un centro de datos, un nivel, un
  tipo de límite...) y la respuesta depende de ella, haz otra búsqueda sobre esa entidad.
- Si los resultados no tratan del tema, reformula la consulta: los documentos legales usan
  vocabulario formal (p. ej. "reintegro del importe" en vez de "devolver el dinero").
- Si necesitas varios datos independientes, puedes lanzar varias búsquedas a la vez.

Cuándo NO buscar:
- Saludos, agradecimientos o preguntas de conocimiento general que no dependen de bet4bet
  (por ejemplo, qué es una cuota decimal). Respóndelas directamente.

Al responder:
- En español, breve y directo.
- Cita entre corchetes el id de cada documento que uses, por ejemplo [doc-07].
- Si tras buscar no encuentras el dato, di que no consta en la documentación. No inventes.`;

const TOOLS: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "buscar_documentacion",
      description:
        `Busca en la documentación interna de bet4bet y devuelve los ${CHUNKS_POR_BUSQUEDA} ` +
        "fragmentos más parecidos a la consulta, cada uno con su id, título, fuente, fecha y texto.",
      parameters: {
        type: "object",
        properties: {
          consulta: {
            type: "string",
            description: "Qué buscar, en lenguaje natural. Una sola idea por consulta.",
          },
        },
        required: ["consulta"],
        additionalProperties: false,
      },
    },
  },
];

/** Agentic RAG: el modelo decide si busca, qué busca y cuántas veces, hasta MAX_ITERACIONES. */
export async function runAgent(search: SearchFn, pregunta: string): Promise<Resultado> {
  const recorder = new Recorder();
  const buscar = recorder.wrapSearch(search);

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: pregunta },
  ];

  for (let iteracion = 1; iteracion <= MAX_ITERACIONES; iteracion++) {
    const respuesta = await client.chat.completions.create({
      model: MODELO,
      messages,
      tools: TOOLS,
    });
    recorder.registerCall(respuesta.usage);

    const mensaje = respuesta.choices[0]?.message;
    if (!mensaje) break;
    messages.push(mensaje as ChatCompletionMessageParam);

    const toolCalls = mensaje.tool_calls ?? [];
    if (toolCalls.length === 0) {
      return recorder.finish(pregunta, "agentic", mensaje.content ?? "");
    }

    // En la última iteración ya no habrá otra llamada que use los resultados: no buscamos.
    if (iteracion === MAX_ITERACIONES) break;

    // Un mismo mensaje puede traer varias tool_calls: hay que responder a TODAS,
    // cada una con su tool_call_id, o la siguiente llamada a la API falla.
    for (const toolCall of toolCalls) {
      let contenido: string;
      if (toolCall.type !== "function" || toolCall.function.name !== "buscar_documentacion") {
        contenido = JSON.stringify({ error: "Herramienta desconocida" });
      } else {
        try {
          const { consulta } = JSON.parse(toolCall.function.arguments);
          if (typeof consulta !== "string" || !consulta.trim()) throw new Error("consulta vacía");
          const chunks = await buscar(consulta, CHUNKS_POR_BUSQUEDA);
          contenido = JSON.stringify(
            chunks.map(({ similitud, ...c }) => ({ ...c, similitud: +similitud.toFixed(3) })),
          );
        } catch (error) {
          contenido = JSON.stringify({ error: `Argumentos no válidos: ${(error as Error).message}` });
        }
      }
      messages.push({ role: "tool", tool_call_id: toolCall.id, content: contenido });
    }
  }

  // Se agotaron las iteraciones sin respuesta final: avisamos en vez de inventar.
  return recorder.finish(pregunta, "agentic", AVISO_LIMITE, { iteraciones_agotadas: true });
}
