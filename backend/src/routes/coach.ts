import { Router } from "express";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

async function askAI(contents: string, json = false) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const models = [process.env.GEMINI_MODEL!, "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash"];
  let lastError: unknown;

  for (const model of new Set(models)) {
    const start = Date.now();
    try {
      const r = await ai.models.generateContent({
        model,
        contents,
        config: {
          httpOptions: { timeout: 15000 }, // 15 sec er beshi opekkha na
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          ...(json ? { responseMimeType: "application/json" } : {}),
        },
      });
      console.log(`${model} OK in ${Date.now() - start} ms`);
      return r.text ?? "";
    } catch (e) {
      console.log(`${model} failed in ${Date.now() - start} ms:`, (e as Error).message);
      lastError = e;
    }
  }
  throw lastError;
}


router.post("/plan", async (req, res) => {
  const id = res.locals.user.id;
  const pending = await prisma.post.findMany({
    where: { type: "ASSIGNMENT", class: { students: { some: { userId: id } } }, submissions: { none: { studentId: id } } },
    select: { title: true, dueDate: true },
  });
  const grades = await prisma.submission.findMany({
    where: { studentId: id, grade: { not: null } },
    select: { grade: true, feedback: true, post: { select: { title: true } } },
  });
  const quizzes = await prisma.attempt.findMany({
    where: { studentId: id }, select: { score: true, quiz: { select: { title: true } } },
  });

  try {
    const text = await askAI(`You are a study coach. Today is ${new Date().toDateString()}.
Make a study plan for today with at most 5 tasks. Put close deadlines and weak topics first.
Reply with a JSON array only: [{"task":"","minutes":25,"why":""}]
Data: ${JSON.stringify({ pending, grades, quizzes })}`, true);
    res.json(JSON.parse(text));
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: "AI request failed. Try again." });
  }
});

router.post("/hint", async (req, res) => {
  const question = String(req.body?.question ?? "").trim().slice(0, 2000);
  if (!question) { res.status(400).json({ error: "Write your question" }); return; }
  try {
    res.json({ hint: await askAI(`You are a tutor. Never give the final answer or full solution.
Give one short hint and one guiding question in simple English.
Student question: ${question}`) });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: `AI request failed (code ${(e as { status?: number }).status ?? "unknown"})` });
  }
});

export default router;