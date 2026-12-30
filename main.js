const KEY = "obs-timer";
const $ = (id) => document.getElementById(id);

// endAt: moment zakończenia (gdy odlicza), left: pozostałe ms (gdy stoi)
function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { endAt: null, left: 0 };
  } catch {
    return { endAt: null, left: 0 };
  }
}

function save(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
  render();
}

function remaining(state) {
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
  const state = load();
  const ms = remaining(state);
  $("time").textContent = format(ms);

  if ($("pause")) {
    const paused = !state.endAt && state.left > 0;
    $("pause").textContent = paused ? "Wznów" : "Pauza";
    $("pause").disabled = ms === 0;
  }
}

if ($("start")) {
  $("start").addEventListener("click", () => {
    const value = Number($("value").value);
    if (!(value > 0)) {
      $("msg").textContent = "Wpisz liczbę większą od 0.";
      return;
    }
    $("msg").textContent = "";
    const ms = value * Number($("unit").value) * 1000;
    save({ endAt: Date.now() + ms, left: ms });
  });

  $("pause").addEventListener("click", () => {
    const state = load();
    const ms = remaining(state);
    save(state.endAt
      ? { endAt: null, left: ms }
      : { endAt: Date.now() + ms, left: ms });
  });

  $("reset").addEventListener("click", () => save({ endAt: null, left: 0 }));
}

window.addEventListener("storage", render);
setInterval(render, 200);
render();
