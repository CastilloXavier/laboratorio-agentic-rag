import "dotenv/config";
import OpenAI from "openai";

function requerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) {
    throw new Error(`Falta la variable ${nombre} en el archivo .env (mira .env.example)`);
  }
  return valor;
}

export const client = new OpenAI({
  apiKey: requerida("OPENAI_API_KEY"),
  baseURL: requerida("OPENAI_BASE_URL"),
});

export const MODELO = process.env.MODELO ?? "fast";
export const MODELO_EMBEDDING = process.env.MODELO_EMBEDDING ?? "embed";
