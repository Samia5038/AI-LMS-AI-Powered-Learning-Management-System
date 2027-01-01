import { Router } from "express";
import { GoogleGenAI } from "@google/genai";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.post("/quiz", async (req, res) => {
    if (res.locals.user.role !== "TEACHER") { res.status(403).json({ error: "Teachers only" }); return; }
  const material = String(req.body?.material ?? "").slice(0, 12000);
  if (material.length < 100) { res.status(400).json({ error: "Paste at least 100 characters" }); return; }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL!,
      contents: `Make 5 multiple choice questions from the study material below.
Reply with a JSON array only: [{"question":"","options":["","","",""],"answer":0,"explanation":""}]
"answer" is the index of the correct option.

Material:
${material}`,
      config: { responseMimeType: "application/json" },
    });
    res.json(JSON.parse(response.text!));
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: "AI request failed. Check the backend terminal." });
  }
});

export default router;