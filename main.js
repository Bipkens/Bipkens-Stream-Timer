const NTFY = "https://ntfy.sh";
const TOPIC_KEY = "obs-timer-kanal";
const $ = (id) => document.getElementById(id);
const isPanel = Boolean($("start"));

function randomTopic() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  for (let i = 0; i < 14; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return "timer-" + id;
}

// Panel: kanał jest zapamiętany w przeglądarce. Widżet: kanał bierze z adresu (?kanal=...)
function getTopic() {
  const fromUrl = new URLSearchParams(location.search).get("kanal");
  if (!isPanel) return fromUrl;
  let topic = fromUrl || localStorage.getItem(TOPIC_KEY);
  if (!topic) topic = randomTopic();
  localStorage.setItem(TOPIC_KEY, topic);
  return topic;
}

const topic = getTopic();

// endAt: moment zakończenia (gdy odlicza), left: pozostałe ms (gdy stoi)
let state = { endAt: null, left: 0 };

function remaining() {
  return state.endAt ? Math.max(0, state.endAt - Date.now()) : state.left;
}

function format(ms) {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function render() {
  if (!topic) {
    $("time").textContent = "--:--";
    return;
  }
  const ms = remaining();
  $("time").textContent = format(ms);

  if (isPanel) {
    const paused = !state.endAt && state.left > 0;
    $("pause").textContent = paused ? "Wznów" : "Pauza";
    $("pause").disabled = ms === 0;
  }
}

async function publish(next) {
  state = next;
  render();
  try {
    const res = await fetch(`${NTFY}/${topic}`, {
      method: "POST",
      body: JSON.stringify(next),
    });
    if (!res.ok) throw new Error(res.status);
    $("msg").textContent = "";
  } catch {
    $("msg").textContent = "Nie udało się wysłać do widżetu. Sprawdź internet i spróbuj ponownie.";
  }
}

// Nasłuch: ntfy odtwarza wiadomości z ostatnich 12 h, więc ostatnia z nich to aktualny stan
function connect() {
  if (!topic) return;
  const source = new EventSource(`${NTFY}/${topic}/sse?since=12h`);
  source.onmessage = (e) => {
    try {
      const data = JSON.parse(e.data);
      if (data.event !== "message") return;
      state = JSON.parse(data.message);
      render();
    } catch {
      /* pomijamy cudze lub uszkodzone wiadomości */
    }
  };
}

if (isPanel) {
  $("widgetUrl").value = new URL(`timer.html?kanal=${topic}`, location.href).href;

  $("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("widgetUrl").value);
      $("copy").textContent = "Skopiowano";
    } catch {
      $("widgetUrl").select();
      $("copy").textContent = "Zaznaczono";
    }
    setTimeout(() => ($("copy").textContent = "Kopiuj"), 1500);
  });

  $("start").addEventListener("click", () => {
    const value = Number($("value").value);
    if (!(value > 0)) {
      $("msg").textContent = "Wpisz liczbę większą od 0.";
      return;
    }
    const ms = value * Number($("unit").value) * 1000;
    publish({ endAt: Date.now() + ms, left: ms });
  });

  $("pause").addEventListener("click", () => {
    const ms = remaining();
    publish(state.endAt
      ? { endAt: null, left: ms }
      : { endAt: Date.now() + ms, left: ms });
  });

  $("reset").addEventListener("click", () => publish({ endAt: null, left: 0 }));
}

connect();
setInterval(render, 200);
render();
