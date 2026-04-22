import { createRequire } from "node:module";
import { config } from "./config.js";

const require = createRequire(import.meta.url);
const { init } = require("@heyputer/puter.js/src/init.cjs");

let puterClient;

function getPuterClient() {
  if (!config.tts.puterAuthToken) {
    throw new Error("PUTER_AUTH_TOKEN is missing.");
  }

  if (!puterClient) {
    puterClient = init(config.tts.puterAuthToken);
  }

  return puterClient;
}

function buildPuterOptions() {
  const options = {
    provider: config.tts.puterProvider,
    voice: config.tts.puterVoice,
    test_mode: config.tts.puterTestMode
  };

  if (config.tts.puterEngine) {
    options.engine = config.tts.puterEngine;
  }

  if (config.tts.puterModel) {
    options.model = config.tts.puterModel;
  }

  return options;
}

export async function synthesizeWithPuter(text) {
  const puter = getPuterClient();
  const audio = await puter.ai.txt2speech(text, buildPuterOptions());
  const audioUrl = String(audio);

  if (!audioUrl) {
    throw new Error("Puter returned an empty audio response.");
  }

  const response = await fetch(audioUrl);

  if (!response.ok) {
    throw new Error(`Failed to download Puter audio: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();

  return {
    provider: "puter",
    mode: "server-audio",
    audioBuffer: Buffer.from(arrayBuffer),
    receiverTtsConfig: null
  };
}
