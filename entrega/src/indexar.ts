/** Recalcula los embeddings del corpus y reescribe indice.json. */
import { buildIndex } from "./search.ts";

await buildIndex(true);
