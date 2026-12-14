
const $ = id => document.getElementById(id);

const messages = $("messages");
const statusEl = $("status");

let recognition = null;

const langCodes = {
  "বাংলা": "bn-IN",
  "English": "en-IN",
  "اردو": "ur-PK",
  "العربية": "ar-SA"
};

function addMessage(text, who) {
  const el = document.createElement("div");
  el.className = "msg " + (who === "user" ? "user" : "bot");
  el.textContent = text;
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
}

function say(text) {
  if (!("speechSynthesis" in window)) {
    statusEl.textContent = "Voice output unavailable.";
    return;
  }

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = langCodes[$("language").value] || "en-IN";
  utterance.rate = 0.95;

  utterance.onstart = () => {
    statusEl.textContent = "Jarvis is speaking...";
  };

  utterance.onend = () => {
    statusEl.textContent = "Ready, Sir.";
  };

  utterance.onerror = () => {
    statusEl.textContent = "Voice output error.";
  };

  speechSynthesis.speak(utterance);
}

async function askJarvis(question) {
  const endpoint = $("api").value.trim();

  if (!endpoint) {
    return "Please connect my AI server first.";
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: question,
        language: $("language").value
      })
    });

    const raw = await response.text();

    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return "SERVER ERROR " + response.status + ": Invalid server response.";
    }

    if (!response.ok) {
      return "SERVER ERROR " + response.status +
        ": " + (data.details || data.error || "Unknown error");
    }

    return data.reply ||
      data.response ||
      "Empty response from AI.";

  } catch (error) {
    return "CONNECTION ERROR: " + error.message;
  }
}

async function submit(text) {
  const question = (text || $("prompt").value).trim();

  if (!question) return;

  $("prompt").value = "";
  addMessage(question, "user");

  statusEl.textContent = "Thinking...";
  $("send").disabled = true;

  try {
    const answer = await askJarvis(question);
    addMessage(answer, "bot");
    say(answer);
  } catch (error) {
    addMessage("Error: " + error.message, "bot");
    statusEl.textContent = "Something went wrong.";
  } finally {
    $("send").disabled = false;
  }
}

// Send button
$("send").addEventListener("click", () => submit());

// Enter key
$("prompt").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    submit();
  }
});

// Save backend URL
$("save").addEventListener("click", () => {
  const url = $("api").value.trim();

  if (url && !url.startsWith("https://")) {
    statusEl.textContent = "Please enter a valid HTTPS URL.";
    return;
  }

  localStorage.setItem("jarvis_api", url);
  statusEl.textContent = "Backend URL saved successfully.";
});

// Load saved URL
$("api").value = localStorage.getItem("jarvis_api") || "";

// Microphone
$("mic").addEventListener("click", () => {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    statusEl.textContent =
      "Speech recognition is not supported. Try Chrome.";
    return;
  }

  if (recognition) {
    recognition.abort();
  }

  recognition = new SpeechRecognition();
  recognition.lang = langCodes[$("language").value] || "en-IN";
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    statusEl.textContent = "Listening...";
  };

  recognition.onresult = event => {
    const heard = event.results[0][0].transcript;
    submit(heard);
  };

  recognition.onerror = event => {
    statusEl.textContent = "Voice input error: " + event.error;
  };

  recognition.onend = () => {
    if (statusEl.textContent === "Listening...") {
      statusEl.textContent = "Ready, Sir.";
    }
  };

  try {
    recognition.start();
  } catch (error) {
    statusEl.textContent = "Microphone error: " + error.message;
  }
});

// Stop voice
$("stop").addEventListener("click", () => {
  if (recognition) {
    recognition.abort();
  }

  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
  }

  statusEl.textContent = "Voice stopped.";
});

// Service worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => {
        console.error("Service Worker:", error);
      });
  });
}
