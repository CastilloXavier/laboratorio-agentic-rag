/**
 * Lee trazas.json y escribe la tabla comparativa en resultados.md,
 * entre los marcadores TABLA:INICIO y TABLA:FIN. El resto del archivo
 * (el análisis escrito a mano) se conserva.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { PREGUNTAS } from "./preguntas.ts";

type T = {
  id_pregunta: string;
  sistema: "naive" | "agentic";
  busquedas: unknown[];
  llamadas_modelo: number;
  tokens_entrada: number;
  tokens_salida: number;
  latencia_ms: number;
  correcta: boolean;
};

const RUTA = "resultados.md";
const INICIO = "<!-- TABLA:INICIO -->";
const FIN = "<!-- TABLA:FIN -->";

const trazas: T[] = JSON.parse(readFileSync("trazas.json", "utf8"));

const media = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const rango = (xs: number[]) => {
  const [min, max] = [Math.min(...xs), Math.max(...xs)];
  return min === max ? `${min}` : `${min}–${max}`;
};
const fmt = (n: number) => Math.round(n).toLocaleString("es-ES");

const filas: string[] = [
  "| Pregunta | Tipo | Sistema | Búsquedas (mín–máx) | Llamadas al modelo | Tokens totales (media) | Latencia media | Correcta |",
  "|---|---|---|---|---|---|---|---|",
];
const totales: Record<string, { tokens: number[]; latencia: number[]; ok: number; n: number }> = {};

for (const p of PREGUNTAS) {
  for (const sistema of ["naive", "agentic"] as const) {
    const grupo = trazas.filter((t) => t.id_pregunta === p.id && t.sistema === sistema);
    if (!grupo.length) continue;
    const tokens = grupo.map((t) => t.tokens_entrada + t.tokens_salida);
    const latencias = grupo.map((t) => t.latencia_ms);
    const ok = grupo.filter((t) => t.correcta).length;
    filas.push(
      `| ${p.id}: ${p.pregunta} | ${p.tipo} | ${sistema} | ${rango(grupo.map((t) => t.busquedas.length))} | ` +
        `${rango(grupo.map((t) => t.llamadas_modelo))} | ${fmt(media(tokens))} | ` +
        `${(media(latencias) / 1000).toFixed(2)} s | ${ok === grupo.length ? "Sí" : ok === 0 ? "No" : "Parcial"} (${ok}/${grupo.length}) |`,
    );
    const tot = (totales[sistema] ??= { tokens: [], latencia: [], ok: 0, n: 0 });
    tot.tokens.push(...tokens);
    tot.latencia.push(...latencias);
    tot.ok += ok;
    tot.n += grupo.length;
  }
}

const resumen = [
  "| Sistema | Aciertos | Tokens medios por pregunta | Latencia media |",
  "|---|---|---|---|",
  ...Object.entries(totales).map(
    ([s, t]) =>
      `| ${s} | ${t.ok}/${t.n} (${Math.round((100 * t.ok) / t.n)} %) | ${fmt(media(t.tokens))} | ${(media(t.latencia) / 1000).toFixed(2)} s |`,
  ),
];

const bloque = [
  INICIO,
  `_Generado con \`npm run informe\` a partir de ${trazas.length} trazas (3 ejecuciones por pregunta y sistema)._`,
  "",
  ...filas,
  "",
  "**Totales**",
  "",
  ...resumen,
  FIN,
].join("\n");

const plantilla = `# Resultados: naive RAG vs. agentic RAG en bet4bet\n\n## Tabla comparativa\n\n${INICIO}\n${FIN}\n\n## ¿Qué preguntas mando a cada sistema?\n\n_(Escribe aquí el análisis a partir de la tabla.)_\n`;
const actual = existsSync(RUTA) ? readFileSync(RUTA, "utf8") : plantilla;
const nuevo = actual.includes(INICIO)
  ? actual.replace(new RegExp(`${INICIO}[\\s\\S]*?${FIN}`), bloque)
  : `${actual}\n\n${bloque}\n`;

writeFileSync(RUTA, nuevo);
console.log(`Tabla escrita en ${RUTA}`);
