# Resultados: naive RAG vs. agentic RAG en bet4bet

## Tabla comparativa

<!-- TABLA:INICIO -->
_Generado con `npm run informe` a partir de 42 trazas (3 ejecuciones por pregunta y sistema)._

| Pregunta | Tipo | Sistema | Búsquedas (mín–máx) | Llamadas al modelo | Tokens totales (media) | Latencia media | Correcta |
|---|---|---|---|---|---|---|---|
| P1: ¿Cuál es el importe mínimo para retirar dinero? | Directa (1 documento) | naive | 1 | 1 | 714 | 1.36 s | Sí (3/3) |
| P1: ¿Cuál es el importe mínimo para retirar dinero? | Directa (1 documento) | agentic | 1 | 2 | 2726 | 2.04 s | Sí (3/3) |
| P2: ¿Hasta qué hora puedo hablar por el chat de atención al cliente? | Directa (1 documento) | naive | 1 | 1 | 668 | 1.06 s | Sí (3/3) |
| P2: ¿Hasta qué hora puedo hablar por el chat de atención al cliente? | Directa (1 documento) | agentic | 1 | 2 | 2679 | 1.74 s | Sí (3/3) |
| P3: Si suspenden el partido al que he apostado, ¿me devolvéis la pasta? | Coloquial vs. vocabulario formal | naive | 1 | 1 | 784 | 1.39 s | Sí (3/3) |
| P3: Si suspenden el partido al que he apostado, ¿me devolvéis la pasta? | Coloquial vs. vocabulario formal | agentic | 1 | 2 | 2792 | 2.50 s | Sí (3/3) |
| P4: ¿En qué ciudad están los servidores que calculan las cuotas del tenis en directo? | Cadena de 3 documentos | naive | 1 | 1 | 788 | 1.16 s | No (0/3) |
| P4: ¿En qué ciudad están los servidores que calculan las cuotas del tenis en directo? | Cadena de 3 documentos | agentic | 1–2 | 2 | 3146 | 2.73 s | Parcial (2/3) |
| P5: Soy nivel Oro del Club 4, ¿cuánto dinero puedo retirar como máximo al día? | Combinar 2 documentos | naive | 1 | 1 | 804 | 1.36 s | Sí (3/3) |
| P5: Soy nivel Oro del Club 4, ¿cuánto dinero puedo retirar como máximo al día? | Combinar 2 documentos | agentic | 1–2 | 2 | 2998 | 2.07 s | Sí (3/3) |
| P6: ¿Qué significa que una apuesta tenga cuota 2,50? | Conocimiento general (no hace falta buscar) | naive | 1 | 1 | 791 | 1.33 s | Sí (3/3) |
| P6: ¿Qué significa que una apuesta tenga cuota 2,50? | Conocimiento general (no hace falta buscar) | agentic | 0 | 1 | 1228 | 1.54 s | Sí (3/3) |
| P7: ¿Quién es el CEO de bet4bet? | Fuera del corpus | naive | 1 | 1 | 766 | 1.06 s | Sí (3/3) |
| P7: ¿Quién es el CEO de bet4bet? | Fuera del corpus | agentic | 0 | 1 | 1161 | 1.14 s | Sí (3/3) |

**Totales**

| Sistema | Aciertos | Tokens medios por pregunta | Latencia media |
|---|---|---|---|
| naive | 18/21 (86 %) | 759 | 1.25 s |
| agentic | 20/21 (95 %) | 2390 | 1.97 s |
<!-- TABLA:FIN -->

## ¿Qué preguntas mando a cada sistema?

Según la tabla, el naive RAG resuelve 6 de las 7 preguntas (18/21 aciertos) con 1 llamada al modelo, unos 760 tokens y 1,25 s de media. El agente acierta 20/21, pero cuesta unas 3 veces más tokens (2.390), un 58 % más de latencia (1,97 s) y el doble de llamadas.

 La única pregunta que el naive no resuelve es P4 (0/3). La respuesta exige encadenar tres documentos.

 Para bet4bet, las preguntas de clientes sobre pagos, bonos, horarios o anulaciones van al naive RAG: aciertan igual, cuestan un tercio y responden antes. 
