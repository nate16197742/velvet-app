import { Router } from "express";
import { GoogleGenAI, Type } from "@google/genai";
import { requireAuth, requireCreator, AuthRequest } from "../middleware/auth";

const router = Router();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

router.post("/draft", requireAuth, requireCreator, async (req: AuthRequest, res) => {
  try {
    const { topic, tone = "playful and exclusive", isPPV = false } = req.body;
    if (!topic) return res.status(400).json({ error: "Topic is required" });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Draft a Velvet creator post for: "${topic}". Tone: ${tone}. Format: ${isPPV ? "Pay-Per-View" : "Subscriber-exclusive"}.
Return JSON with "caption", "teaserText" (1-2 sentence hook shown before unlocking), and "suggestedPpvPrice" (USD number).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            caption: { type: Type.STRING },
            teaserText: { type: Type.STRING },
            suggestedPpvPrice: { type: Type.NUMBER },
          },
          required: ["caption", "teaserText", "suggestedPpvPrice"],
        },
      },
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch {
    res.status(500).json({ error: "AI failed to generate draft" });
  }
});

router.post("/ideas", requireAuth, requireCreator, async (req: AuthRequest, res) => {
  try {
    const { niche = "lifestyle and behind-the-scenes" } = req.body;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate 5 high-converting Velvet content ideas in the "${niche}" niche.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            ideas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  format: { type: Type.STRING },
                  hook: { type: Type.STRING },
                },
                required: ["title", "format", "hook"],
              },
            },
          },
          required: ["ideas"],
        },
      },
    });
    res.json(JSON.parse(response.text || '{"ideas":[]}'));
  } catch {
    res.status(500).json({ error: "AI failed to generate ideas" });
  }
});

export default router;
