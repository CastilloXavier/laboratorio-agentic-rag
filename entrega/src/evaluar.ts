/**
 * Ejecuta cada pregunta del banco con los dos sistemas, 3 veces cada uno,
 * y guarda todas las trazas en trazas.json.
 *
 *   npm run evaluar            -> todas las preguntas
 *   npm run evaluar -- P3 P4   -> solo esas preguntas (reemplaza sus trazas)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { runAgent } from "./agent.ts";
import { answerQuestion } from "./naive.ts";
import { PREGUNTAS } from "./preguntas.ts";
import { createSearch } from "./search.ts";
import type { Resultado, Traza } from "./trace.ts";

export const RUTA_TRAZAS = "trazas.json";
const EJECUCIONES = 3;

export type TrazaEvaluada = Traza & { id_pregunta: string; ejecucion: number; correcta: boolean };

const filtro = process.argv.slice(2).map((s) => s.toUpperCase());
const preguntas = filtro.length ? PREGUNTAS.filter((p) => filtro.includes(p.id)) : PREGUNTAS;

// Si se filtra, conservamos las trazas de las demás preguntas.
let trazas: TrazaEvaluada[] =
  filtro.length && existsSync(RUTA_TRAZAS)
    ? JSON.parse(readFileSync(RUTA_TRAZAS, "utf8")).filter(
        (t: TrazaEvaluada) => !filtro.includes(t.id_pregunta),
      )
    : [];

const search = await createSearch();

const sistemas: Record<Traza["sistema"], (pregunta: string) => Promise<Resultado>> = {
  naive: (pregunta) => answerQuestion(search, pregunta, 3),
  agentic: (pregunta) => runAgent(search, pregunta),
};

for (const p of preguntas) {
  for (const [nombre, sistema] of Object.entries(sistemas)) {
    for (let ejecucion = 1; ejecucion <= EJECUCIONES; ejecucion++) {
      const { traza } = await sistema(p.pregunta);
      const correcta = p.correcta(traza.respuesta);
      trazas.push({ id_pregunta: p.id, ejecucion, ...traza, correcta });
      writeFileSync(RUTA_TRAZAS, JSON.stringify(trazas, null, 2));

      const consultas = traza.busquedas.map((b) => `"${b.consulta}" → ${b.ids.join(",")}`);
      console.log(
        `${p.id} ${nombre.padEnd(7)} #${ejecucion} ${correcta ? "✔" : "✘"} ` +
          `${traza.busquedas.length} búsq · ${traza.llamadas_modelo} llam · ` +
          `${traza.tokens_entrada + traza.tokens_salida} tok · ${traza.latencia_ms} ms`,
      );
      for (const c of consultas) console.log(`      ${c}`);
    }
  }
}

console.log(`\n${trazas.length} trazas guardadas en ${RUTA_TRAZAS}. Siguiente paso: npm run informe`);
