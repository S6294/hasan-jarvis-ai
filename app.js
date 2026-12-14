const $ = id => document.getElementById(id);
const messages = $("messages");
const statusEl = $("status");
let recognition = null;
let speaking = false;

const langCodes = {
  "বাংলা":"bn-IN", "English":"en-IN", "اردو":"ur-PK", "العربية":"ar-SA"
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
    statusEl.textContent = "Text-to-speech is not available in this browser.";
    return;
  }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = langCodes[$("language").value] || "en-IN";
  utterance.rate = 0.95;
  utterance.onstart = () => statusEl.textContent = "Jarvis is speaking…";
  utterance.onend = () => statusEl.textContent = "Ready, Sir.";
  speechSynthesis.speak(utterance);
}
async function askJarvis(question) {
  const endpoint = $("api").value.trim();
  if (!endpoint) {
    return "I heard you: " + question + ". My microphone and voice are working. Add a secure AI backend URL to enable intelligent answers.";
  }
  try {
    const response = await fetch(endpoint, {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({message:question, language:$("language").value})
    });
    if (!response.ok) throw new Error("Server returned " + response.status);
    const data = await response.json();
    return data.reply || data.response || "The AI server responded, but no reply field was found.";
  } catch (err) {
    return "I couldn't reach the AI server. Check the HTTPS URL and server configuration.";
  }
}
async function submit(text) {
  const q = (text || $("prompt").value).trim();
  if (!q) return;
  $("prompt").value = "";
  addMessage(q, "user");
  statusEl.textContent = "Thinking…";
  $("send").disabled = true;
  const answer = await askJarvis(q);
  addMessage(answer, "bot");
  $("send").disabled = false;
  say(answer);
}
$("send").addEventListener("click", () => submit());
$("prompt").addEventListener("keydown", e => { if (e.key === "Enter") submit(); });
$("save").addEventListener("click", () => {
  localStorage.setItem("jarvis_api", $("api").value.trim());
  statusEl.textContent = "Backend URL saved on this device.";
});
$("api").value = localStorage.getItem("jarvis_api") || "";

$("mic").addEventListener("click", () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    statusEl.textContent = "Speech recognition is not supported here. Try Chrome on Android.";
    return;
  }
  if (recognition) recognition.abort();
  recognition = new SpeechRecognition();
  recognition.lang = langCodes[$("language").value] || "en-IN";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.onstart = () => statusEl.textContent = "Listening…";
  recognition.onresult = event => {
    const heard = event.results[0][0].transcript;
    statusEl.textContent = "I heard you.";
    submit(heard);
  };
  recognition.onerror = event => statusEl.textContent = "Voice input error: " + event.error;
  recognition.onend = () => { if (statusEl.textContent === "Listening…") statusEl.textContent = "Ready, Sir."; };
  recognition.start();
});
$("stop").addEventListener("click", () => {
  if (recognition) recognition.stop();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  statusEl.textContent = "Voice stopped.";
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}
