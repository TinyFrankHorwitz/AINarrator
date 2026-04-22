import { config } from "./config.js";
import { synthesizeWithPuter } from "./puterService.js";

async function synthesizeWithElevenLabs(text) {
  if (!config.tts.elevenLabsApiKey) {
    throw new Error("ELEVENLABS_API_KEY is missing.");
  }

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${config.tts.elevenLabsVoiceId}?output_format=mp3_44100_128`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "xi-api-key": config.tts.elevenLabsApiKey
    },
    body: JSON.stringify({
      text,
      model_id: config.tts.elevenLabsModelId,
      voice_settings: {
        stability: 0.45,
        similarity_boost: 0.8
      }
    })
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`ElevenLabs request failed: ${response.status} ${details}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return {
    provider: "elevenlabs",
    mode: "server-audio",
    audioBuffer: Buffer.from(arrayBuffer),
    receiverTtsConfig: null
  };
}

function createReceiverMode() {
  return {
    provider: "browser",
    mode: "receiver",
    useReceiverTts: true,
    useBrowserTts: true,
    audioBuffer: null,
    receiverTtsConfig: null
  };
}

export async function synthesizeSpeech(text) {
  const provider = config.tts.provider.toLowerCase();

  if (provider === "elevenlabs") {
    return synthesizeWithElevenLabs(text);
  }

  if (provider === "puter") {
    return synthesizeWithPuter(text);
  }

  return createReceiverMode();
}
