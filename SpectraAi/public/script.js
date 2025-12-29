const chat = document.getElementById("chat");
const input = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const externalBtn = document.getElementById("externalBtn");
const fullscreenBtn = document.getElementById("fullscreenBtn");
const newChatBtn = document.getElementById("newChatBtn");
const conversationsBox = document.getElementById("conversations");
const chatTitle = document.getElementById("chatTitle");
const themeSelect = document.getElementById("themeSelect");
const app = document.getElementById("app");

let conversations = [];
let activeId = null;

/* ===== LOCALSTORAGE HELPERS ===== */

function saveState() {
  localStorage.setItem("spectra_conversations", JSON.stringify(conversations));
  localStorage.setItem("spectra_activeId", activeId || "");
}

function loadState() {
  const conv = localStorage.getItem("spectra_conversations");
  const active = localStorage.getItem("spectra_activeId");
  if (conv) conversations = JSON.parse(conv);
  if (active) activeId = active;
}

/* ===== MOTYWY ===== */

function applyTheme(theme) {
  app.classList.remove("theme-neon", "theme-light", "theme-terminal");
  if (theme === "neon") app.classList.add("theme-neon");
  if (theme === "light") app.classList.add("theme-light");
  if (theme === "terminal") app.classList.add("theme-terminal");
  localStorage.setItem("spectra_theme", theme);
}

const savedTheme = localStorage.getItem("spectra_theme") || "neon";
themeSelect.value = savedTheme;
applyTheme(savedTheme);

themeSelect.addEventListener("change", () => {
  applyTheme(themeSelect.value);
});

/* ===== HISTORIA ROZMÓW ===== */

function createNewConversation() {
  const id = Date.now().toString();
  const conv = {
    id,
    title: "Nowa rozmowa",
    messages: []
  };
  conversations.unshift(conv);
  activeId = id;
  saveState();
  renderConversations();
  renderActiveConversation();
}

function deleteConversation(id) {
  conversations = conversations.filter(c => c.id !== id);
  if (activeId === id) {
    activeId = conversations[0] ? conversations[0].id : null;
  }
  saveState();
  renderConversations();
  renderActiveConversation();
}

function setActiveConversation(id) {
  activeId = id;
  saveState();
  renderConversations();
  renderActiveConversation();
}

function renderConversations() {
  conversationsBox.innerHTML = "";
  conversations.forEach(conv => {
    const div = document.createElement("div");
    div.className = "conv-item" + (conv.id === activeId ? " active" : "");

    const titleSpan = document.createElement("span");
    titleSpan.className = "title";
    titleSpan.textContent = conv.title || "Bez tytułu";

    const delBtn = document.createElement("button");
    delBtn.className = "delete";
    delBtn.textContent = "×";
    delBtn.onclick = (e) => {
      e.stopPropagation();
      deleteConversation(conv.id);
    };

    div.appendChild(titleSpan);
    div.appendChild(delBtn);
    div.onclick = () => setActiveConversation(conv.id);
    conversationsBox.appendChild(div);
  });
}

function renderActiveConversation() {
  chat.innerHTML = "";
  const conv = conversations.find(c => c.id === activeId);
  if (!conv) {
    chatTitle.textContent = "Brak rozmowy";
    return;
  }
  chatTitle.textContent = conv.title || "Nowa rozmowa";
  conv.messages.forEach(msg => {
    addMessageToDOM(msg.text, msg.type);
  });
}

/* ===== WIADOMOŚCI / CZAT ===== */

function addMessageToDOM(text, type) {
  const div = document.createElement("div");
  div.className = "message " + type;
  div.innerHTML = marked.parse(text);
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  hljs.highlightAll();
}

function updateConversationTitleFromFirstUserMsg(conv) {
  const firstUser = conv.messages.find(m => m.type === "user");
  if (!firstUser) return;
  let title = firstUser.text.trim().split("\n")[0];
  if (title.length > 40) title = title.slice(0, 40) + "...";
  conv.title = title || "Nowa rozmowa";
}

async function sendMessage() {
  const text = input.value.trim();
  if (!text) return;

  if (!activeId) {
    createNewConversation();
  }

  const conv = conversations.find(c => c.id === activeId);
  if (!conv) return;

  const userMsg = { text, type: "user" };
  conv.messages.push(userMsg);
  if (conv.messages.length === 1) {
    updateConversationTitleFromFirstUserMsg(conv);
  }
  addMessageToDOM(text, "user");
  input.value = "";
  saveState();
  renderConversations();

  try {
    const res = await fetch("https://YOUR_BACKEND_URL.up.railway.app/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });

    const data = await res.json();
    const aiText = data.reply || "(brak odpowiedzi)";
    const aiMsg = { text: aiText, type: "ai" };
    conv.messages.push(aiMsg);
    addMessageToDOM(aiText, "ai");
    saveState();
  } catch (e) {
    const errMsg = { text: "Błąd połączenia z backendem.", type: "ai" };
    conv.messages.push(errMsg);
    addMessageToDOM(errMsg.text, "ai");
    saveState();
  }
}

/* ===== PEŁNY EKRAN ===== */

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}

fullscreenBtn.addEventListener("click", toggleFullscreen);

document.addEventListener("keydown", (e) => {
  if (e.shiftKey && e.key.toLowerCase() === "f") {
    toggleFullscreen();
  }
});

/* ===== PRZYCISKI ===== */

newChatBtn.addEventListener("click", createNewConversation);

externalBtn.addEventListener("click", () => {
  window.location.href = "https://lambent-axolotl-b57224.netlify.app/";
});

sendBtn.addEventListener("click", sendMessage);

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendMessage();
});

/* ===== START ===== */

loadState();
if (!conversations.length) {
  createNewConversation();
} else {
  if (!activeId && conversations[0]) activeId = conversations[0].id;
  renderConversations();
  renderActiveConversation();
}

/* ===== ROZPOZNAWANIE MOWY ===== */

let recognition;
if ("webkitSpeechRecognition" in window) {
  recognition = new webkitSpeechRecognition();
  recognition.lang = "pl-PL";
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onresult = function(event) {
    const text = event.results[0][0].transcript;
    input.value = text;
    sendMessage();
  };

  recognition.onerror = function() {
    console.log("Błąd rozpoznawania mowy");
  };
} else {
  console.log("Rozpoznawanie mowy nie jest wspierane");
}

document.getElementById("voiceBtn").onclick = () => {
  if (recognition) recognition.start();
};
