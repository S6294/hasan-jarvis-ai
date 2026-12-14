
const $ = id => document.getElementById(id);

const messages = $("messages");
const statusEl = $("status");

let recognition = null;
let keepListening = false;
let isListening = false;
let isBusy = false;
let awaitingCommand = false;
let restartTimer = null;

const langCodes = {
  "বাংলা": "bn-IN",
  "English": "en-IN",
  "اردو": "ur-PK",
  "العربية": "ar-SA"
};

function selectedLanguage() {
  return langCodes[$("language").value] || "en-IN";
}

function addMessage(text, who) {
  const el = document.createElement("div");
  el.className = "msg " + (who === "user" ? "user" : "bot");
  el.textContent = text;
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
}

// WAKE WORD DETECTION
function detectWakeWord(text) {
  const value = text
    .toLowerCase()
    .trim()
    .replace(/[.,!?،؛।]/g, " ");

  const wakeWords = [
    "hey jarvis",
    "hi jarvis",
    "ok jarvis",
    "okay jarvis",
    "jarvis",
    "হে জার্ভিস",
    "এই জার্ভিস",
    "জার্ভিস",
    "ও জার্ভিস",
    "ارے جاروس",
    "اے جاروس",
    "جاروس",
    "يا جارفس"
  ];

  for (const word of wakeWords) {
    if (value.startsWith(word)) {
      return {
        detected: true,
        command: value.slice(word.length).trim()
      };
    }
  }

  return {
    detected: false,
    command: ""
  };
}

function stopRecognition(abort = false) {
  clearTimeout(restartTimer);

  if (!recognition) return;

  try {
    if (abort) {
      recognition.abort();
    } else {
      recognition.stop();
    }
  } catch (error) {
    console.log("Recognition stop:", error);
  }
}

function scheduleListening(delay = 700) {
  clearTimeout(restartTimer);

  if (!keepListening || isBusy) return;

  restartTimer = setTimeout(() => {
    startRecognition();
  }, delay);
}

// TEXT TO SPEECH
function say(text) {
  if (!("speechSynthesis" in window)) {
    statusEl.textContent = "Voice output unavailable.";
    isBusy = false;
    scheduleListening();
    return;
  }

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = selectedLanguage();
  utterance.rate = 0.95;
  utterance.pitch = 1;

  utterance.onstart = () => {
    statusEl.textContent = "Jarvis is speaking...";
  };

  utterance.onend = () => {
    isBusy = false;
    statusEl.textContent = awaitingCommand
      ? "Listening for your command..."
      : "Ready, Sir.";
    scheduleListening(700);
  };

  utterance.onerror = () => {
    isBusy = false;
    statusEl.textContent = "Voice output error.";
    scheduleListening(1000);
  };

  speechSynthesis.speak(utterance);
}

function handleLocalCommand(question) {
  const q = question.toLowerCase().trim();

  // Time
  if (
    q.includes("time") ||
    q.includes("কটা বাজে") ||
    q.includes("সময় বল") ||
    q.includes("وقت کیا ہے")
  ) {
    return "এখন সময় " + new Date().toLocaleTimeString(
      "en-IN",
      { hour: "numeric", minute: "2-digit" }
    );
  }

  // Date
  if (
    q.includes("date") ||
    q.includes("আজ কত তারিখ") ||
    q.includes("আজকের তারিখ") ||
    q.includes("تاریخ")
  ) {
    return "আজকের তারিখ " + new Date().toLocaleDateString(
      "en-IN",
      {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
      }
    );
  }

  // Open websites
  const websites = [
    { words: ["open youtube", "ইউটিউব খোলো"], url: "https://www.youtube.com" },
    { words: ["open google", "গুগল খোলো"], url: "https://www.google.com" },
    { words: ["open whatsapp", "হোয়াটসঅ্যাপ খোলো"], url: "https://web.whatsapp.com" },
    { words: ["open facebook", "ফেসবুক খোলো"], url: "https://www.facebook.com" },
    { words: ["open instagram", "ইনস্টাগ্রাম খোলো"], url: "https://www.instagram.com" }
  ];

  for (const site of websites) {
    if (site.words.some(word => q.includes(word))) {
      window.open(site.url, "_blank");
      return "Opening now, Sir.";
    }
  }

  // Google search
  const searchPrefixes = [
    "search for ",
    "google search ",
    "সার্চ কর ",
    "খুঁজে দাও "
  ];

  for (const prefix of searchPrefixes) {
    if (q.startsWith(prefix)) {
      const searchText = question.slice(prefix.length).trim();
      if (searchText) {
        window.open(
          "https://www.google.com/search?q=" +
          encodeURIComponent(searchText),
          "_blank"
        );
        return "Searching Google now, Sir.";
      }
    }
  }

  return null;
}

// GEMINI BACKEND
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
      return "SERVER ERROR " + response.status +
        ": Invalid server response.";
    }

    if (!response.ok) {
      return "SERVER ERROR " + response.status +
        ": " + (
          data.details ||
          data.error ||
          "Unknown error"
        );
    }

    return data.reply ||
      data.response ||
      "Empty response from AI.";

  } catch (error) {
    return "CONNECTION ERROR: " + error.message;
  }
}

// SEND MESSAGE
async function submit(text) {
  const question = (
    typeof text === "string" ? text : $("prompt").value
  ).trim();

  if (!question || isBusy) return;

  awaitingCommand = false;
  isBusy = true;

  stopRecognition(false);

  $("prompt").value = "";
  addMessage(question, "user");

  statusEl.textContent = "Thinking...";
  $("send").disabled = true;

  try {
    const localAnswer = handleLocalCommand(question);
const answer = localAnswer || await askJarvis(question);

    addMessage(answer, "bot");
    say(answer);

  } catch (error) {
    const message = "ERROR: " + error.message;
    addMessage(message, "bot");
    say(message);

  } finally {
    $("send").disabled = false;
  }
}

// SEND BUTTON
$("send").addEventListener("click", () => {
  submit();
});

// ENTER KEY
$("prompt").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    event.preventDefault();
    submit();
  }
});

// SAVE BACKEND URL
$("save").addEventListener("click", () => {
  const url = $("api").value.trim();

  if (url && !url.startsWith("https://")) {
    statusEl.textContent = "Please enter a valid HTTPS URL.";
    return;
  }

  localStorage.setItem("jarvis_api", url);
  statusEl.textContent = "Backend URL saved successfully.";
});

// LOAD SAVED URL
const savedURL = localStorage.getItem("jarvis_api");

if (savedURL) {
  $("api").value = savedURL;
}

// START VOICE RECOGNITION
function startRecognition() {
  if (!keepListening || isBusy || isListening) return;

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    statusEl.textContent =
      "Speech recognition is not supported. Use Chrome.";

    keepListening = false;
    return;
  }

  recognition = new SpeechRecognition();

  recognition.lang = selectedLanguage();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    isListening = true;
    statusEl.textContent = awaitingCommand
      ? "Listening for your command..."
      : "Say Hey Jarvis to wake me up.";
  };

  recognition.onresult = event => {
    const heard = event.results[0][0].transcript.trim();

    if (!heard) return;

    // After wake word, accept the next spoken command
    if (awaitingCommand) {
      awaitingCommand = false;
      submit(heard);
      return;
    }

    const wake = detectWakeWord(heard);

    // Ignore speech without the wake word
    if (!wake.detected) {
      statusEl.textContent = "Say Hey Jarvis to wake me up.";
      return;
    }

    // Wake word followed by a command
    if (wake.command) {
      submit(wake.command);
      return;
    }

    // Wake word only: wait for the command
    awaitingCommand = true;
    say("Yes, I am listening. How can I help you?");
  };

  recognition.onerror = event => {
    isListening = false;

    if (
      event.error === "not-allowed" ||
      event.error === "service-not-allowed"
    ) {
      keepListening = false;
      statusEl.textContent = "Microphone permission denied.";
      return;
    }

    if (
      event.error !== "no-speech" &&
      event.error !== "aborted"
    ) {
      statusEl.textContent = "Voice error: " + event.error;
    }
  };

  recognition.onend = () => {
    isListening = false;

    if (keepListening && !isBusy) {
      scheduleListening(700);
    }
  };

  try {
    recognition.start();
  } catch (error) {
    isListening = false;
    statusEl.textContent = "Microphone error: " + error.message;
    scheduleListening(1500);
  }
}

// HANDS-FREE + WAKE WORD ON/OFF
$("mic").addEventListener("click", () => {
  if (keepListening) {
    keepListening = false;
    awaitingCommand = false;
    stopRecognition(true);
    statusEl.textContent = "Hands-Free mode stopped.";
    return;
  }

  keepListening = true;
  awaitingCommand = false;
  statusEl.textContent = "Starting microphone...";
  startRecognition();
});

// STOP EVERYTHING
$("stop").addEventListener("click", () => {
  keepListening = false;
  awaitingCommand = false;
  isBusy = false;

  stopRecognition(true);

  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
  }

  statusEl.textContent = "Voice assistant stopped.";
});

// SERVICE WORKER
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => {
        console.error("Service Worker:", error);
      });
  });
}

console.log("HASAN JARVIS AI initialized successfully.");
