const connectionBadge = document.getElementById("receiver-connection");
const providerBadge = document.getElementById("receiver-provider");
const lastLine = document.getElementById("receiver-last-line");
const audioPlayer = document.getElementById("receiver-audio");

const queue = [];
let isPlaying = false;
let source;

function setConnection(text, state = "pending") {
  connectionBadge.textContent = text;
  connectionBadge.className = `status-pill ${state}`.trim();
}

function updateProvider(text) {
  providerBadge.textContent = text;
  providerBadge.classList.remove("muted");
}

function speakWithBrowser(text) {
  return new Promise((resolve, reject) => {
    if (!("speechSynthesis" in window)) {
      reject(new Error("Browser speech synthesis is not available in this environment."));
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    utterance.pitch = 1;
    utterance.volume = 1;
    utterance.onend = () => resolve();
    utterance.onerror = () => reject(new Error("Browser TTS playback failed."));
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  });
}

function waitForAudioEnded(audio) {
  return new Promise((resolve, reject) => {
    const onEnded = () => {
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      resolve();
    };

    const onError = () => {
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      reject(new Error("Audio playback failed on receiver."));
    };

    audio.addEventListener("ended", onEnded, { once: true });
    audio.addEventListener("error", onError, { once: true });
  });
}

async function playItem(item) {
  lastLine.textContent = item.commentary;
  updateProvider(`${item.commentaryProvider} + ${item.ttsProvider}`);

  if (item.audioUrl) {
    audioPlayer.src = `${item.audioUrl}?t=${Date.now()}`;
    await audioPlayer.play();
    await waitForAudioEnded(audioPlayer);
    return;
  }

  if (item.useBrowserTts) {
    await speakWithBrowser(item.commentary);
    return;
  }

  throw new Error("No playable audio payload was received.");
}

async function drainQueue() {
  if (isPlaying || !queue.length) {
    return;
  }

  isPlaying = true;

  while (queue.length) {
    const item = queue.shift();
    try {
      await playItem(item);
      setConnection("Receiver Live", "");
    } catch (error) {
      lastLine.textContent = error.message;
      setConnection("Playback Error", "error");
    }
  }

  isPlaying = false;
}

function connectStream() {
  setConnection("Connecting...", "pending");
  source = new EventSource("/api/stream");

  source.addEventListener("open", () => {
    setConnection("Receiver Live", "");
  });

  source.addEventListener("hello", (event) => {
    const payload = JSON.parse(event.data);
    updateProvider(`Listening for ${payload.ttsProvider} events`);
  });

  source.addEventListener("commentary", (event) => {
    queue.push(JSON.parse(event.data));
    drainQueue();
  });

  source.onerror = () => {
    setConnection("Reconnecting...", "pending");
    source.close();
    window.setTimeout(connectStream, 2000);
  };
}

connectStream();
