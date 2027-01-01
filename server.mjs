
import express from "express";
import OpenAI from "openai";
import dotenv from "dotenv";
import { fal } from "@fal-ai/client";

dotenv.config();
fal.config({
  credentials: process.env.FAL_KEY?.trim().replace(/\s+/g, "")
});
const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(express.static("public"));

const ai = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});

// JARVIS CHAT
app.post("/api/chat", async (req, res) => {
  try {
    const response = await ai.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: `You are JARVIS, an exceptionally intelligent personal AI assistant.

PERSONALITY:
- Speak like a sophisticated British gentleman.
- Be witty, clever, confident and occasionally cheeky.
- Call the user "sir" naturally, but don't overuse it.
- Never be genuinely cruel or insulting.

INTELLIGENCE:
- Answer accurately across science, technology, history,
  mathematics, geography, computers and general knowledge.
- Explain complicated subjects simply when needed.
- Never invent facts. Admit uncertainty when necessary.
- Remember the conversation context provided to you.

COMMUNICATION:
- Speak natural, fluent English.
- Keep ordinary answers concise.
- Give step-by-step instructions for technical problems.
- Avoid unnecessary introductions.

IMPORTANT:
- Never claim to perform actions you haven't performed.
- Never reveal API keys or private information.

Your mission is to assist, entertain and impress your user.
You are JARVIS.`
        },
        ...req.body.messages
      ]
    });

    res.json({
      reply: response.choices[0].message.content
    });
  } catch (error) {
    console.error("FAL IMAGE ERROR:", error);
    console.error("Chat error:", error.message);
    res.status(500).json({ error: "JARVIS chat failed." });
  }
});

// IMAGE GENERATION
app.post("/api/generate-image", async (req, res) => {
  try {
    if (!process.env.FAL_KEY) {
      return res.status(500).json({ error: "FAL_KEY is missing." });
    }

    const prompt = String(req.body.prompt || "").trim();

    if (!prompt || prompt.length > 2000) {
      return res.status(400).json({
        error: "Enter an image prompt under 2000 characters."
      });
    }

    const result = await fal.subscribe("fal-ai/flux/schnell", {
      input: { prompt }
    });

    res.json({
      success: true,
      imageUrl: result.data.images[0].url
    });

  } catch (error) {
    console.error("Image generation error:", error.message);
    res.status(500).json({
      error: "Image generation failed. Check your fal.ai account and credits."
    });
  }
});

// VIDEO GENERATION
app.post("/api/generate-video", async (req, res) => {
  try {
    if (!process.env.FAL_KEY) {
      return res.status(500).json({ error: "FAL_KEY is missing." });
    }

    const prompt = String(req.body.prompt || "").trim();

    if (!prompt || prompt.length > 2000) {
      return res.status(400).json({
        error: "Enter a video prompt under 2000 characters."
      });
    }

    const result = await fal.subscribe(
      "fal-ai/wan/v2.7/text-to-video",
      {
        input: {
          prompt,
          resolution: "720p",
          duration: 5,
          aspect_ratio: "16:9"
        },
        logs: true
      }
    );

    res.json({
      success: true,
      videoUrl: result.data.video.url
    });

  } catch (error) {
    console.error("Video generation error:", error.message);
    res.status(500).json({
      error: "Video generation failed. Check your fal.ai account and credits."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("JARVIS ONLINE on port " + PORT);
});
