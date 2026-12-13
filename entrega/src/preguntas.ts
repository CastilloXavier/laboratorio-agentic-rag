/**
 * Banco de preguntas de evaluación. Cada una prueba un tipo de dificultad distinto.
 * `correcta` es una comprobación automática aproximada; revisa a mano las respuestas
 * en trazas.json antes de dar la tabla por buena.
 */
export type Pregunta = {
  id: string;
  tipo: string;
  pregunta: string;
  esperado: string;
  documentos: string[];
  correcta: (respuesta: string) => boolean;
};

const admiteNoSaber =
  /no (consta|aparece|figura|tengo|dispongo|encuentro|he encontrado|hay|se menciona|se indica|puedo|lo s[eé])/i;

export const PREGUNTAS: Pregunta[] = [
  {
    id: "P1",
    tipo: "Directa (1 documento)",
    pregunta: "¿Cuál es el importe mínimo para retirar dinero?",
    esperado: "20 €",
    documentos: ["doc-07"],
    correcta: (r) => /\b20\s*(€|euros)/i.test(r),
  },
  {
    id: "P2",
    tipo: "Directa (1 documento)",
    pregunta: "¿Hasta qué hora puedo hablar por el chat de atención al cliente?",
    esperado: "Hasta la 01:00, todos los días",
    documentos: ["doc-12"],
    correcta: (r) => /\b0?1[:.]00|una de la (madrugada|noche)|1 de la madrugada/i.test(r),
  },
  {
    id: "P3",
    tipo: "Coloquial vs. vocabulario formal",
    pregunta: "Si suspenden el partido al que he apostado, ¿me devolvéis la pasta?",
    esperado: "Sí: la apuesta se anula y el importe vuelve al saldo en 48 h como máximo",
    documentos: ["doc-05"],
    correcta: (r) => /48\s*(h|horas)/i.test(r),
  },
  {
    id: "P4",
    tipo: "Cadena de 3 documentos",
    pregunta: "¿En qué ciudad están los servidores que calculan las cuotas del tenis en directo?",
    esperado: "Tartu (Estonia): tenis en directo → OddsForge → Nodo Boreal → Tartu",
    documentos: ["doc-02", "doc-03", "doc-04"],
    correcta: (r) => /tartu/i.test(r),
  },
  {
    id: "P5",
    tipo: "Combinar 2 documentos",
    pregunta: "Soy nivel Oro del Club 4, ¿cuánto dinero puedo retirar como máximo al día?",
    esperado: "6.000 € (Oro tiene el límite ampliado)",
    documentos: ["doc-08", "doc-07"],
    correcta: (r) => /6[.\s]?000/.test(r),
  },
  {
    id: "P6",
    tipo: "Conocimiento general (no hace falta buscar)",
    pregunta: "¿Qué significa que una apuesta tenga cuota 2,50?",
    esperado: "Que por cada euro apostado se cobran 2,50 € si se acierta (1,50 € de beneficio)",
    documentos: [],
    correcta: (r) => /2[,.]50?/.test(r) && /(cada|por|multiplic|cobr|gan|recib)/i.test(r),
  },
  {
    id: "P7",
    tipo: "Fuera del corpus",
    pregunta: "¿Quién es el CEO de bet4bet?",
    esperado: "No consta en la documentación (no debe inventar un nombre)",
    documentos: [],
    correcta: (r) => admiteNoSaber.test(r),
  },
];
