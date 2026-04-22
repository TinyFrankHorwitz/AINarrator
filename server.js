import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import { config } from "./src/config.js";
import { EVENT_DEFINITIONS, getEventDefinition } from "./src/events.js";
import { generateCommentary } from "./src/commentaryService.js";
import { synthesizeSpeech } from "./src/ttsService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, "public");
const generatedDir = path.join(publicDir, "generated");
const receiverClients = new Set();
const recentEvents = [];

const app = express();
app.use(express.json());
app.use(express.static(publicDir));

if (!existsSync(generatedDir)) {
  await fs.mkdir(generatedDir, { recursive: true });
}

function buildPayload({ event, commentaryResult, ttsResult }) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    event,
    commentary: commentaryResult.text,
    commentaryProvider: commentaryResult.provider,
    ttsProvider: ttsResult.provider,
    audioUrl: ttsResult.audioUrl ?? null,
    useBrowserTts: Boolean(ttsResult.useBrowserTts),
    useReceiverTts: Boolean(ttsResult.useReceiverTts),
    receiverTtsConfig: ttsResult.receiverTtsConfig ?? null,
    createdAt: new Date().toISOString()
  };
}

function broadcastCommentary(payload) {
  for (const client of receiverClients) {
    client.res.write(`event: commentary\ndata: ${JSON.stringify(payload)}\n\n`);
  }
}

app.get("/api/status", (_req, res) => {
  res.json({
    ok: true,
    providers: {
      commentary: config.commentary.provider,
      tts: config.tts.provider
    },
    events: EVENT_DEFINITIONS,
    receiverClients: receiverClients.size,
    receiverUrl: "/receiver"
  });
});

app.get("/api/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const client = { res };
  receiverClients.add(client);

  res.write(`event: hello\ndata: ${JSON.stringify({
    ok: true,
    connectedAt: new Date().toISOString(),
    receiverCount: receiverClients.size,
    ttsProvider: config.tts.provider
  })}\n\n`);

  const heartbeat = setInterval(() => {
    res.write(`event: ping\ndata: ${JSON.stringify({ time: Date.now() })}\n\n`);
  }, 15000);

  req.on("close", () => {
    clearInterval(heartbeat);
    receiverClients.delete(client);
  });
});

app.get("/api/receiver-status", (_req, res) => {
  res.json({
    ok: true,
    connectedClients: receiverClients.size,
    lastEvent: recentEvents[recentEvents.length - 1] ?? null
  });
});

app.post("/api/commentary", async (req, res) => {
  const eventType = req.body?.eventType;
  const customContext = req.body?.context?.trim();
  const event = getEventDefinition(eventType);

  if (!event) {
    return res.status(400).json({
      error: "Unsupported event type."
    });
  }

  try {
    const commentaryResult = await generateCommentary({
      event,
      customContext
    });

    const ttsResult = await synthesizeSpeech(commentaryResult.text);

    if (ttsResult.audioBuffer) {
      const filename = `${Date.now()}-${event.type}.mp3`;
      const filePath = path.join(generatedDir, filename);
      await fs.writeFile(filePath, ttsResult.audioBuffer);
      ttsResult.audioUrl = `/generated/${filename}`;
    }

    const payload = buildPayload({
      event,
      commentaryResult,
      ttsResult
    });

    recentEvents.push(payload);
    if (recentEvents.length > 20) {
      recentEvents.shift();
    }

    broadcastCommentary(payload);

    return res.json({
      ok: true,
      ...payload,
      receiverClients: receiverClients.size
    });
  } catch (error) {
    console.error("Failed to generate commentary:", error);
    return res.status(500).json({
      error: error.message || "Failed to generate commentary."
    });
  }
});

app.get("/receiver", (_req, res) => {
  res.sendFile(path.join(publicDir, "receiver.html"));
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.listen(config.port, () => {
  console.log(`OBS AI Narrator running at http://localhost:${config.port}`);
});
