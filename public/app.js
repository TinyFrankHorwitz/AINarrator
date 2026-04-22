const statusPill = document.getElementById("status-pill");
const providerSummary = document.getElementById("provider-summary");
const eventGrid = document.getElementById("event-grid");
const commentaryOutput = document.getElementById("commentary-output");
const eventTag = document.getElementById("event-tag");
const providerTag = document.getElementById("provider-tag");
const historyList = document.getElementById("history-list");
const contextInput = document.getElementById("context-input");

let events = [];
let isBusy = false;
let historyItems = [];

function updateStatus(text, state = "pending") {
  statusPill.textContent = text;
  statusPill.className = `status-pill ${state}`.trim();
}

function renderHistory(items) {
  historyList.innerHTML = "";

  if (!items.length) {
    const empty = document.createElement("li");
    empty.className = "history-empty";
    empty.textContent = "No commentary generated yet.";
    historyList.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const li = document.createElement("li");

    const time = document.createElement("span");
    time.className = "history-time";
    time.textContent = new Date(item.createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });

    const text = document.createElement("div");
    text.textContent = `${item.event.label}: ${item.commentary}`;

    li.append(time, text);
    historyList.appendChild(li);
  });
}

function setBusyState(nextBusy, activeType = null) {
  isBusy = nextBusy;
  document.querySelectorAll(".event-button").forEach((button) => {
    const isActive = button.dataset.eventType === activeType;
    button.disabled = nextBusy;
    button.classList.toggle("loading", nextBusy && isActive);
  });
}

async function triggerEvent(eventType) {
  if (isBusy) {
    return;
  }

  setBusyState(true, eventType);
  updateStatus("Generating...", "pending");

  try {
    const response = await fetch("/api/commentary", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        eventType,
        context: contextInput.value
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Request failed.");
    }

    commentaryOutput.textContent = result.commentary;
    eventTag.textContent = result.event.label;
    providerTag.textContent = `${result.commentaryProvider} + ${result.ttsProvider}`;
    providerTag.classList.remove("muted");

    historyItems = [{ ...result }, ...historyItems].slice(0, 6);
    renderHistory(historyItems);

    updateStatus(`Sent to ${result.receiverClients} receiver${result.receiverClients === 1 ? "" : "s"}`, "");
  } catch (error) {
    updateStatus("Error", "error");
    commentaryOutput.textContent = error.message;
    providerTag.textContent = "Check API setup";
    providerTag.classList.remove("muted");
  } finally {
    setBusyState(false);
  }
}

function renderButtons() {
  eventGrid.innerHTML = "";
  events.forEach((event) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `event-button ${event.type}`;
    button.dataset.eventType = event.type;
    button.innerHTML = `
      <span class="event-name">${event.label}</span>
      <span class="event-description">${event.promptHint}</span>
    `;
    button.addEventListener("click", () => triggerEvent(event.type));
    eventGrid.appendChild(button);
  });
}

async function boot() {
  updateStatus("Checking...", "pending");

  try {
    const response = await fetch("/api/status");
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to load status.");
    }

    events = result.events;
    renderButtons();
    renderHistory([]);
    providerSummary.textContent = `Commentary: ${result.providers.commentary} | Audio receiver: ${result.providers.tts} | OBS URL: ${window.location.origin}${result.receiverUrl}`;
    updateStatus("Ready Live", "");
  } catch (error) {
    providerSummary.textContent = error.message;
    updateStatus("Unavailable", "error");
  }
}

boot();
