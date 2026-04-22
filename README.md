# OBS AI Narrator MVP

A simple MVP for live amateur football broadcasts that turns button presses into AI-generated commentary and streams playback to a dedicated OBS browser-source receiver.

## What it does

- Shows a sports-style control panel with match event buttons
- Generates 1-2 sentence commentator lines for each event
- Converts commentary to audio with ElevenLabs, browser speech, or Puter
- Streams commentary events to a separate receiver page for OBS audio playback

## Stack

- Frontend: HTML/CSS/JavaScript control panel
- Backend: Node.js + Express
- Commentary: Gemini, OpenAI, or mock mode
- Speech: ElevenLabs, browser speech synthesis, or Puter server-side TTS
- OBS integration: dedicated Browser Source receiver page fed by server-sent events

## Quick start

1. Install dependencies:

```bash
npm install
```

2. Copy the environment template:

```bash
copy .env.example .env
```

3. Choose your providers in `.env`.

For a zero-key demo:

```env
COMMENTARY_PROVIDER=mock
TTS_PROVIDER=browser
```

For Gemini + ElevenLabs:

```env
COMMENTARY_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
TTS_PROVIDER=elevenlabs
ELEVENLABS_API_KEY=your_key_here
```

For Puter-based server TTS:

```env
COMMENTARY_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
TTS_PROVIDER=puter
PUTER_AUTH_TOKEN=your_token_here
PUTER_TTS_PROVIDER=aws-polly
PUTER_TTS_VOICE=Joanna
PUTER_TTS_ENGINE=neural
```

4. Start the app:

```bash
npm start
```

5. Open the control panel at `http://localhost:3000`

## OBS setup

1. Open the control panel in your normal browser at `http://localhost:3000`.
2. In OBS, add a new `Browser Source`.
3. Set the Browser Source URL to `http://localhost:3000/receiver`.
4. Keep `Control audio via OBS` enabled so OBS owns the sound from that page.
5. Trigger events from the control panel and the receiver page in OBS will play the commentary audio.

## Notes

- `puter` TTS now runs on the Node server using your `PUTER_AUTH_TOKEN`, so the OBS browser source does not need popup auth.
- Browser speech fallback is useful for testing, but cloud TTS is the better choice for more consistent broadcast output.
- Generated ElevenLabs and Puter audio files are saved to `public/generated/`.
