import { config } from "./config.js";

const mockLines = {
  match_start: "Kick off the match with excitement and scene-setting. Answer in latin coloquial spanish this a soccer match.",
  goal: "Celebrate the finish with high energy and crowd emotion. Answer in latin coloquial spanish this a soccer match.",
  foul: "Call out the challenge clearly and keep the tension moving. Answer in latin coloquial spanish this a soccer match.",
  near_miss: "Build suspense and emphasize how close the chance was. Answer in latin coloquial spanish this a soccer match.",
  match_end: "Wrap up the action with a clean full-time signoff. Answer in latin coloquial spanish this a soccer match."
};


function buildPrompt(event, customContext) {
  const extraContext = customContext
    ? `Additional match context: ${customContext}`
    : "Additional match context: none provided.";

  return [
    "You are an energetic football commentator for a live amateur match.",
    "Write exactly 1 or 2 short sentences.",
    "Keep it clean, exciting, natural, and ready to be spoken aloud.",
    `Event: ${event.label}.`,
    `Direction: ${event.promptHint}`,
    extraContext
  ].join(" ");
}

function extractOpenAiText(payload) {
  if (typeof payload.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }

  const fragments = [];

  for (const item of payload.output || []) {
    if (item.type !== "message") {
      continue;
    }

    for (const content of item.content || []) {
      if (content.type === "output_text" && content.text) {
        fragments.push(content.text);
      }
    }
  }

  return fragments.join(" ").trim();
}

function extractGeminiText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts || [];
  return parts
    .map((part) => part.text)
    .filter(Boolean)
    .join(" ")
    .trim();
}

async function generateWithOpenAi(prompt) {
  if (!config.commentary.openAiApiKey) {
    throw new Error("OPENAI_API_KEY is missing.");
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.commentary.openAiApiKey}`
    },
    body: JSON.stringify({
      model: config.commentary.openAiModel,
      input: prompt
    })
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`OpenAI request failed: ${response.status} ${details}`);
  }

  const payload = await response.json();
  const text = extractOpenAiText(payload);

  if (!text) {
    throw new Error("OpenAI returned an empty commentary response.");
  }

  return text;
}

async function generateWithGemini(prompt) {
  if (!config.commentary.geminiApiKey) {
    throw new Error("GEMINI_API_KEY is missing.");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${config.commentary.geminiModel}:generateContent?key=${config.commentary.geminiApiKey}`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: prompt
            }
          ]
        }
      ]
    })
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${details}`);
  }

  const payload = await response.json();
  const text = extractGeminiText(payload);

  if (!text) {
    throw new Error("Gemini returned an empty commentary response.");
  }

  return text;
}

export async function generateCommentary({ event, customContext }) {
  const prompt = buildPrompt(event, customContext);
  const provider = config.commentary.provider.toLowerCase();

  if (provider === "openai") {
    return {
      provider: "openai",
      text: await generateWithOpenAi(prompt)
    };
  }

  if (provider === "gemini") {
    return {
      provider: "gemini",
      text: await generateWithGemini(prompt)
    };
  }

  return {
    provider: "mock",
    text: mockLines[event.type]
  };
}
