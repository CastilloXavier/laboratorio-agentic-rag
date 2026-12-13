import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { client, MODELO_EMBEDDING } from "./config.ts";

export type Chunk = {
  id: string;
  titulo: string;
  fuente: string;
  fecha: string;
  texto: string;
};

export type SearchResult = Chunk & { similitud: number };

export type SearchFn = (consulta: string, k: number) => Promise<SearchResult[]>;

type IndexEntry = Chunk & { hash: string; embedding: number[] };
type Index = { modelo: string; documentos: IndexEntry[] };

const RUTA_CORPUS = "corpus/documentos.json";
const RUTA_INDICE = "indice.json";

// Lo que se convierte en vector: el título aporta contexto al texto.
function textoParaEmbedding(chunk: Chunk): string {
  return `${chunk.titulo}\n${chunk.texto}`;
}

function hashChunk(chunk: Chunk): string {
  return createHash("sha256").update(textoParaEmbedding(chunk)).digest("hex");
}

export async function embed(textos: string[]): Promise<number[][]> {
  const respuesta = await client.embeddings.create({
    model: MODELO_EMBEDDING,
    input: textos,
    // Con el formato por defecto (base64) el servicio del curso devuelve vectores inservibles.
    encoding_format: "float",
  });
  return [...respuesta.data]
    .sort((a, b) => a.index - b.index)
    .map((d) => d.embedding as number[]);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function loadCorpus(): Chunk[] {
  return JSON.parse(readFileSync(RUTA_CORPUS, "utf8"));
}

/**
 * Calcula los embeddings del corpus y los guarda en indice.json.
 * Si el índice ya existe y ningún documento ha cambiado, lo reutiliza sin llamar a la API.
 */
export async function buildIndex(forzar = false): Promise<Index> {
  const corpus = loadCorpus();

  if (!forzar && existsSync(RUTA_INDICE)) {
    const indice: Index = JSON.parse(readFileSync(RUTA_INDICE, "utf8"));
    const vigente =
      indice.modelo === MODELO_EMBEDDING &&
      indice.documentos.length === corpus.length &&
      corpus.every((c, i) => indice.documentos[i]?.hash === hashChunk(c));
    if (vigente) return indice;
  }

  const vectores = await embed(corpus.map(textoParaEmbedding));
  const indice: Index = {
    modelo: MODELO_EMBEDDING,
    documentos: corpus.map((c, i) => ({ ...c, hash: hashChunk(c), embedding: vectores[i] })),
  };
  writeFileSync(RUTA_INDICE, JSON.stringify(indice));
  console.log(`indice.json creado: ${corpus.length} documentos, ${vectores[0].length} dimensiones`);
  return indice;
}

/** Devuelve una función search(consulta, k) que busca en memoria sobre el índice. */
export async function createSearch(): Promise<SearchFn> {
  const indice = await buildIndex();

  return async function search(consulta: string, k: number): Promise<SearchResult[]> {
    const [vectorConsulta] = await embed([consulta]);
    return indice.documentos
      .map(({ embedding, hash, ...chunk }) => ({
        ...chunk,
        similitud: cosineSimilarity(vectorConsulta, embedding),
      }))
      .sort((a, b) => b.similitud - a.similitud)
      .slice(0, k);
  };
}
