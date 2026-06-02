const sessionId = 'session_' + Math.random().toString(36).substr(2, 9);
let currentMode = 'sales';
let userName = '';
let userEmail = '';

const chatWindow = document.getElementById('chatWindow');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const charCount = document.getElementById('charCount');
const modeBtns = document.querySelectorAll('.mode-btn');
const leadForm = document.getElementById('leadForm');
const inputArea = document.getElementById('inputArea');

// ===== LEAD FORM SUBMIT =====
document.getElementById('leadSubmit').addEventListener('click', () => {
  const name = document.getElementById('leadName').value.trim();
  const email = document.getElementById('leadEmail').value.trim();
  if (!name || !email) {
    alert('Please enter your name and email to start!');
    return;
  }
  userName = name;
  userEmail = email;

  // Save to localStorage
  localStorage.setItem('flowzint_name', name);
  localStorage.setItem('flowzint_email', email);
  localStorage.setItem('flowzint_mode', currentMode);

  leadForm.style.display = 'none';
  chatWindow.style.display = 'flex';
  inputArea.style.display = 'flex';

  addMessage(`👋 Welcome <strong>${name}</strong>! I'm your FlowZint AI Agent. How can I help you today?`, 'bot');
});

// Check if user already submitted form
window.addEventListener('load', () => {
  const saved = localStorage.getItem('flowzint_name');
  if (saved) {
    userName = saved;
    userEmail = localStorage.getItem('flowzint_email') || '';
    leadForm.style.display = 'none';
    chatWindow.style.display = 'flex';
    inputArea.style.display = 'flex';
    addMessage(`👋 Welcome back <strong>${userName}</strong>! How can I help you today?`, 'bot');
  }
});

// ===== MODE SWITCHING =====
modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    modeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentMode = btn.dataset.mode;

    // Show lead form only for sales mode if no user yet
    if (currentMode === 'sales' && !userName) {
      leadForm.style.display = 'flex';
      chatWindow.style.display = 'none';
      inputArea.style.display = 'none';
    } else {
      fetch('/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId })
      });
      chatWindow.innerHTML = '';
      addMessage(`🔄 Switched to <strong>${btn.textContent}</strong> mode. How can I help you?`, 'bot');
    }
  });
});

// ===== CHARACTER COUNTER =====
userInput.addEventListener('input', () => {
  charCount.textContent = `${userInput.value.length}/500`;
  charCount.style.color = userInput.value.length > 450 ? '#ff6b6b' : '';
});

// ===== SEND ON ENTER =====
userInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') sendMessage();
});

sendBtn.addEventListener('click', sendMessage);

// ===== THEME TOGGLE =====
document.getElementById('themeToggle').addEventListener('click', () => {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  document.getElementById('themeToggle').textContent = isDark ? '☀️' : '🌙';
});

// ===== VOICE INPUT =====
const voiceBtn = document.getElementById('voiceBtn');
let recognition = null;

if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.continuous = false;

  recognition.onresult = (e) => {
    userInput.value = e.results[0][0].transcript;
    charCount.textContent = `${userInput.value.length}/500`;
    voiceBtn.classList.remove('listening');
    voiceBtn.textContent = '🎤';
    sendMessage();
  };

  recognition.onerror = () => {
    voiceBtn.classList.remove('listening');
    voiceBtn.textContent = '🎤';
  };

  recognition.onend = () => {
    voiceBtn.classList.remove('listening');
    voiceBtn.textContent = '🎤';
  };

  voiceBtn.addEventListener('click', () => {
    if (voiceBtn.classList.contains('listening')) {
      recognition.stop();
    } else {
      recognition.start();
      voiceBtn.classList.add('listening');
      voiceBtn.textContent = '🔴';
    }
  });
} else {
  voiceBtn.title = 'Voice not supported in this browser';
  voiceBtn.style.opacity = '0.4';
}

// ===== CLEAR CHAT =====
document.getElementById('clearBtn').addEventListener('click', () => {
  if (!confirm('Clear all messages?')) return;
  fetch('/clear', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId })
  });
  chatWindow.innerHTML = '';
  addMessage('🗑️ Chat cleared. Start a new conversation!', 'bot');
});

// ===== EXPORT CHAT =====
document.getElementById('exportBtn').addEventListener('click', () => {
  const messages = chatWindow.querySelectorAll('.message');
  let text = `FlowZint AI Agent - Chat Export\nUser: ${userName} (${userEmail})\nMode: ${currentMode}\nDate: ${new Date().toLocaleString()}\n\n`;
  messages.forEach(msg => {
    const sender = msg.classList.contains('user') ? userName || 'You' : 'FlowZint AI';
    const lines = msg.innerText.split('\n');
    const content = lines[0].trim();
    text += `[${sender}]: ${content}\n\n`;
  });
  const blob = new Blob([text], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `flowzint-chat-${Date.now()}.txt`;
  a.click();
});

// ===== GET TIME =====
function getTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ===== ADD MESSAGE =====
function addMessage(text, sender) {
  const div = document.createElement('div');
  div.classList.add('message', sender);
  div.innerHTML = text;

  const ts = document.createElement('span');
  ts.classList.add('timestamp');
  ts.textContent = getTime();
  div.appendChild(ts);

  if (sender === 'bot') {
    const copyBtn = document.createElement('button');
    copyBtn.classList.add('copy-btn');
    copyBtn.textContent = '📋';
    copyBtn.title = 'Copy';
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(div.innerText.split('\n')[0].trim());
      copyBtn.textContent = '✅';
      setTimeout(() => copyBtn.textContent = '📋', 2000);
    });
    div.appendChild(copyBtn);
  }

  chatWindow.appendChild(div);
  chatWindow.scrollTop = chatWindow.scrollHeight;

  // Save to localStorage
  saveHistory();
}

// ===== SAVE/LOAD HISTORY =====
function saveHistory() {
  const messages = [];
  chatWindow.querySelectorAll('.message').forEach(msg => {
    messages.push({
      text: msg.innerHTML,
      sender: msg.classList.contains('user') ? 'user' : 'bot'
    });
  });
  localStorage.setItem('flowzint_history', JSON.stringify(messages));
}

// ===== TYPING INDICATOR =====
function showTyping() {
  const div = document.createElement('div');
  div.classList.add('typing-dots');
  div.id = 'typingIndicator';
  div.innerHTML = '<span></span><span></span><span></span>';
  chatWindow.appendChild(div);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById('typingIndicator');
  if (el) el.remove();
}

// ===== SEND MESSAGE =====
async function sendMessage() {
  const message = userInput.value.trim();
  if (!message) return;

  addMessage(message, 'user');
  userInput.value = '';
  charCount.textContent = '0/500';
  sendBtn.disabled = true;
  showTyping();

  try {
    const response = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, mode: currentMode, sessionId, userName })
    });

    const data = await response.json();
    removeTyping();

    if (data.reply) {
      addMessage(data.reply, 'bot');
    } else {
      addMessage('❌ Error: ' + (data.error || 'Unknown error'), 'bot');
    }
  } catch (err) {
    removeTyping();
    addMessage('❌ Cannot connect to server. Is it running?', 'bot');
  }

  sendBtn.disabled = false;
  userInput.focus();
}