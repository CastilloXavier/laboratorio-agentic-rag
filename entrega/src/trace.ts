import type { SearchFn } from "./search.ts";

export type Busqueda = { consulta: string; ids: string[] };

export type Traza = {
  pregunta: string;
  sistema: "naive" | "agentic";
  busquedas: Busqueda[];
  llamadas_modelo: number;
  tokens_entrada: number;
  tokens_salida: number;
  latencia_ms: number;
  respuesta: string;
  iteraciones_agotadas?: boolean;
};

export type Resultado = { respuesta: string; traza: Traza };

/** Acumula lo que pasa durante una consulta para construir su traza. */
export class Recorder {
  busquedas: Busqueda[] = [];
  llamadas = 0;
  tokensEntrada = 0;
  tokensSalida = 0;
  private inicio = performance.now();

  /** Envuelve search para registrar cada consulta y los ids que devuelve. */
  wrapSearch(search: SearchFn): SearchFn {
    return async (consulta, k) => {
      const resultados = await search(consulta, k);
      this.busquedas.push({ consulta, ids: resultados.map((r) => r.id) });
      return resultados;
    };
  }

  registerCall(usage?: { prompt_tokens: number; completion_tokens: number } | null) {
    this.llamadas++;
    this.tokensEntrada += usage?.prompt_tokens ?? 0;
    this.tokensSalida += usage?.completion_tokens ?? 0;
  }

  finish(
    pregunta: string,
    sistema: Traza["sistema"],
    respuesta: string,
    extra: Partial<Traza> = {},
  ): Resultado {
    return {
      respuesta,
      traza: {
        pregunta,
        sistema,
        busquedas: this.busquedas,
        llamadas_modelo: this.llamadas,
        tokens_entrada: this.tokensEntrada,
        tokens_salida: this.tokensSalida,
        latencia_ms: Math.round(performance.now() - this.inicio),
        respuesta,
        ...extra,
      },
    };
  }
}
