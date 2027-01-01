
import express from "express";
import OpenAI from "openai";
import dotenv from "dotenv";
import { fal } from "@fal-ai/client";

dotenv.config();

// FAL AI CONFIGURATION
const FAL_KEY = (process.env.FAL_KEY || "").replace(/\s/g, "");

if (FAL_KEY) {
  fal.config({ credentials: FAL_KEY });
}

const app = express();

app.use(express.json({ limit: "2mb" }));
app.use(express.static("public"));

// GROQ AI CONFIGURATION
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
        ...(Array.isArray(req.body.messages) ? req.body.messages : [])
      ]
    });

    res.json({
      reply: response.choices[0].message.content
    });

  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({
      error: "JARVIS chat failed."
    });
  }
});

// IMAGE GENERATION
app.post("/api/generate-image", async (req, res) => {
  try {
    if (!FAL_KEY) {
      return res.status(500).json({
        error: "FAL_KEY is missing in Render."
      });
    }

    const prompt = String(req.body.prompt || "").trim();

    if (!prompt || prompt.length > 2000) {
      return res.status(400).json({
        error: "Enter an image prompt under 2000 characters."
      });
    }

    console.log("JARVIS: Starting image generation.");

    const result = await fal.subscribe("fal-ai/flux/schnell", {
      input: {
        prompt,
        num_inference_steps: 4,
        num_images: 1
      },
      logs: true,
      onQueueUpdate(update) {
        console.log("FAL QUEUE STATUS:", update.status);

        if (update.status === "IN_PROGRESS") {
          update.logs?.forEach(log => {
            console.log("FAL:", log.message);
          });
        }
      }
    });

    const imageUrl = result?.data?.images?.[0]?.url;

    if (!imageUrl) {
      console.error("FAL returned no image URL.");
      console.error("FAL result:", JSON.stringify(result?.data));
      return res.status(500).json({
        error: "fal.ai completed without returning an image."
      });
    }

    console.log("JARVIS: Image generated successfully.");

    res.json({
      success: true,
      imageUrl
    });

  } catch (error) {
    console.error("FAL IMAGE ERROR:", error);
    console.error("FAL ERROR MESSAGE:", error?.message);
    console.error("FAL ERROR STATUS:", error?.status);
    console.error("FAL ERROR BODY:", error?.body);

    res.status(500).json({
      error: "Image generation failed. Check Render logs for the actual error."
    });
  }
});

// VIDEO GENERATION
app.post("/api/generate-video", async (req, res) => {
  try {
    if (!FAL_KEY) {
      return res.status(500).json({
        error: "FAL_KEY is missing in Render."
      });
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

    const videoUrl = result?.data?.video?.url;

    if (!videoUrl) {
      throw new Error("fal.ai returned no video URL.");
    }

    res.json({
      success: true,
      videoUrl
    });

  } catch (error) {
    console.error("FAL VIDEO ERROR:", error);
    res.status(500).json({
      error: "Video generation failed. Check Render logs."
    });
  }
});

// START SERVER
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("JARVIS ONLINE on port " + PORT);
});
