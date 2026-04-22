import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 3000),
  commentary: {
    provider: process.env.COMMENTARY_PROVIDER || "mock",
    geminiApiKey: process.env.GEMINI_API_KEY || "",
    geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash-lite",
    openAiApiKey: process.env.OPENAI_API_KEY || "",
    openAiModel: process.env.OPENAI_MODEL || "gpt-4.1-mini"
  },
  tts: {
    provider: process.env.TTS_PROVIDER || "browser",
    elevenLabsApiKey: process.env.ELEVENLABS_API_KEY || "",
    elevenLabsVoiceId: process.env.ELEVENLABS_VOICE_ID || "QpDQJR3frbDwOhTIo8nW",
    elevenLabsModelId: process.env.ELEVENLABS_MODEL_ID || "eleven_flash_v2_5",
    puterAuthToken: process.env.PUTER_AUTH_TOKEN || "",
    puterProvider: process.env.PUTER_TTS_PROVIDER || "aws-polly",
    puterVoice: process.env.PUTER_TTS_VOICE || "Joanna",
    puterEngine: process.env.PUTER_TTS_ENGINE || "neural",
    puterModel: process.env.PUTER_TTS_MODEL || "",
    puterTestMode: (process.env.PUTER_TTS_TEST_MODE || "false").toLowerCase() === "true"
  }
};
