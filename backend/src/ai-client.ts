import { GoogleGenAI } from "@google/genai";

export const gemini = () => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function askAI(contents: string, json = false) {
  let last: unknown;
  for (const model of new Set([process.env.GEMINI_MODEL!, "gemini-3.5-flash-lite", "gemini-3.8-flash"])) {
    try {
      const r = await gemini().models.generateContent({
        model, contents,
        config: { httpOptions: { timeout: 20000 }, ...(json ? { responseMimeType: "application/json" } : {}) },
      });
      return r.text ?? "";
    } catch (e) { console.log(model, (e as Error).message); last = e; }
  }
  throw last;
}