let moves = ["Rock", "Paper", "Scissors"];
let draftMoves = [];
let secretkey = "";
let computerMove = "";
let compIdx = 0;

const COOL_NAMES = [
  "Zeus",
  "Titan",
  "Hydra",
  "Vortex",
  "Nova",
  "Phoenix",
  "Osiris",
  "Shadow",
  "Storm",
  "Kraken",
  "Laser",
  "Valkyrie",
  "Apex",
  "Nebula",
  "Eclipse",
  "Dragon",
];

function getRandomNiceName(existingMoves) {
  const available = COOL_NAMES.filter((name) => !existingMoves.includes(name));
  if (available.length > 0) {
    return available[Math.floor(Math.random() * available.length)];
  }
  return "Titan-" + Math.floor(Math.random() * 900 + 100);
}

function generateSecretKey() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function calculateHMAC(keyHex, message) {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(keyHex),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    encoder.encode(message),
  );
  return Array.from(new Uint8Array(signature), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

function getWinner(userIdx, compIdx, total) {
  if (userIdx === compIdx) return "draw";
  const diff = (compIdx - userIdx + total) % total;
  const half = (total - 1) / 2;
  return diff <= half ? "Computer" : "User";
}

function renderMoves() {
  const container = document.getElementById("movesContainer");
  container.innerHTML = "";
  document.getElementById("movesCountBadge").textContent = moves.length;

  moves.forEach((move, index) => {
    const button = document.createElement("button");
    button.textContent = move;
    button.className =
      "bg-indigo-600 hover:bg-indigo-500 active:scale-95 px-6 py-3 rounded-xl font-bold text-lg shadow-lg transition cursor-pointer";

    button.addEventListener("click", () => {
      const winner = getWinner(index, compIdx, moves.length);
      const banner = document.getElementById("winnerBanner");

      document.getElementById("resultBox").classList.remove("hidden");
      if (winner === "draw") {
        banner.textContent = "Draw!";
        banner.className = "text-3xl font-black mb-2 text-amber-400";
      } else if (winner === "User") {
        banner.textContent = "You Win!";
        banner.className = "text-3xl font-black mb-2 text-emerald-400";
      } else {
        banner.textContent = "Computer Wins!";
        banner.className = "text-3xl font-black mb-2 text-rose-400";
      }

      document.getElementById("movesSummary").textContent =
        `You chose: ${move}  |  Computer chose: ${computerMove}`;
      document.getElementById("secretKeyDisplay").textContent = secretkey;
    });

    container.appendChild(button);
  });
}

async function startNewRound() {
  secretkey = generateSecretKey();
  compIdx = Math.floor(Math.random() * moves.length);
  computerMove = moves[compIdx];
  const hmac = await calculateHMAC(secretkey, computerMove);

  document.getElementById("hmacDisplay").textContent = hmac;
  document.getElementById("resultBox").classList.add("hidden");
  document.getElementById("verifyMessage").textContent = "";
  renderMoves();
}

document
  .getElementById("nextRoundBtn")
  .addEventListener("click", startNewRound);

document.getElementById("verifyBtn").addEventListener("click", async () => {
  const calculatedHmac = await calculateHMAC(secretkey, computerMove);
  const currentHmac = document.getElementById("hmacDisplay").textContent;
  const isValid = calculatedHmac === currentHmac;

  document.getElementById("verifyMessage").textContent = isValid
    ? " Verified! HMAC matches the secret key and computer move."
    : " Verification failed!";
});

let draggedIdx = null;

function renderDraftMoves() {
  const list = document.getElementById("sortableMovesList");
  list.innerHTML = "";

  draftMoves.forEach((move, idx) => {
    const li = document.createElement("li");
    li.draggable = true;
    li.className =
      "flex items-center gap-2 bg-slate-900 p-2.5 rounded-xl border border-slate-700 cursor-grab active:cursor-grabbing";

    li.innerHTML = `
      <span class="text-slate-400 select-none px-1">☰</span>
      <input type="text" value="${move}" class="move-input flex-1 bg-slate-800 border border-slate-600 rounded-lg px-3 py-1 text-sm text-white focus:outline-none focus:border-indigo-400">
      <button type="button" class="delete-btn text-rose-400 hover:text-rose-300 px-2 font-bold cursor-pointer">✕</button>
    `;

    li.addEventListener("dragstart", () => {
      draggedIdx = idx;
      li.classList.add("opacity-50");
    });

    li.addEventListener("dragend", () => {
      li.classList.remove("opacity-50");
    });

    li.addEventListener("dragover", (e) => {
      e.preventDefault();
    });

    li.addEventListener("drop", () => {
      if (draggedIdx === null || draggedIdx === idx) return;
      const [movedItem] = draftMoves.splice(draggedIdx, 1);
      draftMoves.splice(idx, 0, movedItem);
      draggedIdx = null;
      renderDraftMoves();
    });

    li.querySelector(".move-input").addEventListener("input", (e) => {
      draftMoves[idx] = e.target.value;
    });

    li.querySelector(".delete-btn").addEventListener("click", () => {
      draftMoves.splice(idx, 1);
      renderDraftMoves();
    });

    list.appendChild(li);
  });
}

document.getElementById("openSettingsBtn").addEventListener("click", () => {
  draftMoves = [...moves];
  document.getElementById("settingsError").classList.add("hidden");
  renderDraftMoves();
  document.getElementById("settingsModal").classList.remove("hidden");
});

document.getElementById("closeSettingsBtn").addEventListener("click", () => {
  document.getElementById("settingsModal").classList.add("hidden");
});

document.getElementById("addMoveBtn").addEventListener("click", () => {
  draftMoves.push(getRandomNiceName(draftMoves));
  renderDraftMoves();
});

document.getElementById("saveSettingsBtn").addEventListener("click", () => {
  const errBox = document.getElementById("settingsError");
  const cleaned = draftMoves.map((m) => m.trim());

  if (cleaned.some((m) => m === "")) {
    errBox.textContent = "⚠️ Move names cannot be empty!";
    errBox.classList.remove("hidden");
    return;
  }
  if (new Set(cleaned.map((m) => m.toLowerCase())).size !== cleaned.length) {
    errBox.textContent = "⚠️ All move names must be unique!";
    errBox.classList.remove("hidden");
    return;
  }
  if (cleaned.length < 3 || cleaned.length % 2 === 0) {
    errBox.textContent = `⚠️ Number of moves must be an ODD number ≥ 3 (currently: ${cleaned.length}). Add or remove 1 move.`;
    errBox.classList.remove("hidden");
    return;
  }

  moves = cleaned;
  document.getElementById("settingsModal").classList.add("hidden");
  startNewRound();
});

function answerQuestion(question) {
  const q = question.toLowerCase();
  const total = moves.length;
  const half = (total - 1) / 2;

  if (q.includes("strategy") || q.includes("best") || q.includes("win rate")) {
    return `Since the game has ${total} symmetric non-transitive moves, every move beats ${half} moves and loses to ${half} moves. The optimal Nash equilibrium strategy is to pick moves uniformly at random!`;
  }

  const mentioned = moves.filter((m) => q.includes(m.toLowerCase()));

  if (
    mentioned.length >= 2 &&
    (q.includes("beat") || q.includes("win") || q.includes("defeat"))
  ) {
    const idx1 = moves.indexOf(mentioned[0]);
    const idx2 = moves.indexOf(mentioned[1]);
    const res = getWinner(idx2, idx1, total);
    if (res === "Computer") {
      return `Yes! ${mentioned[0]} beats ${mentioned[1]}.`;
    } else {
      return `No, ${mentioned[0]} does not beat ${mentioned[1]}. Actually, ${mentioned[1]} beats ${mentioned[0]}!`;
    }
  }

  if (mentioned.length === 1) {
    const target = mentioned[0];
    const targetIdx = moves.indexOf(target);
    const winnersAgainstTarget = [];

    for (let i = 1; i <= half; i++) {
      winnersAgainstTarget.push(moves[(targetIdx + i) % total]);
    }
    return `Against ${target}, you should play: ${winnersAgainstTarget.join(", ")}.`;
  }

  return `Current moves are: ${moves.join(", ")}. Try asking: "What wins against ${moves[0]}?" or "Does ${moves[1]} beat ${moves[0]}?".`;
}

document.getElementById("chatForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text) return;

  const history = document.getElementById("chatHistory");
  history.innerHTML += `<div class="text-indigo-300"><b>You:</b> ${text}</div>`;
  history.innerHTML += `<div class="text-emerald-300"><b>AI Bot:</b> ${answerQuestion(text)}</div>`;
  history.scrollTop = history.scrollHeight;
  input.value = "";
});

startNewRound();
