const TOTAL_STICKERS = 37;
const HITS_TO_BREAK = 7;

// Figurinhas
const stickersWall = document.getElementById("stickers-wall");
const screenIntro = document.getElementById("screen-intro");

let stickerDeck = [];
let recentStickers = [];
let recentLanes = [];

function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function refillStickerDeck() {
  const fresh = Array.from({ length: TOTAL_STICKERS }, (_, i) => i + 1);
  stickerDeck = shuffleArray(fresh);
}

function getNextStickerNumber() {
  if (stickerDeck.length === 0) {
    refillStickerDeck();
  }

  let indexInDeck = stickerDeck.findIndex((num) => !recentStickers.includes(num));

  if (indexInDeck === -1) {
    refillStickerDeck();
    indexInDeck = stickerDeck.findIndex((num) => !recentStickers.includes(num));
    if (indexInDeck === -1) indexInDeck = 0;
  }

  const [chosen] = stickerDeck.splice(indexInDeck, 1);

  recentStickers.push(chosen);
  const maxRecent = Math.min(10, Math.floor(TOTAL_STICKERS / 3));
  while (recentStickers.length > maxRecent) {
    recentStickers.shift();
  }

  return chosen;
}

function pickLane(laneCount) {
  const candidates = [];
  for (let i = 0; i < laneCount; i++) {
    if (!recentLanes.includes(i)) candidates.push(i);
  }
  const pool = candidates.length > 0 ? candidates : [0];
  const lane = pool[Math.floor(Math.random() * pool.length)];

  recentLanes.push(lane);
  const maxRemembered = Math.min(laneCount - 1, 3);
  while (recentLanes.length > maxRemembered) {
    recentLanes.shift();
  }
  return lane;
}

function spawnSticker(initialProgressSeconds = 0) {
  const laneCount = window.innerWidth >= 768 ? 6 : 4;
  const lane = pickLane(laneCount);
  const stickerNum = getNextStickerNumber();

  const tile = document.createElement("div");
  tile.className = "floating-sticker";

  const laneCenterPercent = ((lane + 0.5) * 100) / laneCount;
  tile.style.left = `${laneCenterPercent}%`;

  const duration = 15;
  tile.style.setProperty("--rise-duration", `${duration}s`);

  if (initialProgressSeconds > 0) {
    tile.style.animationDelay = `-${initialProgressSeconds}s`;
  }

  const img = document.createElement("img");
  img.alt = "";
  img.loading = "eager";
  img.src = `stickers/sticker_${stickerNum}.webp`;

  img.onerror = () => {
    tile.innerHTML = `<span class="sticker-fallback">🐱</span>`;
  };

  tile.appendChild(img);
  stickersWall.appendChild(tile);

  tile.addEventListener("animationend", () => {
    tile.remove();
  });
}

function startStickersSpawning() {
  [1.5, 3.8, 6.1, 8.4, 10.7, 13.0].forEach((offset) => spawnSticker(offset));

  setInterval(() => {
    if (!document.hidden && screenIntro.classList.contains("active")) {
      spawnSticker(0);
    }
  }, 1400);
}

startStickersSpawning();

// Telas e Piñata
const screenPinata = document.getElementById("screen-pinata");
const screenUnlocked = document.getElementById("screen-unlocked");
const screenRewards = document.getElementById("screen-rewards");
const screenMerge = document.getElementById("screen-merge");

const pinataBtn = document.getElementById("pinata-btn");
const pinataBar = document.getElementById("pinata-bar");
const pinataHint = document.getElementById("pinata-hint");

let hits = 0;
let broken = false;

function resetPinata() {
  hits = 0;
  broken = false;
  pinataBar.style.width = "0%";
  pinataHint.textContent = "Toque nela várias vezes para liberar suas recompensas";
  pinataBtn.getAnimations().forEach((anim) => anim.cancel());
  pinataBtn.style.opacity = "1";
  pinataBtn.style.transform = "";
}

function showScreen(target) {
  [screenIntro, screenPinata, screenUnlocked, screenRewards, screenMerge].forEach((s) =>
    s.classList.remove("active")
  );
  target.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("btn-start").addEventListener("click", () => {
  resetPinata();
  showScreen(screenPinata);
});

document.getElementById("btn-back-intro").addEventListener("click", () => {
  showScreen(screenIntro);
});

document.getElementById("btn-check-rewards").addEventListener("click", () => {
  showScreen(screenRewards);
});

document.getElementById("btn-back-unlocked").addEventListener("click", () => {
  showScreen(screenUnlocked);
});

document.getElementById("btn-open-merge").addEventListener("click", () => {
  showScreen(screenMerge);
});

document.getElementById("btn-back-rewards").addEventListener("click", () => {
  closeShopModal();
  closeNpcModal();
  showScreen(screenRewards);
});

const tapWords = ["Pow!", "Bate!", "Mais!", "Quase!", "Isso!", "Vai!"];

pinataBtn.addEventListener("pointerdown", (e) => {
  if (broken) return;

  hits++;
  const progress = Math.min((hits / HITS_TO_BREAK) * 100, 100);
  pinataBar.style.width = `${progress}%`;

  const direction = hits % 2 === 0 ? 1 : -1;
  const angle = direction * (14 + hits * 2);

  pinataBtn.animate(
    [
      { transform: "rotate(0deg) scale(0.92)" },
      { transform: `rotate(${angle}deg) scale(1.06)` },
      { transform: `rotate(${-angle * 0.5}deg) scale(0.98)` },
      { transform: "rotate(0deg) scale(1)" }
    ],
    { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
  );

  spawnTapText(e.clientX, e.clientY, tapWords[hits % tapWords.length]);

  if (hits === Math.ceil(HITS_TO_BREAK / 2)) {
    pinataHint.textContent = "Está quase abrindo, continua!";
  }

  if (hits >= HITS_TO_BREAK) {
    broken = true;
    explodePinata();
  }
});

function spawnTapText(x, y, text) {
  const badge = document.createElement("span");
  badge.className = "floating-tap";
  badge.textContent = text;
  badge.style.left = `${x || window.innerWidth / 2}px`;
  badge.style.top = `${y || window.innerHeight / 2}px`;
  document.body.appendChild(badge);
  setTimeout(() => badge.remove(), 700);
}

function explodePinata() {
  confetti({
    particleCount: 110,
    spread: 80,
    origin: { y: 0.45 },
    colors: ["#f472b6", "#db2777", "#fde047", "#67e8f9", "#c084fc"]
  });

  pinataBtn.animate(
    [
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(1.35)", opacity: 0 }
    ],
    { duration: 350, easing: "ease-out", fill: "forwards" }
  );

  setTimeout(() => {
    confetti({
      particleCount: 65,
      angle: 60,
      spread: 60,
      origin: { x: 0, y: 0.6 }
    });
    confetti({
      particleCount: 65,
      angle: 120,
      spread: 60,
      origin: { x: 1, y: 0.6 }
    });

    showScreen(screenUnlocked);
  }, 550);
}

// Digital
const fingerprintBtn = document.getElementById("fingerprint-btn");
const ringProgress = document.getElementById("ring-progress");
const scannerBox = document.getElementById("scanner-box");
const validatedStamp = document.getElementById("validated-stamp");
const messageCard = document.getElementById("message-card");
const gameRewardCard = document.getElementById("game-reward-card");
const rewardsSubtitle = document.getElementById("rewards-subtitle");

const CIRCUMFERENCE = 276.46;
const HOLD_DURATION = 1400;

let isHolding = false;
let isValidated = false;
let holdStart = 0;
let rafId = null;

function updateRing(timestamp) {
  if (!isHolding || isValidated) return;

  const elapsed = timestamp - holdStart;
  const ratio = Math.min(elapsed / HOLD_DURATION, 1);
  ringProgress.style.strokeDashoffset = CIRCUMFERENCE * (1 - ratio);

  if (ratio >= 1) {
    completeValidation();
  } else {
    rafId = requestAnimationFrame(updateRing);
  }
}

function startHold(e) {
  if (isValidated) return;
  e.preventDefault();
  isHolding = true;
  holdStart = performance.now();
  fingerprintBtn.classList.add("pressing");
  rafId = requestAnimationFrame(updateRing);
}

function cancelHold() {
  if (!isHolding || isValidated) return;
  isHolding = false;
  fingerprintBtn.classList.remove("pressing");
  cancelAnimationFrame(rafId);
  ringProgress.style.strokeDashoffset = CIRCUMFERENCE;
}

function completeValidation() {
  isValidated = true;
  isHolding = false;
  fingerprintBtn.classList.remove("pressing");

  if (navigator.vibrate) {
    navigator.vibrate(60);
  }

  scannerBox.classList.add("hidden");
  validatedStamp.classList.remove("hidden");
  rewardsSubtitle.textContent = "Recompensas #02 e #03 desbloqueadas!";

  confetti({
    particleCount: 65,
    spread: 65,
    origin: { y: 0.55 }
  });

  setTimeout(() => {
    messageCard.classList.remove("hidden");
    messageCard.classList.add("reveal-card");
    gameRewardCard.classList.remove("hidden");
    gameRewardCard.classList.add("reveal-card");
    messageCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 650);
}

fingerprintBtn.addEventListener("pointerdown", startHold);
fingerprintBtn.addEventListener("pointerup", cancelHold);
fingerprintBtn.addEventListener("pointerleave", cancelHold);
fingerprintBtn.addEventListener("pointercancel", cancelHold);

// Merge
const MERGE_ITEMS = [
  { level: 1, emoji: "🧶", name: "Novelo" },
  { level: 2, emoji: "🎀", name: "Laço" },
  { level: 3, emoji: "🐱", name: "Gatinho" },
  { level: 4, emoji: "🧁", name: "Cupcake" },
  { level: 5, emoji: "🍬", name: "Doce" },
  { level: 6, emoji: "💐", name: "Buquê" },
  { level: 7, emoji: "🎁", name: "Presente" },
  { level: 8, emoji: "🎂", name: "Bolo" },
  { level: 9, emoji: "👑", name: "Coroa" },
  { level: 10, emoji: "💎", name: "Joia" },
  { level: 11, emoji: "🔮", name: "Cristal" },
  { level: 12, emoji: "🏰", name: "Castelo" }
];

// Regras de progressão e bloqueio
const SHOP_UNLOCK_LEVEL = 4;
const CHEST_UNLOCK_LEVEL = 6;
const UPGRADE_500_UNLOCK_LEVEL = 6;
const UPGRADE_1000_UNLOCK_LEVEL = 8;
const LEVEL_10_POPUP_LEVEL = 10;

const GENERATOR_UPGRADES = {
  1: {
    cost: 50,
    unlockLevel: 1,
    nextTitle: "Melhorar Caixa de Presentes (Nv.2)",
    nextDesc: "Gera itens Nv.1 a Nv.2 (mais chances de Nv.2)"
  },
  2: {
    cost: 250,
    unlockLevel: 1,
    nextTitle: "Melhorar Caixa de Presentes (Nv.3)",
    nextDesc: "Gera itens Nv.1 a Nv.3 com frequência maior"
  },
  3: {
    cost: 500,
    unlockLevel: UPGRADE_500_UNLOCK_LEVEL,
    nextTitle: "Melhorar Caixa de Presentes (Nv.4)",
    nextDesc: "Gera itens Nv.2 a Nv.4 com boa regularidade"
  },
  4: {
    cost: 1000,
    unlockLevel: UPGRADE_1000_UNLOCK_LEVEL,
    nextTitle: "Melhorar Caixa de Presentes (Nv. Máx)",
    nextDesc: "Desbloqueia geração de itens até o Nv.6"
  },
  5: {
    cost: null,
    unlockLevel: 1,
    nextTitle: "Caixa de Presentes (Nv. Máx)",
    nextDesc: "Nível máximo • Gera itens de Nv.2 a Nv.6"
  }
};

const CRATE_CLOSED_SVG = `
  <svg class="crate-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <polygon points="32,13 52,22 32,31 12,22" fill="#f5e6d3" stroke="#b39577" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="12,22 32,31 32,55 12,46" fill="#ead5bc" stroke="#b39577" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="32,31 52,22 52,46 32,55" fill="#dec4a6" stroke="#b39577" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="39.5,16.4 44.5,18.6 24.5,27.6 19.5,25.4" fill="#fcf6ee" stroke="#c4a88b" stroke-width="1.2" stroke-linejoin="round"/>
    <polygon points="19.5,25.4 24.5,27.6 24.5,35.6 19.5,33.4" fill="#f7ecdf" stroke="#c4a88b" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M14,21.5 Q23,18 32,14 Q41,18 50,21.5 Q40,24.5 32,29 Q24,24.5 14,21.5 Z" fill="#ffffff" opacity="0.65"/>
  </svg>
`;

const CRATE_OPEN_SVG = `
  <svg class="crate-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <polygon points="12,22 32,13 27,9 7,18" fill="#f0dec8" stroke="#b39577" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="32,13 52,22 57,18 37,9" fill="#e6cfb5" stroke="#b39577" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="12,22 32,13 32,31" fill="#cbb094" stroke="#b39577" stroke-width="1.4" stroke-linejoin="round"/>
    <polygon points="32,13 52,22 32,31" fill="#bda082" stroke="#b39577" stroke-width="1.4" stroke-linejoin="round"/>
    <polygon points="12,22 32,31 32,55 12,46" fill="#ead5bc" stroke="#b39577" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="32,31 52,22 52,46 32,55" fill="#dec4a6" stroke="#b39577" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="12,22 32,31 26,38 6,29" fill="#f5e6d3" stroke="#b39577" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="32,31 52,22 58,29 38,38" fill="#f0dec8" stroke="#b39577" stroke-width="1.5" stroke-linejoin="round"/>
  </svg>
`;

const NPC_AVATARS = [
  // 0: Vovô jardineiro laranja
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 86 C16 64, 26 57, 40 57 C54 57, 64 64, 66 86 Z" fill="#f97316"/>
    <path d="M26 58 L26 86 M40 57 L40 86 M54 58 L54 86 M16 70 L64 70 M15 80 L65 80" stroke="#fed7aa" stroke-width="2" opacity="0.65"/>
    <path d="M27 59 L27 86 M53 59 L53 86" stroke="#2563eb" stroke-width="5"/>
    <circle cx="40" cy="36" r="17" fill="#fed7aa"/>
    <path d="M23 33 C22 25, 26 24, 27 31 Z" fill="#9ca3af"/>
    <path d="M57 33 C58 25, 54 24, 53 31 Z" fill="#9ca3af"/>
    <circle cx="34" cy="34" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="34" r="2.2" fill="#1f2937"/>
    <path d="M31 29 Q34 27 37 29 M43 29 Q46 27 49 29" stroke="#6b7280" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse cx="40" cy="39" rx="3.2" ry="2.4" fill="#fb923c"/>
    <path d="M30 44 Q35 40 40 43 Q45 40 50 44 Q45 47 40 45 Q35 47 30 44 Z" fill="#6b7280"/>
  </svg>`,
  // 1: Vovó do boné azul
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 86 C16 64, 26 57, 40 57 C54 57, 64 64, 66 86 Z" fill="#e11d48"/>
    <path d="M27 59 C30 68, 50 68, 53 59 L56 86 L24 86 Z" fill="#38bdf8"/>
    <path d="M23 35 C21 17, 30 12, 40 12 C50 12, 59 17, 57 35 Z" fill="#2563eb"/>
    <path d="M25 24 Q40 16 55 24" stroke="#ffffff" stroke-width="2.5" fill="none" stroke-dasharray="4 3"/>
    <circle cx="40" cy="36" r="16.5" fill="#fed7aa"/>
    <path d="M24 34 C25 22, 36 20, 40 25 C44 20, 55 22, 56 34 C51 28, 29 28, 24 34 Z" fill="#d1d5db"/>
    <path d="M25 44 C22 52, 23 62, 26 69" stroke="#d1d5db" stroke-width="6" stroke-linecap="round"/>
    <circle cx="34" cy="35" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="35" r="2.2" fill="#1f2937"/>
    <circle cx="30" cy="40" r="3" fill="#fda4af" opacity="0.7"/>
    <circle cx="50" cy="40" r="3" fill="#fda4af" opacity="0.7"/>
    <path d="M35 43 Q40 48 45 43" stroke="#9f1239" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
  // 2: Bruxinha/artista de óculos e boina rosa
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M21 34 C20 50, 19 64, 22 72 L58 72 C61 64, 60 50, 59 34 Z" fill="#4c1d95"/>
    <path d="M15 86 C17 65, 27 58, 40 58 C53 58, 63 65, 65 86 Z" fill="#f472b6"/>
    <circle cx="40" cy="37" r="16" fill="#fde68a"/>
    <ellipse cx="42" cy="19" rx="18" ry="8" transform="rotate(-10 42 19)" fill="#db2777"/>
    <circle cx="34" cy="36" r="5" fill="none" stroke="#3b1d2e" stroke-width="2"/>
    <circle cx="46" cy="36" r="5" fill="none" stroke="#3b1d2e" stroke-width="2"/>
    <line x1="39" y1="36" x2="41" y2="36" stroke="#3b1d2e" stroke-width="2"/>
    <circle cx="34" cy="36" r="1.8" fill="#1f2937"/>
    <circle cx="46" cy="36" r="1.8" fill="#1f2937"/>
    <path d="M36 44 Q40 48 44 44" stroke="#be185d" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
  // 3: Confeiteiro/chef verde-água
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M15 86 C17 65, 27 58, 40 58 C53 58, 63 65, 65 86 Z" fill="#0d9488"/>
    <path d="M28 60 L52 60 L54 86 L26 86 Z" fill="#ffffff"/>
    <circle cx="40" cy="37" r="16" fill="#fed7aa"/>
    <path d="M25 25 C25 14, 33 10, 40 12 C47 10, 55 14, 55 25 Z" fill="#ffffff"/>
    <rect x="26" y="23" width="28" height="5" rx="2.5" fill="#f1f5f9"/>
    <circle cx="34" cy="36" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="36" r="2.2" fill="#1f2937"/>
    <path d="M35 44 Q40 48 45 44" stroke="#9a3412" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
  // 4: Exploradora/viajante dourada
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 86 C16 64, 26 57, 40 57 C54 57, 64 64, 66 86 Z" fill="#d97706"/>
    <path d="M28 58 L40 72 L52 58" fill="#fef3c7"/>
    <circle cx="40" cy="37" r="16" fill="#fed7aa"/>
    <path d="M24 33 C24 20, 32 16, 40 16 C48 16, 56 20, 56 33 Z" fill="#78350f"/>
    <rect x="20" y="29" width="40" height="4" rx="2" fill="#92400e"/>
    <circle cx="34" cy="36" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="36" r="2.2" fill="#1f2937"/>
    <path d="M35 44 Q40 47 45 44" stroke="#92400e" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
  // 5: Colecionador roxo de faixa
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 86 C16 64, 26 57, 40 57 C54 57, 64 64, 66 86 Z" fill="#7c3aed"/>
    <circle cx="40" cy="37" r="16" fill="#fde68a"/>
    <path d="M24 34 C24 21, 56 21, 56 34" fill="#312e81"/>
    <rect x="24" y="25" width="32" height="5" rx="2.5" fill="#ec4899"/>
    <circle cx="34" cy="36" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="36" r="2.2" fill="#1f2937"/>
    <circle cx="30" cy="40" r="2.6" fill="#fb7185" opacity="0.65"/>
    <circle cx="50" cy="40" r="2.6" fill="#fb7185" opacity="0.65"/>
    <path d="M35 44 Q40 48 45 44" stroke="#4c1d95" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
  // 6: Botânica/florista verde-esmeralda
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 86 C16 64, 26 57, 40 57 C54 57, 64 64, 66 86 Z" fill="#10b981"/>
    <path d="M24 38 C20 52, 22 65, 26 72 L54 72 C58 65, 60 52, 56 38 Z" fill="#065f46"/>
    <circle cx="40" cy="37" r="16" fill="#fed7aa"/>
    <circle cx="52" cy="22" r="5" fill="#f472b6"/>
    <circle cx="52" cy="22" r="2" fill="#fde047"/>
    <circle cx="34" cy="36" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="36" r="2.2" fill="#1f2937"/>
    <path d="M35 44 Q40 48 45 44" stroke="#065f46" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
  // 7: Lorde/nobre azul-marinho com coroinha
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 86 C16 64, 26 57, 40 57 C54 57, 64 64, 66 86 Z" fill="#1d4ed8"/>
    <path d="M33 58 L40 68 L47 58" fill="#fde047"/>
    <circle cx="40" cy="37" r="16" fill="#fde68a"/>
    <polygon points="28,22 32,12 40,18 48,12 52,22" fill="#fbbf24" stroke="#d97706" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="34" cy="36" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="36" r="2.2" fill="#1f2937"/>
    <path d="M35 44 Q40 47 45 44" stroke="#1e3a8a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`
];

const BOARD_COLS = 6;
const BOARD_ROWS = 6;
const BOARD_SIZE = BOARD_COLS * BOARD_ROWS;
const GENERATOR_INDEX = 0;

const CALL_NPC_COST = 5;
const SWAP_ORDER_COST = 8;
const SKIP_COOLDOWN_COST = 2;
const SWAP_COOLDOWN_MS = 120000; // 2 minutos

const ENERGY_BASE_COST = 10;
const ENERGY_STEP_COST = 5;
const ENERGY_MAX_COST = 50;

const CHEST_BASE_COST = 40;
const CHEST_STEP_COST = 10;
const CHEST_MAX_COST = 90;

const VIP_BONUS_RATE = 0.2;
const VIP_REWARD_GEMS = 500;

let board = Array(BOARD_SIZE).fill(null);
let maxDiscovered = 1;
let selectedIndex = null;

const MAX_ENERGY = 25;
let energy = 25;
let energyGemCost = ENERGY_BASE_COST;
let generatorLevel = 1;
let chestGemCost = CHEST_BASE_COST;
let chestsPurchased = 0;
let gems = 15;
let fakeSpentBRL = 0;
let pendingPack = null;

// VIP conquistado no Nível 10 (+500 gemas, +20% nas gemas compradas e +20 de energia)
let hasVip = false;
let level10PromptShown = false;

// Oferta moderada e espaçada no pacote de 400 gemas (+150 ou +200)
let whalePurchases = 0;
let whaleBonusGems = 0;
let whaleOfferCycles = 0;
let gemSpendActionsSincePromo = 0;
let lastPromoAt = 0;
const WHALE_PROMO_MIN_SPENDS = 6;
const WHALE_PROMO_COOLDOWN_MS = 45000;

// NPCs
let npcOrders = [null, null];
let npcSwapReadyAt = [0, 0];
let npcSpawnTimers = [null, null];
let npcSlotWrappers = [];
let activeNpcModalContext = null;

let dragSourceIndex = null;
let dragGhost = null;
let tipTimeoutId = null;

const mergeBoardEl = document.getElementById("merge-board");
const mergeChainEl = document.getElementById("merge-chain");
const mergeDiscoveredEl = document.getElementById("merge-discovered");
const btnVipBadgeEl = document.getElementById("btn-vip-badge");
const mergeEnergyEl = document.getElementById("merge-energy");
const mergeEnergyMaxEl = document.getElementById("merge-energy-max");
const mergeGemsEl = document.getElementById("merge-gems");
const mergeTipEl = document.getElementById("merge-tip");

const btnOpenShop = document.getElementById("btn-open-shop");
const btnEnergyPill = document.getElementById("btn-energy-pill");
const btnGemsPill = document.getElementById("btn-gems-pill");

const energyItemTitleEl = document.getElementById("energy-item-title");
const energyItemSubEl = document.getElementById("energy-item-sub");
const energyCostTagEl = document.getElementById("energy-cost-tag");

const chestCostTagEl = document.getElementById("chest-cost-tag");
const chestItemSubEl = document.getElementById("chest-item-sub");

const btnUpgradeGenerator = document.getElementById("btn-upgrade-generator");
const genUpgradeTitleEl = document.getElementById("gen-upgrade-title");
const genUpgradeDescEl = document.getElementById("gen-upgrade-desc");
const genUpgradeTagEl = document.getElementById("gen-upgrade-tag");
const npcOrdersRowEl = document.getElementById("npc-orders-row");

const btnWhalePack = document.getElementById("btn-whale-pack");
const whalePackTitleEl = document.getElementById("whale-pack-title");
const whaleBonusPillEl = document.getElementById("whale-bonus-pill");
const whalePackDescEl = document.getElementById("whale-pack-desc");

function isShopUnlocked() {
  return maxDiscovered >= SHOP_UNLOCK_LEVEL;
}

function isChestUnlocked() {
  return maxDiscovered >= CHEST_UNLOCK_LEVEL;
}

function getEnergyBuyAmount() {
  return hasVip ? 20 : 10;
}

function getPackTotalGems(baseGems) {
  return hasVip ? Math.round(baseGems * (1 + VIP_BONUS_RATE)) : baseGems;
}

function showMergeTip(text, duration = 3500) {
  mergeTipEl.textContent = text;
  mergeTipEl.classList.add("visible");

  if (tipTimeoutId) {
    clearTimeout(tipTimeoutId);
  }

  tipTimeoutId = setTimeout(() => {
    mergeTipEl.classList.remove("visible");
  }, duration);
}

function registerDiscovery(level) {
  let reachedNewLevel10 = false;

  if (level > maxDiscovered) {
    maxDiscovered = level;
    gems += 3;
    renderMergeChain();

    const unlockedItem = MERGE_ITEMS[level - 1];
    let extraNote = "";
    if (level === SHOP_UNLOCK_LEVEL) {
      extraNote = " • 🛒 Lojinha liberada!";
    } else if (level === CHEST_UNLOCK_LEVEL) {
      extraNote = " • 🧰 Baú e Caixa 500 liberados!";
    } else if (level === UPGRADE_1000_UNLOCK_LEVEL) {
      extraNote = " • 🎁 Caixa 1000 liberada!";
    }

    updateResourceHUD();
    showMergeTip(`Novo item: ${unlockedItem.emoji} ${unlockedItem.name}! (+3 💎)${extraNote}`, 4200);

    if (level === LEVEL_10_POPUP_LEVEL && !level10PromptShown) {
      reachedNewLevel10 = true;
    }

    if (level === MERGE_ITEMS.length) {
      showMergeTip("🎉 Você construiu o Castelo (Nível Máximo 12)!", 6000);
      setTimeout(() => {
        openLevel12EndgameScreen();
      }, 450);
    }
  }

  if (reachedNewLevel10) {
    setTimeout(() => {
      openLevel10QuestionModal();
    }, 550);
  }
}

// Oferta moderada e espaçada para o pacote de 400 gemas
function recordGemSpend() {
  if (whaleBonusGems > 0) return;

  const now = Date.now();
  gemSpendActionsSincePromo++;

  const requiredSpends = whaleOfferCycles === 0 ? 5 : WHALE_PROMO_MIN_SPENDS;
  const cooldownElapsed = lastPromoAt === 0 || now - lastPromoAt >= WHALE_PROMO_COOLDOWN_MS;

  if (gemSpendActionsSincePromo >= requiredSpends && cooldownElapsed) {
    whaleOfferCycles++;
    whaleBonusGems = whaleOfferCycles % 2 === 1 ? 150 : 200;
    gemSpendActionsSincePromo = 0;
    lastPromoAt = now;
    updateResourceHUD();
    showMergeTip(`✨ Poucão de Gemas entrou em oferta especial (+${whaleBonusGems} 💎)!`, 4200);
  }
}

// Progressão do Baú Misterioso até Nv.4 a Nv.8 nas compras finais
function getChestTierConfig(purchases) {
  if (purchases === 0) {
    return { min: 1, max: 3, weights: [0.45, 0.4, 0.15], label: "Nv.1 a Nv.3" };
  }
  if (purchases === 1) {
    return { min: 1, max: 4, weights: [0.25, 0.4, 0.25, 0.1], label: "Nv.1 a Nv.4" };
  }
  if (purchases === 2) {
    return { min: 2, max: 5, weights: [0.42, 0.32, 0.16, 0.1], label: "Nv.2 a Nv.5" };
  }
  if (purchases === 3) {
    return { min: 3, max: 6, weights: [0.38, 0.32, 0.2, 0.1], label: "Nv.3 a Nv.6" };
  }
  if (purchases === 4) {
    return { min: 3, max: 7, weights: [0.3, 0.3, 0.22, 0.12, 0.06], label: "Nv.3 a Nv.7" };
  }
  return { min: 4, max: 8, weights: [0.32, 0.28, 0.2, 0.12, 0.08], label: "Nv.4 a Nv.8" };
}

function rollChestItemLevel(purchases) {
  const cfg = getChestTierConfig(purchases);
  const r = Math.random();
  let acc = 0;
  for (let i = 0; i < cfg.weights.length; i++) {
    acc += cfg.weights[i];
    if (r <= acc) return cfg.min + i;
  }
  return cfg.max;
}

function updateResourceHUD() {
  const shopUnlocked = isShopUnlocked();
  const chestUnlocked = isChestUnlocked();
  const energyGain = getEnergyBuyAmount();

  mergeEnergyEl.textContent = energy;
  mergeEnergyMaxEl.textContent = `/${MAX_ENERGY}`;
  mergeGemsEl.textContent = gems;
  btnVipBadgeEl.classList.toggle("hidden", !hasVip);

  btnOpenShop.textContent = shopUnlocked ? "🛒 Loja" : "🔒 Loja";
  btnOpenShop.classList.toggle("locked-shop-btn", !shopUnlocked);
  btnEnergyPill.classList.toggle("locked-pill", !shopUnlocked);
  btnGemsPill.classList.toggle("locked-pill", !shopUnlocked);

  energyItemTitleEl.textContent = `+${energyGain} Energia`;
  energyItemSubEl.textContent = hasVip
    ? "+5 por compra (máx. 50 💎) • 👑 +20%"
    : "+5 por compra (máx. 50 💎)";
  energyCostTagEl.textContent = `${energyGemCost} 💎`;

  chestCostTagEl.textContent = `${chestGemCost} 💎`;
  if (!chestUnlocked) {
    btnBuyChest.classList.add("locked-item");
    chestItemSubEl.textContent = `Bloqueado até o Nível ${CHEST_UNLOCK_LEVEL} (atual: Nv.${maxDiscovered})`;
  } else {
    btnBuyChest.classList.remove("locked-item");
    const chestCfg = getChestTierConfig(chestsPurchased);
    chestItemSubEl.textContent = `3 itens (${chestCfg.label}) • máx. ${CHEST_MAX_COST} 💎`;
  }

  const genInfo = GENERATOR_UPGRADES[generatorLevel];
  const upgradeUnlocked = maxDiscovered >= genInfo.unlockLevel;
  genUpgradeTitleEl.textContent = genInfo.nextTitle;

  if (genInfo.cost === null) {
    genUpgradeDescEl.textContent = genInfo.nextDesc;
    genUpgradeTagEl.textContent = "MÁX";
    genUpgradeTagEl.classList.add("maxed-tag");
    btnUpgradeGenerator.classList.add("maxed");
    btnUpgradeGenerator.classList.remove("locked-item");
  } else if (!upgradeUnlocked) {
    genUpgradeDescEl.textContent = `Bloqueado até o Nível ${genInfo.unlockLevel} (atual: Nv.${maxDiscovered})`;
    genUpgradeTagEl.textContent = `🔒 ${genInfo.cost} 💎`;
    genUpgradeTagEl.classList.remove("maxed-tag");
    btnUpgradeGenerator.classList.remove("maxed");
    btnUpgradeGenerator.classList.add("locked-item");
  } else {
    genUpgradeDescEl.textContent = genInfo.nextDesc;
    genUpgradeTagEl.textContent = `${genInfo.cost} 💎`;
    genUpgradeTagEl.classList.remove("maxed-tag");
    btnUpgradeGenerator.classList.remove("maxed");
    btnUpgradeGenerator.classList.remove("locked-item");
  }

  document.querySelectorAll(".pack-card").forEach((card) => {
    const packId = card.dataset.packId;
    const shopTitle = card.dataset.packShopTitle || card.dataset.packName;
    const baseGems = Number(card.dataset.packGems);
    const titleEl = card.querySelector(".pack-base-title");
    const descEl = card.querySelector(".pack-desc");
    const baseDesc = card.dataset.baseDesc || descEl.textContent.replace(/\s*•\s*👑\s*\+20%$/, "");
    card.dataset.baseDesc = baseDesc;
    descEl.textContent = hasVip ? `${baseDesc} • 👑 +20%` : baseDesc;

    if (packId === "whale") {
      if (whaleBonusGems > 0) {
        const promoTotal = getPackTotalGems(baseGems + whaleBonusGems);
        btnWhalePack.classList.add("has-bonus");
        whalePackTitleEl.textContent = `${shopTitle} (+${whaleBonusGems})`;
        whaleBonusPillEl.textContent = `✨ +${whaleBonusGems} OFERTA`;
        whaleBonusPillEl.classList.remove("hidden");
        descEl.textContent = hasVip
          ? `${baseDesc} (total ${promoTotal} 💎) • 👑 +20%`
          : baseDesc;
      } else {
        btnWhalePack.classList.remove("has-bonus");
        whalePackTitleEl.textContent = shopTitle;
        whaleBonusPillEl.classList.add("hidden");
      }
    } else if (titleEl) {
      titleEl.textContent = shopTitle;
    }
  });

  document.getElementById("shop-gems-display").textContent = gems;
  document.getElementById("fake-spent-display").textContent = fakeSpentBRL.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

setInterval(() => {
  if (energy < MAX_ENERGY) {
    energy++;
    updateResourceHUD();
  }
}, 20000);

function formatSecondsMMSS(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const sec = String(totalSec % 60).padStart(2, "0");
  return `${min}:${sec}`;
}

// Recompensas de NPC mais generosas e graduais para valer a pena entregar
function calcNpcOrderReward(level, rewardType = "gems", isHotOrder = false) {
  const hotMultiplier = isHotOrder ? 1.35 : 1;

  if (rewardType === "energy") {
    const baseEnergy = Math.max(10, Math.round(level * 5.5 + (level >= 6 ? (level - 5) * 3 : 0)));
    return Math.round(baseEnergy * hotMultiplier);
  }

  let baseGems = 4;
  if (level === 1) baseGems = 4;
  else if (level === 2) baseGems = 7;
  else if (level === 3) baseGems = 11;
  else if (level === 4) baseGems = 16;
  else if (level === 5) baseGems = 22;
  else if (level === 6) baseGems = 30;
  else if (level === 7) baseGems = 40;
  else if (level === 8) baseGems = 52;
  else if (level === 9) baseGems = 66;
  else baseGems = 82 + (level - 10) * 16;

  return Math.round(baseGems * hotMultiplier);
}

function pickNewOrderSpec(excludeLevels = []) {
  const offersEnergy = Math.random() < 0.25;

  if (offersEnergy) {
    const candidates = [2, 3, 4, 5, 6, 7].filter((l) => !excludeLevels.includes(l));
    const level =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : Math.min(7, Math.max(2, maxDiscovered));
    const isHotOrder = level >= 6 && Math.random() < 0.4;

    return {
      level,
      rewardType: "energy",
      isHotOrder,
      rewardAmount: calcNpcOrderReward(level, "energy", isHotOrder)
    };
  }

  const minLvl = Math.max(2, maxDiscovered - 2);
  const maxLvl = Math.min(Math.max(4, maxDiscovered + 1), 11);
  const candidates = [];

  for (let l = minLvl; l <= maxLvl; l++) {
    if (!excludeLevels.includes(l)) candidates.push(l);
  }

  const level =
    candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : minLvl;
  const isHotOrder = level >= 6 && Math.random() < 0.45;

  return {
    level,
    rewardType: "gems",
    isHotOrder,
    rewardAmount: calcNpcOrderReward(level, "gems", isHotOrder)
  };
}

function setupNpcSlots() {
  npcOrdersRowEl.innerHTML = "";
  npcSlotWrappers = [0, 1].map((slotIdx) => {
    const wrap = document.createElement("div");
    wrap.className = "npc-slot-wrap";
    npcOrdersRowEl.appendChild(wrap);
    return wrap;
  });
}

function renderNpcSlot(slotIdx, animateEnter = false) {
  const wrap = npcSlotWrappers[slotIdx];
  if (!wrap) return;

  const order = npcOrders[slotIdx];
  if (!order) {
    wrap.innerHTML = `
      <button class="npc-slot empty" type="button" aria-label="Chamar próximo cliente">
        <span class="empty-invite-badge">🔔</span>
      </button>
    `;
    wrap.querySelector(".npc-slot.empty").addEventListener("click", () => {
      openCallClientModal(slotIdx);
    });
    return;
  }

  const item = MERGE_ITEMS[order.level - 1];
  const isReady = board.some(
    (cell) => cell && cell.type === "item" && !cell.frozen && cell.level === order.level
  );
  const remainingMs = Math.max(0, npcSwapReadyAt[slotIdx] - Date.now());
  const onCooldown = remainingMs > 0;
  const isEnergyReward = order.rewardType === "energy";
  const badgeText = isEnergyReward ? `+${order.rewardAmount} ⚡` : `+${order.rewardAmount} 💎`;

  wrap.innerHTML = `
    <div class="npc-slot ${animateEnter ? "npc-enter" : ""} ${isReady ? "ready" : ""} ${isEnergyReward ? "energy-offer" : ""} ${order.isHotOrder ? "hot-order" : ""}">
      <button class="btn-swap-order ${onCooldown ? "on-cooldown" : ""}" type="button" title="Jogar tomate para trocar cliente">
        ${onCooldown ? `⏳ ${formatSecondsMMSS(remainingMs)}` : `🍅 ${SWAP_ORDER_COST} 💎`}
      </button>

      <div class="npc-avatar-wrap" aria-hidden="true">
        ${NPC_AVATARS[order.avatarIdx]}
      </div>

      <div class="thought-bubble" title="${item.name} (Nv.${item.level})">
        <span class="thought-emoji">${item.emoji}</span>
        <span class="thought-lvl">Nv.${item.level}</span>
        <span class="thought-dot-lg"></span>
        <span class="thought-dot-sm"></span>
      </div>

      <div class="npc-footer-actions">
        <span class="npc-gem-badge ${isEnergyReward ? "energy-badge" : ""}">${order.isHotOrder ? "🔥 " : ""}${badgeText}</span>
        <button class="btn-deliver-mini ${isReady ? "" : "hidden"}" type="button">Entregar</button>
      </div>
    </div>
  `;

  const slotEl = wrap.querySelector(".npc-slot");
  slotEl.addEventListener("animationend", () => {
    slotEl.classList.remove("npc-enter");
  });

  const swapBtn = wrap.querySelector(".btn-swap-order");
  swapBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (order.isBeingSplatted) return;
    openSwapOrderModal(slotIdx);
  });

  slotEl.addEventListener("click", () => {
    if (order.isBeingSplatted) return;
    if (slotEl.classList.contains("ready")) {
      deliverNpcOrder(slotIdx);
    }
  });
}

function updateNpcOrdersReadyState() {
  npcOrders.forEach((order, slotIdx) => {
    if (!order || order.isBeingSplatted || !npcSlotWrappers[slotIdx]) return;
    const slotEl = npcSlotWrappers[slotIdx].querySelector(".npc-slot");
    const btnEl = npcSlotWrappers[slotIdx].querySelector(".btn-deliver-mini");
    if (!slotEl || !btnEl) return;

    const isReady = board.some(
      (cell) => cell && cell.type === "item" && !cell.frozen && cell.level === order.level
    );

    slotEl.classList.toggle("ready", isReady);
    btnEl.classList.toggle("hidden", !isReady);
  });
}

setInterval(() => {
  const now = Date.now();
  npcOrders.forEach((order, slotIdx) => {
    if (!order || !npcSlotWrappers[slotIdx]) return;
    const swapBtn = npcSlotWrappers[slotIdx].querySelector(".btn-swap-order");
    if (!swapBtn) return;

    const remainingMs = npcSwapReadyAt[slotIdx] - now;
    if (remainingMs > 0) {
      swapBtn.classList.add("on-cooldown");
      swapBtn.textContent = `⏳ ${formatSecondsMMSS(remainingMs)}`;
    } else if (swapBtn.classList.contains("on-cooldown")) {
      swapBtn.classList.remove("on-cooldown");
      swapBtn.textContent = `🍅 ${SWAP_ORDER_COST} 💎`;
    }
  });

  if (
    activeNpcModalContext &&
    activeNpcModalContext.type === "swap" &&
    !npcModalEl.classList.contains("hidden")
  ) {
    const slotIdx = activeNpcModalContext.slotIdx;
    const timerSpan = document.getElementById("modal-cooldown-timer");
    if (timerSpan) {
      const rem = npcSwapReadyAt[slotIdx] - now;
      if (rem > 0) {
        timerSpan.textContent = formatSecondsMMSS(rem);
      } else {
        openSwapOrderModal(slotIdx);
      }
    }
  }
}, 1000);

function spawnNpcInSlot(slotIdx, forcedSpec = null, forcedAvatar = null, excludeAvatar = null) {
  if (npcSpawnTimers[slotIdx]) {
    clearTimeout(npcSpawnTimers[slotIdx]);
    npcSpawnTimers[slotIdx] = null;
  }

  const otherOrder = npcOrders[1 - slotIdx];
  const exclude = otherOrder ? [otherOrder.level] : [];
  const spec = forcedSpec ?? pickNewOrderSpec(exclude);

  let avatarIdx = forcedAvatar;
  if (avatarIdx === null) {
    const blockedAvatars = npcOrders.filter(Boolean).map((o) => o.avatarIdx);
    if (excludeAvatar !== null) blockedAvatars.push(excludeAvatar);

    const availableAvatars = NPC_AVATARS.map((_, i) => i).filter((i) => !blockedAvatars.includes(i));
    avatarIdx =
      availableAvatars.length > 0
        ? availableAvatars[Math.floor(Math.random() * availableAvatars.length)]
        : (slotIdx + 2) % NPC_AVATARS.length;
  }

  npcOrders[slotIdx] = {
    id: slotIdx,
    level: spec.level,
    rewardType: spec.rewardType,
    isHotOrder: Boolean(spec.isHotOrder),
    rewardAmount: spec.rewardAmount,
    avatarIdx,
    isBeingSplatted: false
  };

  if (
    activeNpcModalContext &&
    activeNpcModalContext.type === "call" &&
    activeNpcModalContext.slotIdx === slotIdx
  ) {
    closeNpcModal();
  }

  renderNpcSlot(slotIdx, true);
}

function scheduleNpcSpawn(slotIdx, delayMs) {
  if (npcSpawnTimers[slotIdx]) {
    clearTimeout(npcSpawnTimers[slotIdx]);
  }
  npcSpawnTimers[slotIdx] = setTimeout(() => {
    npcSpawnTimers[slotIdx] = null;
    spawnNpcInSlot(slotIdx);
  }, delayMs);
}

function deliverNpcOrder(slotIdx) {
  const order = npcOrders[slotIdx];
  if (!order || order.isBeingSplatted) return;

  const matchIdx = board.findIndex(
    (cell) => cell && cell.type === "item" && !cell.frozen && cell.level === order.level
  );
  if (matchIdx === -1) return;

  board[matchIdx] = null;
  if (selectedIndex === matchIdx) selectedIndex = null;

  if (order.rewardType === "energy") {
    energy += order.rewardAmount;
    updateResourceHUD();
    showMergeTip(`Pedido entregue! +${order.rewardAmount} ⚡ recebidos!`);
  } else {
    gems += order.rewardAmount;
    updateResourceHUD();
    showMergeTip(`Pedido entregue! +${order.rewardAmount} 💎 recebidas!`);
  }

  if (navigator.vibrate) navigator.vibrate(45);
  confetti({ particleCount: 45, spread: 55, origin: { y: 0.82 } });

  npcOrders[slotIdx] = null;
  const slotEl = npcSlotWrappers[slotIdx]?.querySelector(".npc-slot");
  if (slotEl) {
    slotEl.classList.add("npc-leave");
    setTimeout(() => renderNpcSlot(slotIdx, false), 260);
  } else {
    renderNpcSlot(slotIdx, false);
  }

  const bothEmpty = !npcOrders[0] && !npcOrders[1];
  const nextDelay = bothEmpty ? 5000 : 10000 + Math.floor(Math.random() * 5000);
  scheduleNpcSpawn(slotIdx, nextDelay);

  renderMergeBoard();
}

// Pop-ups de NPC, VIP, Info e Pergunta do Nível 10
const npcModalEl = document.getElementById("npc-modal");
const npcDialogCardEl = document.getElementById("npc-dialog-card");
const npcDialogIconEl = document.getElementById("npc-dialog-icon");
const npcDialogTitleEl = document.getElementById("npc-dialog-title");
const npcDialogDescEl = document.getElementById("npc-dialog-desc");
const npcDialogActionsEl = document.getElementById("npc-dialog-actions");
const btnCloseNpcModal = document.getElementById("btn-close-npc-modal");

function closeNpcModal() {
  npcModalEl.classList.add("hidden");
  npcDialogCardEl.classList.remove("level10-card");
  const strayNoBtn = document.getElementById("btn-lvl10-no");
  if (strayNoBtn) strayNoBtn.remove();
  btnCloseNpcModal.classList.remove("hidden");
  activeNpcModalContext = null;
  if (shopModal.classList.contains("hidden")) {
    screenMerge.classList.remove("modal-open");
  }
}

btnCloseNpcModal.addEventListener("click", closeNpcModal);
npcModalEl.addEventListener("click", (e) => {
  if (e.target === npcModalEl && activeNpcModalContext?.type !== "level10") {
    closeNpcModal();
  }
});

function shakeElement(el) {
  el.animate(
    [
      { transform: "translateX(0)" },
      { transform: "translateX(-6px)" },
      { transform: "translateX(6px)" },
      { transform: "translateX(0)" }
    ],
    { duration: 260 }
  );
}

function spawnNegativeBurst(originX, originY) {
  const burstSymbols = ["💥", "⛓️‍💥", "💢", "🪨", "✖️"];
  const count = 16;

  for (let i = 0; i < count; i++) {
    const piece = document.createElement("span");
    piece.className = "negative-shard";
    piece.textContent = burstSymbols[i % burstSymbols.length];

    const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.35 - 0.175);
    const distance = 42 + Math.random() * 58;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance + 26;
    const rot = (Math.random() * 240 - 120).toFixed(0);

    piece.style.left = `${originX}px`;
    piece.style.top = `${originY}px`;
    piece.style.setProperty("--dx", `${dx.toFixed(1)}px`);
    piece.style.setProperty("--dy", `${dy.toFixed(1)}px`);
    piece.style.setProperty("--rot", `${rot}deg`);

    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 620);
  }

  npcDialogCardEl.animate(
    [
      { transform: "translate(0, 0) rotate(0deg)" },
      { transform: "translate(-5px, 2px) rotate(-1.5deg)" },
      { transform: "translate(5px, -2px) rotate(1.5deg)" },
      { transform: "translate(-3px, 1px) rotate(-0.8deg)" },
      { transform: "translate(0, 0) rotate(0deg)" }
    ],
    { duration: 280, easing: "ease-out" }
  );
}

function openVipInfoModal() {
  activeNpcModalContext = { type: "vip-info" };
  npcDialogActionsEl.innerHTML = "";
  npcDialogIconEl.textContent = "👑";
  npcDialogTitleEl.textContent = "Status VIP Ativo";
  npcDialogDescEl.innerHTML =
    `Você fez a escolha certa e ganhou um bônus de <strong>20%</strong> na lojinha, além do bônus de <strong>${VIP_REWARD_GEMS} gemas</strong> e <strong>+20 de energia</strong> por recarga.`;
  npcModalEl.classList.remove("hidden");
  screenMerge.classList.add("modal-open");
}

btnVipBadgeEl.addEventListener("click", openVipInfoModal);

// Pop-up do Nível 10: fuga para fora do card, cadeado abrindo em 3 cliques e explosão negativa
function openLevel10QuestionModal() {
  level10PromptShown = true;
  closeShopModal();

  let noDodges = 0;
  let noLocked = false;
  let lockBreakClicks = 0;
  let noButtonBroken = false;

  activeNpcModalContext = { type: "level10" };
  npcDialogCardEl.classList.add("level10-card");
  btnCloseNpcModal.classList.add("hidden");

  npcDialogIconEl.textContent = "🎂";
  npcDialogTitleEl.textContent = "Você chegou ao... Nível 10!?";
  npcDialogDescEl.textContent = "Ei, você realmente está jogando isso e está gostando?";

  npcDialogActionsEl.innerHTML = `
    <div id="level10-choice-arena" class="level10-arena">
      <button id="btn-lvl10-yes" class="btn-lvl10-yes" type="button">Sim ✨</button>
      <button id="btn-lvl10-no" class="btn-lvl10-no" type="button">Não</button>
    </div>
  `;

  const yesBtn = document.getElementById("btn-lvl10-yes");
  const noBtn = document.getElementById("btn-lvl10-no");

  function updateNoButtonVisual() {
    if (noButtonBroken) {
      noBtn.remove();
      return;
    }

    if (!noLocked) {
      noBtn.classList.remove("locked-no-btn");
      noBtn.textContent = "Não";
      return;
    }

    noBtn.classList.add("locked-no-btn");
    const lockIcon = lockBreakClicks >= 2 ? "🔓" : "🔒";
    noBtn.innerHTML = `<span class="lock-glyph">${lockIcon}</span> Não`;
  }

  function moveNoButtonAcrossScreen() {
    if (noBtn.parentElement !== document.body) {
      document.body.appendChild(noBtn);
    }

    noBtn.style.position = "fixed";
    noBtn.style.zIndex = "160";
    noBtn.style.margin = "0";

    const btnWidth = noBtn.offsetWidth || 86;
    const btnHeight = noBtn.offsetHeight || 42;
    const margin = 12;
    const maxX = Math.max(margin, window.innerWidth - btnWidth - margin);
    const maxY = Math.max(margin, window.innerHeight - btnHeight - margin);

    const randX = margin + Math.random() * Math.max(1, maxX - margin);
    const randY = margin + Math.random() * Math.max(1, maxY - margin);

    noBtn.style.left = `${randX}px`;
    noBtn.style.top = `${randY}px`;
  }

  function returnNoButtonToArena() {
    const arenaEl = document.getElementById("level10-choice-arena");
    if (arenaEl && noBtn.parentElement !== arenaEl) {
      arenaEl.appendChild(noBtn);
    }
    noBtn.style.position = "";
    noBtn.style.left = "";
    noBtn.style.top = "";
    noBtn.style.margin = "";
    noBtn.style.zIndex = "";
  }

  noBtn.addEventListener("click", (e) => {
    e.preventDefault();
    if (noButtonBroken) return;

    if (!noLocked) {
      noDodges++;
      if (noDodges === 1) {
        npcDialogDescEl.textContent = "Acho que você sem querer clicou na tela. Tente de novo.";
        moveNoButtonAcrossScreen();
      } else {
        noLocked = true;
        returnNoButtonToArena();
        npcDialogDescEl.textContent = "Você definitivamente clicou errado, acontece. Tente de novo.";
        updateNoButtonVisual();
        shakeElement(noBtn);
      }
      return;
    }

    lockBreakClicks++;

    if (lockBreakClicks === 1) {
      npcDialogDescEl.textContent = "Isso não parece certo, cuidado onde você clica.";
      updateNoButtonVisual();
      noBtn.animate(
        [
          { transform: "translateX(0) rotate(0deg)" },
          { transform: "translateX(-6px) rotate(-5deg)" },
          { transform: "translateX(6px) rotate(5deg)" },
          { transform: "translateX(0) rotate(0deg)" }
        ],
        { duration: 280 }
      );
      if (navigator.vibrate) navigator.vibrate(25);
      return;
    }

    if (lockBreakClicks === 2) {
      updateNoButtonVisual();
      noBtn.animate(
        [
          { transform: "scale(1) rotate(0deg)" },
          { transform: "scale(1.1) rotate(-8deg)" },
          { transform: "scale(0.95) rotate(8deg)" },
          { transform: "scale(1) rotate(0deg)" }
        ],
        { duration: 320 }
      );
      if (navigator.vibrate) navigator.vibrate(35);
      return;
    }

    noButtonBroken = true;
    const rect = noBtn.getBoundingClientRect();
    const centerX = rect.left + rect.width * 0.5;
    const centerY = rect.top + rect.height * 0.5;

    spawnNegativeBurst(centerX, centerY);

    noBtn.animate(
      [
        { transform: "scale(1)", opacity: 1 },
        { transform: "scale(1.38)", opacity: 0.6 },
        { transform: "scale(0.1)", opacity: 0 }
      ],
      { duration: 240, easing: "ease-out", fill: "forwards" }
    );

    if (navigator.vibrate) navigator.vibrate([30, 25, 45]);

    setTimeout(() => {
      const currentYesRect = yesBtn.getBoundingClientRect();
      const arenaEl = document.getElementById("level10-choice-arena");

      noBtn.remove();

      if (arenaEl && currentYesRect.width > 0) {
        const arenaRect = arenaEl.getBoundingClientRect();
        const frozenLeft = currentYesRect.left - arenaRect.left;
        const frozenTop = currentYesRect.top - arenaRect.top;

        arenaEl.style.position = "relative";
        arenaEl.style.display = "block";
        arenaEl.style.height = `${Math.max(68, arenaRect.height)}px`;

        yesBtn.style.position = "absolute";
        yesBtn.style.left = `${frozenLeft}px`;
        yesBtn.style.top = `${frozenTop}px`;
        yesBtn.style.margin = "0";
      }

      npcDialogDescEl.innerHTML = "Ops, agora você só tem uma opção.<br>Está gostando do jogo?";
    }, 240);
  });

  yesBtn.addEventListener("click", () => {
    const strayNo = document.getElementById("btn-lvl10-no");
    if (strayNo) strayNo.remove();

    hasVip = true;
    gems += VIP_REWARD_GEMS;
    updateResourceHUD();
    closeNpcModal();

    confetti({
      particleCount: 120,
      spread: 85,
      origin: { y: 0.55 }
    });

    showMergeTip(
      `👑 +${VIP_REWARD_GEMS} 💎 e VIP ativado! +20% nas gemas da loja e +20 de energia!`,
      5500
    );
  });

  npcModalEl.classList.remove("hidden");
  screenMerge.classList.add("modal-open");
}

function openShopItemInfoModal(key) {
  activeNpcModalContext = { type: "info", key };
  npcDialogActionsEl.innerHTML = "";

  if (key === "energy") {
    npcDialogIconEl.textContent = "⚡";
    npcDialogTitleEl.textContent = hasVip ? "+20 Energia" : "+10 Energia";
    npcDialogDescEl.innerHTML = hasVip
      ? `Com o <strong>VIP</strong> ativo, cada compra concede <strong>+20 de energia</strong>. Custo atual: <strong>${energyGemCost} 💎</strong> (máx. <strong>${ENERGY_MAX_COST} 💎</strong>).`
      : `Começa custando <strong>${ENERGY_BASE_COST} 💎</strong> (+10 energia). Sobe <strong>+${ENERGY_STEP_COST} 💎</strong> até <strong>${ENERGY_MAX_COST} 💎</strong> (no VIP passa a dar <strong>+20</strong>).`;
  } else if (key === "generator") {
    npcDialogIconEl.textContent = "🎁";
    npcDialogTitleEl.textContent = "Melhorar Caixa de Presentes";
    npcDialogDescEl.innerHTML =
      `Evolui nos custos <strong>50 💎</strong>, <strong>250 💎</strong>, <strong>500 💎</strong> (libera no Nv.${UPGRADE_500_UNLOCK_LEVEL}) e <strong>1000 💎</strong> (libera no Nv.${UPGRADE_1000_UNLOCK_LEVEL}). No máximo, gera até o <strong>Nível 6</strong>.`;
  } else if (key === "chest") {
    const cfg = getChestTierConfig(chestsPurchased);
    npcDialogIconEl.textContent = "🧰";
    npcDialogTitleEl.textContent = "Baú Misterioso";
    npcDialogDescEl.innerHTML =
      `Libera no <strong>Nível ${CHEST_UNLOCK_LEVEL}</strong>. Começa em <strong>${CHEST_BASE_COST} 💎</strong> (+${CHEST_STEP_COST} 💎 até <strong>${CHEST_MAX_COST} 💎</strong>) e evolui aos poucos (<strong>${cfg.label}</strong>, chegando até <strong>Nv.4 a Nv.8</strong>).`;
  }

  npcModalEl.classList.remove("hidden");
  screenMerge.classList.add("modal-open");
}

function openCallClientModal(slotIdx) {
  if (npcOrders[slotIdx] !== null) return;

  activeNpcModalContext = { type: "call", slotIdx };
  npcDialogIconEl.textContent = "🔔";
  npcDialogTitleEl.textContent = "Chamar Próximo Cliente";
  npcDialogDescEl.innerHTML = `Deseja pagar <strong>${CALL_NPC_COST} 💎</strong> para chamar o próximo cliente imediatamente?`;

  npcDialogActionsEl.innerHTML = `
    <button id="btn-confirm-call-npc" class="btn-primary" type="button">
      Chamar Cliente (${CALL_NPC_COST} 💎)
    </button>
  `;

  const confirmBtn = document.getElementById("btn-confirm-call-npc");
  confirmBtn.addEventListener("click", () => {
    if (gems < CALL_NPC_COST) {
      showMergeTip(
        isShopUnlocked()
          ? `Precisa de ${CALL_NPC_COST} 💎! Visite a lojinha 🛒 para pegar mais.`
          : `Precisa de ${CALL_NPC_COST} 💎! A lojinha libera no Nível ${SHOP_UNLOCK_LEVEL}.`
      );
      shakeElement(confirmBtn);
      return;
    }

    gems -= CALL_NPC_COST;
    updateResourceHUD();
    recordGemSpend();
    closeNpcModal();
    spawnNpcInSlot(slotIdx);
    showMergeTip("🔔 Novo cliente chegou!");
  });

  npcModalEl.classList.remove("hidden");
  screenMerge.classList.add("modal-open");
}

function throwTomatoAtNpc(slotIdx) {
  const order = npcOrders[slotIdx];
  if (!order || order.isBeingSplatted) return;

  order.isBeingSplatted = true;
  const oldAvatarIdx = order.avatarIdx;
  const oldLevel = order.level;

  gems -= SWAP_ORDER_COST;
  npcSwapReadyAt[slotIdx] = Date.now() + SWAP_COOLDOWN_MS;
  updateResourceHUD();
  recordGemSpend();
  closeNpcModal();

  const wrap = npcSlotWrappers[slotIdx];
  const avatarWrap = wrap?.querySelector(".npc-avatar-wrap");

  if (!avatarWrap) {
    spawnNpcInSlot(slotIdx, null, null, oldAvatarIdx);
    return;
  }

  const rect = avatarWrap.getBoundingClientRect();
  const targetX = rect.left + rect.width * 0.5;
  const targetY = rect.top + rect.height * 0.42;

  const startX = window.innerWidth * 0.5;
  const startY = window.innerHeight - 24;
  const midX = (startX + targetX) * 0.5;
  const midY = Math.min(startY, targetY) - 42;

  const tomatoEl = document.createElement("div");
  tomatoEl.className = "flying-tomato";
  tomatoEl.textContent = "🍅";
  document.body.appendChild(tomatoEl);

  const flightAnim = tomatoEl.animate(
    [
      {
        transform: `translate(${startX}px, ${startY}px) translate(-50%, -50%) scale(3.2) rotate(-25deg)`,
        opacity: 0.95
      },
      {
        transform: `translate(${midX}px, ${midY}px) translate(-50%, -50%) scale(1.75) rotate(140deg)`,
        opacity: 1,
        offset: 0.55
      },
      {
        transform: `translate(${targetX}px, ${targetY}px) translate(-50%, -50%) scale(0.95) rotate(320deg)`,
        opacity: 1
      }
    ],
    {
      duration: 410,
      easing: "cubic-bezier(0.22, 0.85, 0.36, 1)",
      fill: "forwards"
    }
  );

  flightAnim.onfinish = () => {
    tomatoEl.remove();

    if (navigator.vibrate) {
      navigator.vibrate([35, 30, 50]);
    }

    const currentAvatarWrap = npcSlotWrappers[slotIdx]?.querySelector(".npc-avatar-wrap");
    if (currentAvatarWrap) {
      currentAvatarWrap.classList.add("hit-recoil");
      const splat = document.createElement("div");
      splat.className = "tomato-splat";
      splat.innerHTML = `<span class="splat-blob"></span><span class="splat-tomato">🍅</span>`;
      currentAvatarWrap.appendChild(splat);
    }

    showMergeTip("🍅 Ploft! Novo cliente a caminho!");

    setTimeout(() => {
      const slotEl = npcSlotWrappers[slotIdx]?.querySelector(".npc-slot");
      if (slotEl) {
        slotEl.classList.add("npc-leave");
      }

      setTimeout(() => {
        const otherOrder = npcOrders[1 - slotIdx];
        const excludeLevels = [oldLevel];
        if (otherOrder) excludeLevels.push(otherOrder.level);

        const nextSpec = pickNewOrderSpec(excludeLevels);
        spawnNpcInSlot(slotIdx, nextSpec, null, oldAvatarIdx);
      }, 280);
    }, 480);
  };
}

function openSwapOrderModal(slotIdx) {
  const order = npcOrders[slotIdx];
  if (!order || order.isBeingSplatted) return;

  activeNpcModalContext = { type: "swap", slotIdx };
  const remainingMs = Math.max(0, npcSwapReadyAt[slotIdx] - Date.now());
  const onCooldown = remainingMs > 0;

  if (!onCooldown) {
    npcDialogIconEl.textContent = "🍅";
    npcDialogTitleEl.textContent = "Jogar Tomate";
    npcDialogDescEl.innerHTML = `Jogar um tomate para dispensar este cliente e chamar outro custa <strong>${SWAP_ORDER_COST} 💎</strong>.`;

    npcDialogActionsEl.innerHTML = `
      <button id="btn-confirm-throw-tomato" class="btn-primary" type="button">
        Jogar Tomate (${SWAP_ORDER_COST} 💎)
      </button>
    `;

    const throwBtn = document.getElementById("btn-confirm-throw-tomato");
    throwBtn.addEventListener("click", () => {
      if (gems < SWAP_ORDER_COST) {
        showMergeTip(
          isShopUnlocked()
            ? `Precisa de ${SWAP_ORDER_COST} 💎! Visite a lojinha 🛒 para pegar mais.`
            : `Precisa de ${SWAP_ORDER_COST} 💎! A lojinha libera no Nível ${SHOP_UNLOCK_LEVEL}.`
        );
        shakeElement(throwBtn);
        return;
      }
      throwTomatoAtNpc(slotIdx);
    });
  } else {
    npcDialogIconEl.textContent = "⏳";
    npcDialogTitleEl.textContent = "Tomates em Recarga";
    npcDialogDescEl.innerHTML = `Aguarde <strong id="modal-cooldown-timer">${formatSecondsMMSS(remainingMs)}</strong> ou pule o tempo de espera por <strong>${SKIP_COOLDOWN_COST} 💎</strong>.`;

    npcDialogActionsEl.innerHTML = `
      <button id="btn-skip-cooldown" class="btn-primary" type="button">
        Pular Tempo (${SKIP_COOLDOWN_COST} 💎)
      </button>
    `;

    const skipBtn = document.getElementById("btn-skip-cooldown");
    skipBtn.addEventListener("click", () => {
      if (gems < SKIP_COOLDOWN_COST) {
        showMergeTip(
          isShopUnlocked()
            ? `Precisa de ${SKIP_COOLDOWN_COST} 💎! Visite a lojinha 🛒 para pegar mais.`
            : `Precisa de ${SKIP_COOLDOWN_COST} 💎! A lojinha libera no Nível ${SHOP_UNLOCK_LEVEL}.`
        );
        shakeElement(skipBtn);
        return;
      }

      gems -= SKIP_COOLDOWN_COST;
      npcSwapReadyAt[slotIdx] = 0;
      updateResourceHUD();
      recordGemSpend();

      const swapBtn = npcSlotWrappers[slotIdx]?.querySelector(".btn-swap-order");
      if (swapBtn) {
        swapBtn.classList.remove("on-cooldown");
        swapBtn.textContent = `🍅 ${SWAP_ORDER_COST} 💎`;
      }

      closeNpcModal();
      showMergeTip("⏳ Tempo pulado! Tomate pronto para uso 🍅");
    });
  }

  npcModalEl.classList.remove("hidden");
  screenMerge.classList.add("modal-open");
}

function initMergeGame() {
  board = Array(BOARD_SIZE).fill(null);

  board[GENERATOR_INDEX] = { type: "generator" };

  // Centro livre
  board[8] = { type: "item", level: 1, frozen: false };
  board[9] = { type: "item", level: 1, frozen: false };

  // Itens congelados
  board[1] = { type: "item", level: 1, frozen: true };
  board[10] = { type: "item", level: 2, frozen: true };
  board[19] = { type: "item", level: 1, frozen: true };
  board[22] = { type: "item", level: 2, frozen: true };
  board[26] = { type: "item", level: 3, frozen: true };

  // Caixas abertas
  board[2] = { type: "crate", hp: 1, hiddenLevel: 1 };
  board[6] = { type: "crate", hp: 1, hiddenLevel: 2 };
  board[16] = { type: "crate", hp: 1, hiddenLevel: 1 };
  board[25] = { type: "crate", hp: 1, hiddenLevel: 2 };
  board[27] = { type: "crate", hp: 1, hiddenLevel: 1 };
  board[28] = { type: "crate", hp: 1, hiddenLevel: 3 };

  // Caixas fechadas
  board[3] = { type: "crate", hp: 2, hiddenLevel: 2 };
  board[4] = { type: "crate", hp: 2, hiddenLevel: 1 };
  board[5] = { type: "crate", hp: 2, hiddenLevel: 3 };
  board[11] = { type: "crate", hp: 2, hiddenLevel: 2 };
  board[12] = { type: "crate", hp: 2, hiddenLevel: 1 };
  board[17] = { type: "crate", hp: 2, hiddenLevel: 2 };
  board[18] = { type: "crate", hp: 2, hiddenLevel: 3 };
  board[23] = { type: "crate", hp: 2, hiddenLevel: 2 };
  board[24] = { type: "crate", hp: 2, hiddenLevel: 1 };
  board[29] = { type: "crate", hp: 2, hiddenLevel: 3 };
  board[30] = { type: "crate", hp: 2, hiddenLevel: 2 };
  board[31] = { type: "crate", hp: 2, hiddenLevel: 1 };
  board[32] = { type: "crate", hp: 2, hiddenLevel: 2 };
  board[33] = { type: "crate", hp: 2, hiddenLevel: 3 };
  board[34] = { type: "crate", hp: 2, hiddenLevel: 2 };
  board[35] = { type: "crate", hp: 2, hiddenLevel: 4 };

  selectedIndex = null;
  updateResourceHUD();
  renderMergeChain();

  setupNpcSlots();
  npcOrders = [null, null];
  npcSwapReadyAt = [0, 0];
  renderNpcSlot(0, false);
  renderNpcSlot(1, false);
  spawnNpcInSlot(0, { level: 2, rewardType: "gems", isHotOrder: false, rewardAmount: 7 }, 0);
  scheduleNpcSpawn(1, 5000);

  renderMergeBoard();
  showMergeTip("Combine no centro para descongelar os itens e abrir as caixas!", 4500);
}

function renderMergeChain() {
  mergeChainEl.innerHTML = "";
  MERGE_ITEMS.forEach((item) => {
    const slot = document.createElement("div");
    const unlocked = item.level <= maxDiscovered;
    slot.className = `chain-slot ${unlocked ? "" : "locked"}`;
    slot.innerHTML = unlocked
      ? `<span>${item.emoji}</span><small>Nv.${item.level}</small>`
      : `<span>?</span><small>${item.level}</small>`;
    mergeChainEl.appendChild(slot);
  });
  mergeDiscoveredEl.textContent = `${maxDiscovered}/${MERGE_ITEMS.length}`;
}

function renderMergeBoard() {
  mergeBoardEl.innerHTML = "";

  board.forEach((cell, idx) => {
    const cellEl = document.createElement("div");
    cellEl.className = "merge-cell";
    cellEl.dataset.index = idx;

    if (idx === selectedIndex) {
      cellEl.classList.add("selected");
    }

    if (cell && cell.type === "generator") {
      cellEl.classList.add("generator");
      if (generatorLevel >= 3) cellEl.classList.add(`gen-tier-${generatorLevel}`);
      const genTagText = generatorLevel >= 5 ? "Nv. Máx" : `Nv.${generatorLevel}`;
      cellEl.innerHTML = `
        <span class="gen-badge">⚡</span>
        <span class="merge-item-emoji">🎁</span>
        <span class="gen-lvl-tag">${genTagText}</span>
      `;
      cellEl.addEventListener("click", handleGeneratorTap);
    } else if (cell && cell.type === "crate") {
      const isOpened = cell.hp === 1;
      cellEl.classList.add("crate");
      if (isOpened) cellEl.classList.add("opened");

      cellEl.innerHTML = `
        <div class="crate-box ${cell.justDamaged ? "crate-shake" : ""}">
          ${isOpened ? CRATE_OPEN_SVG : CRATE_CLOSED_SVG}
          <span class="ice-badge">❄️</span>
          <span class="crate-crack-mark">${isOpened ? "1x" : "2x"}</span>
        </div>
      `;
      cell.justDamaged = false;

      cellEl.addEventListener("click", () => {
        showMergeTip(
          isOpened
            ? "📭❄️ Caixa aberta congelada! Combine ao lado mais 1 vez para revelar o item."
            : "📦❄️ Caixa congelada! Combine itens ao lado 2 vezes para abrir."
        );
      });
    } else if (cell && cell.type === "item") {
      if (cell.frozen) {
        cellEl.classList.add("frozen");
        const iceBadge = document.createElement("span");
        iceBadge.className = "ice-badge";
        iceBadge.textContent = "❄️";
        cellEl.appendChild(iceBadge);
      }

      const info = MERGE_ITEMS[cell.level - 1];
      const itemEl = document.createElement("div");
      itemEl.className = `merge-item ${cell.justCreated ? "pop-in" : ""}`;
      cell.justCreated = false;
      itemEl.innerHTML = `
        <span class="merge-item-emoji">${info.emoji}</span>
        <span class="merge-item-lvl">Nv.${info.level}</span>
      `;

      if (!cell.frozen) {
        itemEl.addEventListener("pointerdown", (e) => handleItemPointerDown(e, idx));
      }
      cellEl.appendChild(itemEl);
    }

    cellEl.addEventListener("click", () => {
      if (cell && (cell.type === "generator" || cell.type === "crate")) return;

      if (selectedIndex !== null && selectedIndex !== idx) {
        attemptMoveOrMerge(selectedIndex, idx);
        selectedIndex = null;
        renderMergeBoard();
      } else if (cell && cell.type === "item" && cell.frozen) {
        const info = MERGE_ITEMS[cell.level - 1];
        showMergeTip(`❄️ ${info.name} (Nv.${cell.level}) congelado! Combine outro igual aqui.`);
      }
    });

    mergeBoardEl.appendChild(cellEl);
  });

  updateNpcOrdersReadyState();
}

function rollGeneratorItemLevel() {
  const r = Math.random();
  if (generatorLevel === 1) return 1;
  if (generatorLevel === 2) return r < 0.7 ? 1 : 2;
  if (generatorLevel === 3) {
    if (r < 0.45) return 1;
    if (r < 0.85) return 2;
    return 3;
  }
  if (generatorLevel === 4) {
    if (r < 0.2) return 1;
    if (r < 0.58) return 2;
    if (r < 0.88) return 3;
    return 4;
  }
  if (r < 0.25) return 2;
  if (r < 0.55) return 3;
  if (r < 0.8) return 4;
  if (r < 0.94) return 5;
  return 6;
}

function handleGeneratorTap() {
  const emptyIndices = [];
  board.forEach((val, idx) => {
    if (val === null) emptyIndices.push(idx);
  });

  if (emptyIndices.length === 0) {
    showMergeTip("Tabuleiro cheio! Combine itens iguais ou entregue um pedido.");
    return;
  }

  if (energy <= 0) {
    if (isShopUnlocked()) {
      showMergeTip("Acabou a energia! Abra a lojinha 🛒 para recarregar.");
      openShopModal();
    } else {
      showMergeTip(`Acabou a energia! Aguarde recarregar ou chegue ao Nível ${SHOP_UNLOCK_LEVEL} para abrir a lojinha.`);
    }
    return;
  }

  energy--;
  updateResourceHUD();

  const spawnedLevel = rollGeneratorItemLevel();
  const targetIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  board[targetIdx] = {
    type: "item",
    level: spawnedLevel,
    frozen: false,
    justCreated: true
  };
  selectedIndex = null;

  renderMergeBoard();
  registerDiscovery(spawnedLevel);
}

function handleItemPointerDown(e, idx) {
  const cell = board[idx];
  if (!cell || cell.type !== "item" || cell.frozen) return;

  e.preventDefault();
  dragSourceIndex = idx;

  const info = MERGE_ITEMS[cell.level - 1];
  dragGhost = document.createElement("div");
  dragGhost.className = "drag-ghost";
  dragGhost.textContent = info.emoji;
  dragGhost.style.left = `${e.clientX}px`;
  dragGhost.style.top = `${e.clientY}px`;
  document.body.appendChild(dragGhost);

  const sourceItemEl = mergeBoardEl.children[idx].querySelector(".merge-item");
  if (sourceItemEl) sourceItemEl.classList.add("dragging-source");

  window.addEventListener("pointermove", handleWindowPointerMove);
  window.addEventListener("pointerup", handleWindowPointerUp);
}

function handleWindowPointerMove(e) {
  if (dragSourceIndex === null || !dragGhost) return;

  dragGhost.style.left = `${e.clientX}px`;
  dragGhost.style.top = `${e.clientY}px`;

  clearDragHighlights();
  const targetIdx = getCellIndexFromPoint(e.clientX, e.clientY);
  if (targetIdx !== null && targetIdx !== dragSourceIndex && targetIdx !== GENERATOR_INDEX) {
    const targetCellEl = mergeBoardEl.children[targetIdx];
    const srcCell = board[dragSourceIndex];
    const dstCell = board[targetIdx];

    if (dstCell && dstCell.type === "item" && dstCell.level === srcCell.level && srcCell.level < MERGE_ITEMS.length) {
      targetCellEl.classList.add("drag-over-valid");
    } else if (dstCell === null) {
      targetCellEl.classList.add("drag-over-move");
    }
  }
}

function handleWindowPointerUp(e) {
  window.removeEventListener("pointermove", handleWindowPointerMove);
  window.removeEventListener("pointerup", handleWindowPointerUp);

  if (dragGhost) {
    dragGhost.remove();
    dragGhost = null;
  }

  clearDragHighlights();

  const targetIdx = getCellIndexFromPoint(e.clientX, e.clientY);

  if (targetIdx === dragSourceIndex) {
    selectedIndex = selectedIndex === dragSourceIndex ? null : dragSourceIndex;
  } else if (targetIdx !== null && targetIdx !== GENERATOR_INDEX) {
    attemptMoveOrMerge(dragSourceIndex, targetIdx);
    selectedIndex = null;
  }

  dragSourceIndex = null;
  renderMergeBoard();
}

function getCellIndexFromPoint(x, y) {
  const el = document.elementFromPoint(x, y);
  if (!el) return null;
  const cell = el.closest(".merge-cell");
  if (!cell) return null;
  return Number(cell.dataset.index);
}

function clearDragHighlights() {
  Array.from(mergeBoardEl.children).forEach((cell) => {
    cell.classList.remove("drag-over-valid", "drag-over-move");
  });
}

function hitAdjacentCrates(centerIdx) {
  const row = Math.floor(centerIdx / BOARD_COLS);
  const col = centerIdx % BOARD_COLS;
  const neighbors = [];

  if (row > 0) neighbors.push(centerIdx - BOARD_COLS);
  if (row < BOARD_ROWS - 1) neighbors.push(centerIdx + BOARD_COLS);
  if (col > 0) neighbors.push(centerIdx - 1);
  if (col < BOARD_COLS - 1) neighbors.push(centerIdx + 1);

  let openedCount = 0;
  let revealedCount = 0;

  neighbors.forEach((nIdx) => {
    const cell = board[nIdx];
    if (cell && cell.type === "crate") {
      cell.hp -= 1;

      if (cell.hp === 1) {
        cell.justDamaged = true;
        openedCount++;
      } else if (cell.hp <= 0) {
        board[nIdx] = {
          type: "item",
          level: cell.hiddenLevel,
          frozen: true
        };
        revealedCount++;
      }
    }
  });

  if (revealedCount > 0) {
    showMergeTip(`💥 Caixa desmontada! Revelou ${revealedCount} item(ns) congelado(s) ❄️!`);
    if (navigator.vibrate) navigator.vibrate(35);
  } else if (openedCount > 0) {
    showMergeTip("📭❄️ A caixa abriu! Combine ao lado mais 1 vez para liberar o item.");
  }
}

function attemptMoveOrMerge(fromIdx, toIdx) {
  if (fromIdx === toIdx || toIdx === GENERATOR_INDEX) return;

  const srcCell = board[fromIdx];
  const dstCell = board[toIdx];

  if (!srcCell || srcCell.type !== "item" || srcCell.frozen) return;

  if (dstCell === null) {
    board[toIdx] = srcCell;
    board[fromIdx] = null;
    return;
  }

  if (dstCell.type === "item" && srcCell.level === dstCell.level && srcCell.level < MERGE_ITEMS.length) {
    const wasFrozen = dstCell.frozen;
    const newLevel = srcCell.level + 1;

    board[toIdx] = { type: "item", level: newLevel, frozen: false, justCreated: true };
    board[fromIdx] = null;

    hitAdjacentCrates(toIdx);

    if (wasFrozen) {
      gems += 2;
      updateResourceHUD();
      showMergeTip("❄️ Item descongelado! +2 💎 de bônus!");
      if (navigator.vibrate) navigator.vibrate(40);
    }

    renderMergeBoard();
    registerDiscovery(newLevel);
  }
}

// Lojinha
const shopModal = document.getElementById("shop-modal");
const shopCatalogView = document.getElementById("shop-catalog-view");
const shopCheckoutView = document.getElementById("shop-checkout-view");
const checkoutActionArea = document.getElementById("checkout-action-area");
const checkoutSuccessArea = document.getElementById("checkout-success-area");
const btnConfirmFakePay = document.getElementById("btn-confirm-fake-pay");

function handleShopTriggerTap() {
  if (!isShopUnlocked()) {
    showMergeTip(`🔒 A lojinha libera no Nível ${SHOP_UNLOCK_LEVEL} (atual: Nv.${maxDiscovered}).`);
    shakeElement(btnOpenShop);
    return;
  }
  openShopModal();
}

function openShopModal() {
  if (!isShopUnlocked()) {
    handleShopTriggerTap();
    return;
  }
  closeNpcModal();
  updateResourceHUD();
  shopCatalogView.classList.remove("hidden");
  shopCheckoutView.classList.add("hidden");
  document.getElementById("shop-title").textContent = "Lojinha de Dopamina";
  shopModal.classList.remove("hidden");
  screenMerge.classList.add("modal-open");
}

function closeShopModal() {
  shopModal.classList.add("hidden");
  if (npcModalEl.classList.contains("hidden")) {
    screenMerge.classList.remove("modal-open");
  }
}

btnOpenShop.addEventListener("click", handleShopTriggerTap);
btnEnergyPill.addEventListener("click", handleShopTriggerTap);
btnGemsPill.addEventListener("click", handleShopTriggerTap);
document.getElementById("btn-close-shop").addEventListener("click", closeShopModal);

shopModal.addEventListener("click", (e) => {
  if (e.target === shopModal) closeShopModal();
});

// Botões de interrogação (?) da lojinha
document.querySelectorAll(".shop-info-btn").forEach((infoBtn) => {
  const triggerInfo = (e) => {
    e.preventDefault();
    e.stopPropagation();
    openShopItemInfoModal(infoBtn.dataset.infoKey);
  };
  infoBtn.addEventListener("click", triggerInfo);
  infoBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") triggerInfo(e);
  });
});

const btnBuyEnergy = document.getElementById("btn-buy-energy");
btnBuyEnergy.addEventListener("click", () => {
  if (gems < energyGemCost) {
    showMergeTip(`Precisa de ${energyGemCost} 💎! Entregue pedidos ou compre gemas abaixo.`);
    shakeElement(btnBuyEnergy);
    return;
  }

  const gain = getEnergyBuyAmount();
  gems -= energyGemCost;
  energy += gain;
  energyGemCost = Math.min(ENERGY_MAX_COST, energyGemCost + ENERGY_STEP_COST);
  updateResourceHUD();
  recordGemSpend();
  showMergeTip(`⚡ +${gain} Energia adicionada!`);
});

btnUpgradeGenerator.addEventListener("click", () => {
  const genInfo = GENERATOR_UPGRADES[generatorLevel];
  if (genInfo.cost === null) {
    showMergeTip("🎁 A Caixa de Presentes já está no nível máximo (Nv. Máx)!");
    return;
  }

  if (maxDiscovered < genInfo.unlockLevel) {
    showMergeTip(`🔒 Essa melhoria libera no Nível ${genInfo.unlockLevel} (atual: Nv.${maxDiscovered}).`);
    shakeElement(btnUpgradeGenerator);
    return;
  }

  if (gems < genInfo.cost) {
    showMergeTip(`Precisa de ${genInfo.cost} 💎 para melhorar a Caixa de Presentes!`);
    shakeElement(btnUpgradeGenerator);
    return;
  }

  gems -= genInfo.cost;
  generatorLevel++;
  updateResourceHUD();
  recordGemSpend();
  renderMergeBoard();

  const label = generatorLevel >= 5 ? "Nv. Máx" : `Nível ${generatorLevel}`;
  showMergeTip(`🎁 Caixa de Presentes evoluída para ${label}!`);
  confetti({ particleCount: 40, spread: 50, origin: { y: 0.45 } });
});

const btnBuyChest = document.getElementById("btn-buy-chest");
btnBuyChest.addEventListener("click", () => {
  if (!isChestUnlocked()) {
    showMergeTip(`🔒 O Baú Misterioso libera no Nível ${CHEST_UNLOCK_LEVEL} (atual: Nv.${maxDiscovered}).`);
    shakeElement(btnBuyChest);
    return;
  }

  const emptyIndices = [];
  board.forEach((val, idx) => {
    if (val === null) emptyIndices.push(idx);
  });

  if (emptyIndices.length === 0) {
    showMergeTip("Tabuleiro cheio! Libere espaço antes de abrir o Baú Misterioso.");
    shakeElement(btnBuyChest);
    return;
  }

  if (gems < chestGemCost) {
    showMergeTip(`Precisa de ${chestGemCost} 💎 para abrir o Baú Misterioso!`);
    shakeElement(btnBuyChest);
    return;
  }

  gems -= chestGemCost;
  chestGemCost = Math.min(CHEST_MAX_COST, chestGemCost + CHEST_STEP_COST);
  const currentPurchaseIdx = chestsPurchased;
  chestsPurchased++;

  const count = Math.min(3, emptyIndices.length);
  const chosenSlots = shuffleArray(emptyIndices).slice(0, count);

  chosenSlots.forEach((slotIdx) => {
    const level = rollChestItemLevel(currentPurchaseIdx);
    board[slotIdx] = {
      type: "item",
      level,
      frozen: false,
      justCreated: true
    };
  });

  updateResourceHUD();
  recordGemSpend();
  renderMergeBoard();

  chosenSlots.forEach((slotIdx) => {
    const lvl = board[slotIdx]?.level || 1;
    registerDiscovery(lvl);
  });

  showMergeTip(`🧰 Baú aberto! +${count} itens surgiram no tabuleiro!`);
});

document.querySelectorAll(".pack-card").forEach((btn) => {
  btn.addEventListener("click", () => {
    const packId = btn.dataset.packId;
    const baseGems = Number(btn.dataset.packGems);
    const promoBonus = packId === "whale" ? whaleBonusGems : 0;
    const rawGems = baseGems + promoBonus;
    const totalGems = getPackTotalGems(rawGems);

    pendingPack = {
      id: packId,
      name: btn.dataset.packName,
      baseGems,
      promoBonus,
      totalGems,
      price: Number(btn.dataset.packPrice)
    };

    document.getElementById("shop-title").textContent = "Checkout";
    document.getElementById("checkout-item-name").textContent =
      promoBonus > 0
        ? `${pendingPack.name} (${totalGems} 💎)`
        : `${pendingPack.name} (${totalGems} 💎)`;
    document.getElementById("checkout-item-sub").textContent = hasVip
      ? "Inclui bônus 👑 +20% ativo"
      : "Merge (Edição Maria Isabel)";
    document.getElementById("checkout-item-price").textContent = pendingPack.price.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });

    checkoutActionArea.classList.remove("hidden");
    checkoutSuccessArea.classList.add("hidden");
    btnConfirmFakePay.disabled = false;
    btnConfirmFakePay.textContent = "Confirmar Compra com 1 Toque ✨";

    shopCatalogView.classList.add("hidden");
    shopCheckoutView.classList.remove("hidden");
  });
});

document.getElementById("btn-cancel-checkout").addEventListener("click", () => {
  openShopModal();
});

btnConfirmFakePay.addEventListener("click", () => {
  if (!pendingPack) return;

  btnConfirmFakePay.disabled = true;
  btnConfirmFakePay.textContent = "Processando compra...";

  setTimeout(() => {
    gems += pendingPack.totalGems;
    fakeSpentBRL += pendingPack.price;

    if (pendingPack.id === "whale") {
      whalePurchases++;
      if (pendingPack.promoBonus > 0) {
        whaleBonusGems = 0;
        gemSpendActionsSincePromo = 0;
        lastPromoAt = Date.now();
      }
    }

    updateResourceHUD();

    if (navigator.vibrate) {
      navigator.vibrate([40, 40, 80]);
    }

    checkoutActionArea.classList.add("hidden");
    checkoutSuccessArea.classList.remove("hidden");
    document.getElementById("checkout-success-msg").textContent =
      `+${pendingPack.totalGems} 💎 creditadas com sucesso!`;

    confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });

    setTimeout(() => {
      openShopModal();
    }, 1350);
  }, 600);
});

// ==========================================
// ENDGAME NÍVEL 12: TELA CHEIA + FIGURINHAS + CONFETES
// ==========================================
const endgameScreenEl = document.getElementById("endgame-screen");
const endgameStickersWallEl = document.getElementById("endgame-stickers-wall");
const btnEndgameContinue = document.getElementById("btn-endgame-continue");

let endgameStickerInterval = null;
let endgameConfettiInterval = null;

function spawnEndgameSticker(initialProgressSeconds = 0) {
  if (!endgameStickersWallEl) return;

  const laneCount = window.innerWidth >= 768 ? 6 : 4;
  const lane = pickLane(laneCount);
  const stickerNum = getNextStickerNumber();

  const tile = document.createElement("div");
  tile.className = "floating-sticker";

  const laneCenterPercent = ((lane + 0.5) * 100) / laneCount;
  tile.style.left = `${laneCenterPercent}%`;

  const duration = 15;
  tile.style.setProperty("--rise-duration", `${duration}s`);

  if (initialProgressSeconds > 0) {
    tile.style.animationDelay = `-${initialProgressSeconds}s`;
  }

  const img = document.createElement("img");
  img.alt = "";
  img.loading = "eager";
  img.src = `stickers/sticker_${stickerNum}.webp`;

  img.onerror = () => {
    tile.innerHTML = `<span class="sticker-fallback">🐱</span>`;
  };

  tile.appendChild(img);
  endgameStickersWallEl.appendChild(tile);

  tile.addEventListener("animationend", () => {
    tile.remove();
  });
}

function startEndgameVisuals() {
  stopEndgameVisuals();
  if (!endgameStickersWallEl) return;

  endgameStickersWallEl.innerHTML = "";
  [1.5, 3.8, 6.1, 8.4, 10.7, 13.0].forEach((offset) => spawnEndgameSticker(offset));

  endgameStickerInterval = setInterval(() => {
    if (!document.hidden && endgameScreenEl && !endgameScreenEl.classList.contains("hidden")) {
      spawnEndgameSticker(0);
    }
  }, 1400);

  if (typeof confetti === "function") {
    confetti({
      particleCount: 110,
      spread: 85,
      origin: { y: 0.45 },
      colors: ["#f472b6", "#db2777", "#fde047", "#67e8f9", "#c084fc"]
    });

    endgameConfettiInterval = setInterval(() => {
      if (!document.hidden && endgameScreenEl && !endgameScreenEl.classList.contains("hidden")) {
        confetti({
          particleCount: 28,
          angle: 60 + Math.random() * 60,
          spread: 70,
          origin: { x: Math.random(), y: -0.05 }
        });
      }
    }, 1800);
  }
}

function stopEndgameVisuals() {
  if (endgameStickerInterval) {
    clearInterval(endgameStickerInterval);
    endgameStickerInterval = null;
  }
  if (endgameConfettiInterval) {
    clearInterval(endgameConfettiInterval);
    endgameConfettiInterval = null;
  }
  if (endgameStickersWallEl) {
    endgameStickersWallEl.innerHTML = "";
  }
}

function openLevel12EndgameScreen() {
  if (!endgameScreenEl) return;
  closeShopModal();
  closeNpcModal();
  endgameScreenEl.classList.remove("hidden");
  screenMerge.classList.add("modal-open");
  startEndgameVisuals();
}

function closeLevel12EndgameScreen() {
  if (!endgameScreenEl) return;
  endgameScreenEl.classList.add("hidden");
  stopEndgameVisuals();
  if (shopModal.classList.contains("hidden") && npcModalEl.classList.contains("hidden")) {
    screenMerge.classList.remove("modal-open");
  }
}

if (btnEndgameContinue) {
  btnEndgameContinue.addEventListener("click", closeLevel12EndgameScreen);
}

// ==========================================
// MODO DEBUG: SPAWNAR 1 ITEM POR VEZ (SHIFT + L)
// ==========================================
let debugTargetLevel = 1;

function spawnNextDebugItem() {
  const emptyIdx = board.findIndex((cell, idx) => idx !== GENERATOR_INDEX && cell === null);
  if (emptyIdx === -1) {
    showMergeTip("⚠️ Tabuleiro cheio para spawnar item de debug!");
    return;
  }

  const levelToSpawn = Math.min(debugTargetLevel, MERGE_ITEMS.length);
  if (debugTargetLevel < MERGE_ITEMS.length) {
    debugTargetLevel++;
  }

  board[emptyIdx] = {
    type: "item",
    level: levelToSpawn,
    frozen: false,
    justCreated: true
  };
  selectedIndex = null;

  renderMergeBoard();
  registerDiscovery(levelToSpawn);
}

document.addEventListener("keydown", (event) => {
  const tag = event.target.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || event.target.isContentEditable) {
    return;
  }

  if (
    event.shiftKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    event.key.toLowerCase() === "l" &&
    !event.repeat
  ) {
    spawnNextDebugItem();
  }
});

initMergeGame();