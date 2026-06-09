const pad2 = (n) => String(n).padStart(2, "0");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const BET_HINTS = {
  number: "Pick a 2-digit number (00–99) for FR or SR.",
  house: "House (H) = first digit of the result. Pick 0–9.",
  ending: "Ending (E) = last digit of the result. Pick 0–9.",
};

const BET_TYPE_LABELS = {
  number: "Number",
  house: "House",
  ending: "Ending",
};

/** FR / SR only (no date in UI) */
const LAST_15_ROWS = [
  ["21", "28"],
  ["S2", "61"],
  ["44", "07"],
  ["68", "72"],
  ["15", "90"],
  ["33", "88"],
  ["02", "55"],
  ["77", "19"],
  ["41", "63"],
  ["08", "94"],
  ["56", "12"],
  ["23", "47"],
  ["91", "05"],
  ["38", "66"],
  ["70", "22"],
];

let betType = "number";
const selectedNumbers = new Set();

/** Demo row always shown in Current Bet */
const SAMPLE_BET = { game: "FR", betType: "house", pick: "4", amount: 50 };

function updateClocks() {
  const now = new Date();
  const headerDate = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()}`;
  const istLong = `${MONTHS[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  const istTime = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;

  const elHeader = document.getElementById("headerDate");
  const elLong = document.getElementById("istDateLong");
  const elIst = document.getElementById("istTime");
  if (elHeader) elHeader.textContent = headerDate;
  if (elLong) elLong.textContent = istLong;
  if (elIst) elIst.textContent = istTime;
}

function getActiveGameLabel() {
  const active = document.querySelector(".gameChip.isOn[data-game]");
  if (!active) return "FR";
  const game = active.getAttribute("data-game") || "fr";
  return game.toUpperCase();
}

function getBetAmount() {
  const amountInput = document.getElementById("amount");
  return Number.parseFloat(String(amountInput?.value || "").replace(/,/g, "")) || 0;
}

function formatPick(value) {
  if (betType === "number") return pad2(Number(value));
  return String(value);
}

function clearBoardSelection() {
  selectedNumbers.clear();
  document.querySelectorAll(".numCell.isSelected").forEach((el) => el.classList.remove("isSelected"));
}

function updateBetTypeUi() {
  const hint = document.getElementById("betTypeHint");
  const header = document.getElementById("numbersHeader");
  const root = document.getElementById("numbers");

  if (hint) hint.textContent = BET_HINTS[betType] || BET_HINTS.number;
  if (header) header.hidden = betType !== "number";
  if (root) {
    root.classList.toggle("isDigitBoard", betType === "house" || betType === "ending");
  }
}

function renderBoard() {
  const root = document.getElementById("numbers");
  if (!root) return;

  clearBoardSelection();
  const frag = document.createDocumentFragment();
  const max = betType === "number" ? 99 : 9;
  const start = betType === "number" ? 0 : 0;

  for (let i = start; i <= max; i++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "numCell";
    btn.dataset.value = String(i);
    btn.textContent = betType === "number" ? pad2(i) : String(i);
    frag.appendChild(btn);
  }

  root.replaceChildren(frag);
  updateBetTypeUi();
  recalcBetTotals();
}

function getCurrentBetRows() {
  const game = getActiveGameLabel();
  const amount = getBetAmount();
  const sorted = [...selectedNumbers].sort((a, b) => Number(a) - Number(b));

  const rows = [
    {
      game: SAMPLE_BET.game,
      betType: BET_TYPE_LABELS[SAMPLE_BET.betType],
      pick: SAMPLE_BET.pick,
      amount: SAMPLE_BET.amount,
      isSample: true,
    },
  ];

  for (const num of sorted) {
    rows.push({
      game,
      betType: BET_TYPE_LABELS[betType],
      pick: formatPick(num),
      amount: amount || 0,
      isSample: false,
    });
  }
  return rows;
}

function buildBetShareMessage() {
  const now = new Date();
  const date = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()}`;
  const rows = getCurrentBetRows();
  const lines = rows.map((r) => `${r.game} | ${r.betType} | ${r.pick} | ₹${r.amount}`);
  const total = rows.reduce((sum, r) => sum + Number(r.amount), 0);

  return [
    "🎯 *Shillong Teer — Current Bet*",
    `📅 Date: ${date}`,
    "",
    "*Game | Type | Pick | Amount*",
    ...lines,
    "",
    `💰 *Total: ₹${total}*`,
  ].join("\n");
}

function updateShareBetLink() {
  const link = document.getElementById("shareBetWhatsapp");
  if (!link) return;
  link.href = `https://wa.me/?text=${encodeURIComponent(buildBetShareMessage())}`;
}

function fillCurrentBetTable() {
  const tbody = document.getElementById("currentBetModalBody");
  const emptyEl = document.getElementById("currentBetEmpty");
  const tableWrap = tbody?.closest(".tableWrap");
  if (!tbody) return;

  const rows = getCurrentBetRows();

  tbody.replaceChildren();
  if (emptyEl) emptyEl.hidden = true;
  if (tableWrap) tableWrap.hidden = false;

  for (const row of rows) {
    const tr = document.createElement("tr");
    if (row.isSample) tr.classList.add("isSample");
    tr.innerHTML = `<td>${row.game}</td><td>${row.betType}</td><td>${row.pick}</td><td>${row.amount}</td>`;
    tbody.appendChild(tr);
  }

  updateShareBetLink();
}

function recalcBetTotals() {
  const amountInput = document.getElementById("amount");
  const totalEl = document.getElementById("totalAmount");
  const amt = getBetAmount();
  const total = amt * selectedNumbers.size;
  if (totalEl) totalEl.value = String(total);
  fillCurrentBetTable();
}

function setupSelection() {
  const root = document.getElementById("numbers");
  const amountInput = document.getElementById("amount");
  const clearBtn = document.getElementById("clearBtn");

  amountInput?.addEventListener("input", recalcBetTotals);

  root?.addEventListener("click", (e) => {
    const target = e.target instanceof Element ? e.target.closest(".numCell") : null;
    if (!target) return;
    const v = target.getAttribute("data-value");
    if (!v) return;

    if (selectedNumbers.has(v)) {
      selectedNumbers.delete(v);
      target.classList.remove("isSelected");
    } else {
      selectedNumbers.add(v);
      target.classList.add("isSelected");
    }
    recalcBetTotals();
  });

  clearBtn?.addEventListener("click", () => {
    clearBoardSelection();
    if (amountInput) amountInput.value = "";
    recalcBetTotals();
  });
}

function setupBetType() {
  const buttons = document.querySelectorAll("[data-bet-type]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-bet-type");
      if (!next || next === betType) return;

      buttons.forEach((b) => b.classList.remove("isOn"));
      btn.classList.add("isOn");
      betType = next;
      renderBoard();
    });
  });
}

function setupGameType() {
  const buttons = document.querySelectorAll(".gameChip[data-game]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("isOn"));
      btn.classList.add("isOn");
      fillCurrentBetTable();
    });
  });
}

function startCountdown() {
  const el = document.getElementById("countdown");
  if (!el) return;

  const durationSec = 31;
  const start = Date.now();

  const tick = () => {
    const elapsed = Math.floor((Date.now() - start) / 1000);
    const remaining = Math.max(0, durationSec - (elapsed % (durationSec + 1)));
    const mm = Math.floor(remaining / 60);
    const ss = remaining % 60;
    el.textContent = `${pad2(mm)}:${pad2(ss)}`;
  };

  tick();
  window.setInterval(tick, 1000);
}

function fillLast15Table() {
  const tbody = document.getElementById("last15ModalBody");
  if (!tbody) return;

  tbody.replaceChildren();
  for (const [fr, sr] of LAST_15_ROWS) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${fr}</td><td>${sr}</td>`;
    tbody.appendChild(tr);
  }
}

function setupModal({ modalId, openBtnId, closeBtnId, onOpen }) {
  const modal = document.getElementById(modalId);
  const openBtn = document.getElementById(openBtnId);
  const closeBtn = document.getElementById(closeBtnId);
  if (!modal || !openBtn) return;

  const setOpen = (open) => {
    if (open) {
      onOpen?.();
      modal.removeAttribute("hidden");
      openBtn.setAttribute("aria-expanded", "true");
      closeBtn?.focus();
    } else {
      modal.setAttribute("hidden", "");
      openBtn.setAttribute("aria-expanded", "false");
      openBtn.focus();
    }
  };

  openBtn.addEventListener("click", () => setOpen(true));
  closeBtn?.addEventListener("click", () => setOpen(false));

  modal.addEventListener("click", (e) => {
    const t = e.target;
    if (t instanceof Element && t.closest("[data-close-modal]")) {
      setOpen(false);
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hasAttribute("hidden")) {
      setOpen(false);
    }
  });
}

function setupLast15Modal() {
  setupModal({
    modalId: "last15Modal",
    openBtnId: "last15OpenBtn",
    closeBtnId: "last15CloseBtn",
  });
}

function setupCurrentBetModal() {
  setupModal({
    modalId: "currentBetModal",
    openBtnId: "currentBetOpenBtn",
    closeBtnId: "currentBetCloseBtn",
    onOpen: fillCurrentBetTable,
  });

  document.getElementById("shareBetWhatsapp")?.addEventListener("click", () => {
    updateShareBetLink();
  });
}

updateClocks();
renderBoard();
setupSelection();
setupBetType();
setupGameType();
startCountdown();
fillLast15Table();
setupLast15Modal();
setupCurrentBetModal();
window.setInterval(updateClocks, 1000);
