
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Нет сообщений"
      });
    }

    const contents = messages
      .filter(m => ["user", "model"].includes(m.role))
      .map(m => ({
        role: m.role,
        parts: [
          {
            text: String(m.text || "").slice(0, 4000)
          }
        ]
      }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents
    });

    res.json({
      reply: response.text
    });

  } catch (error) {
    console.error("GEMINI ERROR:", error);

    res.status(500).json({
      error: error.message || "Неизвестная ошибка"
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});