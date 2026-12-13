# Laboratorio: naive RAG vs. agentic RAG — bet4bet

bet4bet es una casa de apuestas deportivas **inventada**. Su documentación (12 documentos cortos en
`corpus/documentos.json`) es la única fuente de verdad: cualquier dato correcto que dé el modelo
tiene que salir de ahí.

## Cómo ejecutarlo

Requisitos: Node 20 o superior.

```bash
npm install
cp .env.example .env        # y pon tu clave del curso en OPENAI_API_KEY
npm run indexar             # calcula los embeddings del corpus -> indice.json
npm run evaluar             # 7 preguntas x 2 sistemas x 3 ejecuciones -> trazas.json
npm run informe             # genera la tabla en resultados.md
```

Otros comandos:

```bash
npm run preguntar -- "¿Puedo hacer cash out en pádel?"   # una pregunta suelta, con los dos sistemas
npm run evaluar -- P3 P4                                 # repetir solo algunas preguntas
npm run entregar                                         # crea entrega.zip (sin node_modules ni .env)
```

`npm run evaluar` crea el índice solo si no existe o si el corpus ha cambiado.

## Estructura

| Archivo | Qué hace |
|---|---|
| `corpus/documentos.json` | Los 12 documentos (`id`, `titulo`, `fuente`, `fecha`, `texto`). Un documento = un chunk. |
| `src/search.ts` | Buscador en memoria: `buildIndex()` guarda los embeddings en `indice.json`; `search(consulta, k)` devuelve los k chunks con mayor similitud coseno. |
| `src/naive.ts` | `answerQuestion(search, pregunta, k)`: una búsqueda con k=3 y una llamada al modelo. |
| `src/agent.ts` | `runAgent(search, pregunta)`: bucle del agente escrito a mano con la herramienta `buscar_documentacion` (2 chunks por búsqueda) y un límite de 5 iteraciones. |
| `src/trace.ts` | Registra búsquedas, llamadas, tokens y latencia de cada consulta. |
| `src/preguntas.ts` | Banco de 7 preguntas, con su respuesta esperada y una comprobación automática. |
| `src/evaluar.ts` | Ejecuta la evaluación y escribe `trazas.json`. |
| `src/informe.ts` | Resume las trazas en la tabla de `resultados.md`. |

## Trampas del corpus, puestas a propósito

- **Cadena de 3 documentos** (P4): el catálogo (`doc-02`) dice que el tenis en directo lo
  suministra OddsForge; la ficha de proveedores (`doc-03`) dice que OddsForge calcula en el centro de
  datos Nodo Boreal; el documento de infraestructura (`doc-04`) dice que Nodo Boreal está en
  Tartu (Estonia). Ningún documento por sí solo responde a la pregunta.
- **Vocabulario formal frente a coloquial** (P3): `doc-05` habla de "reintegro del importe
  comprometido" y "operaciones de pronóstico declaradas nulas", mientras que el cliente pregunta
  "¿me devolvéis la pasta si suspenden el partido?".
- **Dos documentos combinados** (P5): el nivel Oro de Club 4 da el "límite de retirada ampliado"
  (`doc-08`), cuyo importe está en otro documento (`doc-07`).
- **Sin búsqueda** (P6) y **fuera del corpus** (P7), para ver si el agente sabe cuándo no buscar y
  si se inventa algo.

## Detalles de implementación

- Los embeddings se piden con `encoding_format: "float"`, porque con el formato por defecto el
  servicio del curso devuelve vectores que no sirven.
- Si un mensaje del modelo trae varias `tool_calls`, el agente responde a cada una con su
  `tool_call_id`.
- Si se agotan las 5 iteraciones, el agente no inventa una respuesta: devuelve un aviso y la traza
  lleva `iteraciones_agotadas: true`.
- La columna "correcta" la rellena una comprobación automática aproximada (`src/preguntas.ts`).
  Revisa las respuestas en `trazas.json` antes de entregar.
