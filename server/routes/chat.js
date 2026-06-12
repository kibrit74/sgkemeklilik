import { Router } from "express";
import { runChatReply } from "../services/chatAssistant.js";
import { createConfiguredModelClient } from "../services/llmAnalysis.js";

const router = Router();

router.post("/chat", async (req, res, next) => {
  const messages = Array.isArray(req.body.messages) ? req.body.messages.slice(-15) : [];
  const message = String(req.body.message || messages.at(-1)?.content || messages.at(-1)?.text || "").trim();

  if (!message && messages.length === 0) {
    res.status(400).json({ error: "Mesaj boş olamaz." });
    return;
  }

  try {
    const categorizerClient = createConfiguredModelClient(process.env, {
      modelName: process.env.GEMINI_FLASH_MODEL || "gemini-3.5-flash",
    });
    const modelClient = createConfiguredModelClient(process.env, {
      modelName: process.env.GEMINI_PRO_MODEL || process.env.GEMINI_MODEL_NAME || process.env.GEMINI_MODEL,
    });
    
    const result = await runChatReply({
      message,
      messages,
      context: req.body.context || {},
      modelClient,
      categorizerClient,
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
