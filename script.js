const TOTAL_STICKERS = 37;
const HITS_TO_BREAK = 7;

function vibrateSafely(pattern) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch (_) {
  }
}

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

function spawnStickerInContainer(containerEl, initialProgressSeconds = 0) {
  if (!containerEl) return;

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
  containerEl.appendChild(tile);

  tile.addEventListener("animationend", () => {
    tile.remove();
  });
}

function startStickersSpawning() {
  [1.5, 3.8, 6.1, 8.4, 10.7, 13.0].forEach((offset) => spawnStickerInContainer(stickersWall, offset));

  setInterval(() => {
    if (!document.hidden && screenIntro.classList.contains("active")) {
      spawnStickerInContainer(stickersWall, 0);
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
  cleanupDragState(false);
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
  if (isCollapsing) return;
  cleanupDragState(false);
  closeShopModal();
  closeNpcModal();
  closeAchievementsModal();
  showScreen(screenRewards);
});

const tapWords = ["Pow!", "Bate!", "Mais!", "Quase!", "Isso!", "Vai!"];

pinataBtn.addEventListener("pointerdown", (e) => {
  if (broken) return;

  hits++;
  vibrateSafely(15);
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
    vibrateSafely([40, 30, 70]);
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
const REWARDS_VALIDATED_KEY = "maria_isabel_rewards_validated_v1";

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

function applyValidatedRewardsUI(immediate = false) {
  isValidated = true;
  scannerBox.classList.add("hidden");
  validatedStamp.classList.remove("hidden");
  rewardsSubtitle.textContent = "Recompensas #02 e #03 desbloqueadas!";

  if (immediate) {
    messageCard.classList.remove("hidden");
    gameRewardCard.classList.remove("hidden");
  } else {
    setTimeout(() => {
      messageCard.classList.remove("hidden");
      messageCard.classList.add("reveal-card");
      gameRewardCard.classList.remove("hidden");
      gameRewardCard.classList.add("reveal-card");
      messageCard.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 650);
  }
}

try {
  if (localStorage.getItem(REWARDS_VALIDATED_KEY) === "true") {
    applyValidatedRewardsUI(true);
  }
} catch (_) {
  // Ignora bloqueio de armazenamento
}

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
  vibrateSafely(12);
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

  try {
    localStorage.setItem(REWARDS_VALIDATED_KEY, "true");
  } catch (_) {
    // Ignora bloqueio de armazenamento
  }

  vibrateSafely(60);

  confetti({
    particleCount: 65,
    spread: 65,
    origin: { y: 0.55 }
  });

  applyValidatedRewardsUI(false);
}

fingerprintBtn.addEventListener("pointerdown", startHold);
fingerprintBtn.addEventListener("pointerup", cancelHold);
fingerprintBtn.addEventListener("pointerleave", cancelHold);
fingerprintBtn.addEventListener("pointercancel", cancelHold);

// Merge
const MERGE_SAVE_KEY = "maria_isabel_merge_save_v1";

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
const GEN_UPGRADE_2_UNLOCK_LEVEL = 5;
const GEN_UPGRADE_3_UNLOCK_LEVEL = 6;
const CHEST_UNLOCK_LEVEL = 7;
const GEN_UPGRADE_4_UNLOCK_LEVEL = 7;
const GEN_UPGRADE_5_UNLOCK_LEVEL = 9;
const LEVEL_10_POPUP_LEVEL = 10;

const GENERATOR_UPGRADES = {
  1: {
    cost: 40,
    unlockLevel: GEN_UPGRADE_2_UNLOCK_LEVEL,
    nextTitle: "Melhorar Caixa de Presentes (Nv.2)",
    nextDesc: "Gera itens Nv.1 a Nv.2 (35% de chance de Nv.2)"
  },
  2: {
    cost: 110,
    unlockLevel: GEN_UPGRADE_3_UNLOCK_LEVEL,
    nextTitle: "Melhorar Caixa de Presentes (Nv.3)",
    nextDesc: "Gera itens Nv.1 a Nv.3 com boa frequência"
  },
  3: {
    cost: 240,
    unlockLevel: GEN_UPGRADE_4_UNLOCK_LEVEL,
    nextTitle: "Melhorar Caixa de Presentes (Nv.4)",
    nextDesc: "Gera itens Nv.1 a Nv.4 com regularidade"
  },
  4: {
    cost: 450,
    unlockLevel: GEN_UPGRADE_5_UNLOCK_LEVEL,
    nextTitle: "Melhorar Caixa de Presentes (Nv. Máx)",
    nextDesc: "Desbloqueia geração de itens de Nv.2 até Nv.7"
  },
  5: {
    cost: null,
    unlockLevel: 1,
    nextTitle: "Caixa de Presentes (Nv. Máx)",
    nextDesc: "Nível máximo • Gera itens de Nv.2 a Nv.7"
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
  // 6: Lorde/nobre azul-marinho com coroinha
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 86 C16 64, 26 57, 40 57 C54 57, 64 64, 66 86 Z" fill="#1d4ed8"/>
    <path d="M33 58 L40 68 L47 58" fill="#fde047"/>
    <circle cx="40" cy="37" r="16" fill="#fde68a"/>
    <polygon points="28,22 32,12 40,18 48,12 52,22" fill="#fbbf24" stroke="#d97706" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="34" cy="36" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="36" r="2.2" fill="#1f2937"/>
    <path d="M35 44 Q40 47 45 44" stroke="#1e3a8a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
  // 7: Menina de capuz com orelhinhas de gatinho
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 86 C16 64, 26 57, 40 57 C54 57, 64 64, 66 86 Z" fill="#f472b6"/>
    <polygon points="24,25 26,11 36,20" fill="#f472b6"/>
    <polygon points="26,23 27,14 34,20" fill="#fbcfe8"/>
    <polygon points="56,25 54,11 44,20" fill="#f472b6"/>
    <polygon points="54,23 53,14 46,20" fill="#fbcfe8"/>
    <circle cx="40" cy="36" r="19" fill="#f472b6"/>
    <circle cx="40" cy="38" r="15" fill="#fed7aa"/>
    <path d="M25 34 C26 24, 34 22, 40 27 C46 22, 54 24, 55 34 C50 29, 30 29, 25 34 Z" fill="#78350f"/>
    <circle cx="34" cy="38" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="38" r="2.2" fill="#1f2937"/>
    <circle cx="29.5" cy="42" r="2.8" fill="#fda4af" opacity="0.8"/>
    <circle cx="50.5" cy="42" r="2.8" fill="#fda4af" opacity="0.8"/>
    <path d="M36 44 Q40 48 44 44" stroke="#be185d" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
  // 8: Menino de touca de ursinho mel
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 86 C16 64, 26 57, 40 57 C54 57, 64 64, 66 86 Z" fill="#fbbf24"/>
    <path d="M31 58 Q40 66 49 58" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="26" cy="20" r="6" fill="#92400e"/>
    <circle cx="26" cy="20" r="3" fill="#fcd34d"/>
    <circle cx="54" cy="20" r="6" fill="#92400e"/>
    <circle cx="54" cy="20" r="3" fill="#fcd34d"/>
    <circle cx="40" cy="37" r="16" fill="#fed7aa"/>
    <path d="M23 33 C23 19, 32 16, 40 16 C48 16, 57 19, 57 33 C50 28, 30 28, 23 33 Z" fill="#92400e"/>
    <circle cx="34" cy="37" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="37" r="2.2" fill="#1f2937"/>
    <circle cx="29.5" cy="41.5" r="2.6" fill="#fda4af" opacity="0.7"/>
    <circle cx="50.5" cy="41.5" r="2.6" fill="#fda4af" opacity="0.7"/>
    <path d="M36 44 Q40 48 44 44" stroke="#78350f" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
  // 9: Fadinha/maga lilás das estrelas
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M22 36 C20 50, 21 63, 24 70 L56 70 C59 63, 60 50, 58 36 Z" fill="#c084fc"/>
    <path d="M15 86 C17 65, 27 58, 40 58 C53 58, 63 65, 65 86 Z" fill="#8b5cf6"/>
    <circle cx="40" cy="38" r="15.5" fill="#fde68a"/>
    <path d="M24 34 C25 24, 35 23, 40 28 C45 23, 55 24, 56 34 C50 29, 30 29, 24 34 Z" fill="#c084fc"/>
    <polygon points="21,26 40,7 59,26" fill="#7c3aed"/>
    <ellipse cx="40" cy="26" rx="22" ry="4" fill="#6d28d9"/>
    <circle cx="40" cy="17" r="2.6" fill="#fde047"/>
    <circle cx="34" cy="38" r="2.1" fill="#1f2937"/>
    <circle cx="46" cy="38" r="2.1" fill="#1f2937"/>
    <circle cx="29.5" cy="42" r="2.6" fill="#fda4af" opacity="0.75"/>
    <circle cx="50.5" cy="42" r="2.6" fill="#fda4af" opacity="0.75"/>
    <path d="M36 44.5 Q40 48 44 44.5" stroke="#5b21b6" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
  // 10: Menina de laço rosa e maria-chiquinha
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <circle cx="21" cy="41" r="7" fill="#92400e"/>
    <circle cx="59" cy="41" r="7" fill="#92400e"/>
    <path d="M15 86 C17 65, 27 58, 40 58 C53 58, 63 65, 65 86 Z" fill="#38bdf8"/>
    <circle cx="40" cy="38" r="15.5" fill="#fed7aa"/>
    <path d="M24 36 C24 21, 56 21, 56 36 C50 28, 30 28, 24 36 Z" fill="#92400e"/>
    <polygon points="40,21 29,15 31,26" fill="#ec4899"/>
    <polygon points="40,21 51,15 49,26" fill="#ec4899"/>
    <circle cx="40" cy="21" r="3" fill="#fbcfe8"/>
    <circle cx="34" cy="38" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="38" r="2.2" fill="#1f2937"/>
    <circle cx="29.5" cy="42" r="2.8" fill="#fda4af" opacity="0.8"/>
    <circle cx="50.5" cy="42" r="2.8" fill="#fda4af" opacity="0.8"/>
    <path d="M36 44.5 Q40 48.5 44 44.5" stroke="#be185d" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
  // 11: Padeiro fofo de boina creme e cachecol
  `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 86 C16 64, 26 57, 40 57 C54 57, 64 64, 66 86 Z" fill="#fb7185"/>
    <rect x="26" y="55" width="28" height="8" rx="4" fill="#ffe4e6"/>
    <path d="M44 62 L44 74" stroke="#ffe4e6" stroke-width="6" stroke-linecap="round"/>
    <circle cx="40" cy="37" r="16" fill="#fed7aa"/>
    <path d="M24 34 C25 23, 55 23, 56 34 C49 28, 31 28, 24 34 Z" fill="#78350f"/>
    <ellipse cx="38" cy="20" rx="17" ry="7" transform="rotate(-8 38 20)" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.5"/>
    <circle cx="34" cy="37" r="2.2" fill="#1f2937"/>
    <circle cx="46" cy="37" r="2.2" fill="#1f2937"/>
    <circle cx="29.5" cy="41.5" r="2.6" fill="#fda4af" opacity="0.75"/>
    <circle cx="50.5" cy="41.5" r="2.6" fill="#fda4af" opacity="0.75"/>
    <path d="M36 44 Q40 48 44 44" stroke="#9f1239" stroke-width="2.2" fill="none" stroke-linecap="round"/>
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

const AD_COOLDOWN_MS = 120000; // 2 minutos
const AD_SKIP_BASE_COST = 5;
const AD_SKIP_STEP_COST = 5;
const AD_SKIP_MAX_COST = Math.floor(ENERGY_MAX_COST / 2); // 25 gemas

const CHEST_BASE_COST = 45;
const CHEST_STEP_COST = 15;
const CHEST_MAX_COST = 135;

const VIP_BONUS_RATE = 0.2;
const VIP_REWARD_GEMS = 500;

let isMergeInitialized = false;
let board = Array(BOARD_SIZE).fill(null);
let maxDiscovered = 1;
let selectedIndex = null;

const MAX_ENERGY = 25;
let energy = 25;
let energyGemCost = ENERGY_BASE_COST;
let adsWatchedCount = 0;
let adCooldownReadyAt = 0;
let adSkipGemCost = AD_SKIP_BASE_COST;
let generatorLevel = 1;
let chestGemCost = CHEST_BASE_COST;
let chestsPurchased = 0;
let gems = 15;
let fakeSpentBRL = 0;
let pendingPack = null;

// VIP conquista
let hasVip = false;
let level10PromptShown = false;

// Oferta relâmpago
let whalePurchases = 0;
let whaleBonusGems = 0;
let whaleOfferCycles = 0;
let gemSpendActionsSincePromo = 0;
let lastPromoAt = 0;
const WHALE_PROMO_MIN_SPENDS = 6;
const WHALE_PROMO_COOLDOWN_MS = 45000;

// Conquistas
const ACHIEVEMENT_REWARD_GEMS = 20;
const DISCOVER_STEP_GEMS = 20;

let achievementsFeedbackTimeout = null;
let completedAchievements = new Set();
let claimedAchievements = new Set();
let energySpentCount = 0;
let ordersDeliveredCount = 0;
let peakGems = gems;

function formatBRL(value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function showAchievementsFeedback(text, duration = 2200) {
  const el = document.getElementById("achievements-feedback");
  if (!el) return;

  el.textContent = text;
  el.classList.add("visible");

  if (achievementsFeedbackTimeout) clearTimeout(achievementsFeedbackTimeout);
  achievementsFeedbackTimeout = setTimeout(() => {
    el.classList.remove("visible");
  }, duration);
}

function getDiscoverSimpleDesc(lvl) {
  const info = MERGE_ITEMS[lvl - 1];
  return `Descubra o item de Nível ${lvl}: ${info.emoji} ${info.name}.`;
}

const TIERED_ACHIEVEMENTS = [
  {
    id: "discover",
    title: "Descobridor dos Sete Mares",
    icon: "⚓",
    getValue: () => maxDiscovered,
    tiers: MERGE_ITEMS.map((_, idx) => {
      const lvl = idx + 1;
      return {
        target: lvl,
        reward: lvl * DISCOVER_STEP_GEMS,
        getDesc: () => getDiscoverSimpleDesc(lvl)
      };
    })
  },
  {
    id: "rich_gems",
    title: "Sou rica!",
    icon: "💎",
    getValue: () => peakGems,
    tiers: [100, 1024, 2048, 3072, 4096].map((target, idx) => ({
      target,
      reward: (idx + 1) * 20,
      getDesc: () => `Acumule ${target} gemas ao mesmo tempo. (${Math.min(peakGems, target)}/${target})`
    }))
  },
  {
    id: "energy_spent",
    title: "Sem parar",
    icon: "⚡",
    getValue: () => energySpentCount,
    tiers: [25, 50, 75, 100].map((target, idx) => ({
      target,
      reward: 20 + idx * 10,
      getDesc: () => `Gastou ${target} de energia no total. (${Math.min(energySpentCount, target)}/${target})`
    }))
  },
  {
    id: "good_service",
    title: "Bom atendimento",
    icon: "🛎️",
    getValue: () => ordersDeliveredCount,
    tiers: [
      {
        target: 1,
        reward: 20,
        getDesc: () => `Entregou o pedido de 1 cliente. (${Math.min(ordersDeliveredCount, 1)}/1)`
      },
      {
        target: 5,
        reward: 40,
        getDesc: () => `Entregou pedidos para 5 clientes. (${Math.min(ordersDeliveredCount, 5)}/5)`
      },
      {
        target: 10,
        reward: 80,
        getDesc: () => `Entregou pedidos para 10 clientes. (${Math.min(ordersDeliveredCount, 10)}/10)`
      }
    ]
  },
  {
    id: "compulsive_spending",
    title: "Gastos compulsivos",
    icon: "🛍️",
    getValue: () => Math.round(fakeSpentBRL * 100),
    tiers: [
      {
        target: 11900,
        reward: 25,
        getDesc: () =>
          `Tá duro? Dorme! (${formatBRL(Math.min(fakeSpentBRL, 119))} / R$ 119,00)`
      },
      {
        target: 23800,
        reward: 50,
        getDesc: () =>
          `Ei, gastou só isso? Que mão de vaca. (${formatBRL(Math.min(fakeSpentBRL, 238))} / R$ 238,00)`
      },
      {
        target: 47600,
        reward: 100,
        getDesc: () =>
          `Calma aí, você precisa de tudo isso mesmo? (${formatBRL(Math.min(fakeSpentBRL, 476))} / R$ 476,00)`
      },
      {
        target: 95200,
        reward: 200,
        getDesc: () =>
          `Isso é considerado uma compulsão por compras? (${formatBRL(Math.min(fakeSpentBRL, 952))} / R$ 952,00)`
      },
      {
        target: 190400,
        reward: 400,
        getDesc: () =>
          `Talvez seja melhor tentar outro hobby. (${formatBRL(Math.min(fakeSpentBRL, 1904))} / R$ 1.904,00)`
      }
    ]
  }
];

const OTHER_ACHIEVEMENTS = [
  { id: "pinata_broken", title: "Piñata", desc: "Estourou a piñata de aniversário." },
  { id: "voucher_validated", title: "Voucher", desc: "Validou o vale-presente com a digital." },
  { id: "shop_unlocked", title: "Vitrine aberta", desc: "Liberou a lojinha no Nível 4." },
  { id: "shop_used", title: "Primeira compra", desc: "Usou a lojinha pela primeira vez." },
  { id: "vip_unlocked", title: "Membro VIP", desc: "Ativou o status VIP no Nível 10." },
  { id: "tomato_thrown", title: "Tomatudo!", desc: "Jogou um tomate em um cliente." },
  { id: "item_unfrozen", title: "Quebrando o gelo", desc: "Descongelou um item no tabuleiro." }
];

function getTieredCurrentStage(tierAch) {
  for (let idx = 0; idx < tierAch.tiers.length; idx++) {
    if (!claimedAchievements.has(`${tierAch.id}_${idx + 1}`)) {
      return idx + 1;
    }
  }
  return tierAch.tiers.length;
}

function isValidAchievementKey(id) {
  if (OTHER_ACHIEVEMENTS.some((item) => item.id === id)) return true;
  for (const tierAch of TIERED_ACHIEVEMENTS) {
    const prefix = `${tierAch.id}_`;
    if (id.startsWith(prefix)) {
      const stageNum = Number(id.slice(prefix.length));
      if (Number.isInteger(stageNum) && stageNum >= 1 && stageNum <= tierAch.tiers.length) {
        return true;
      }
    }
  }
  return false;
}

function getTotalAchievementsCount() {
  const tieredTotal = TIERED_ACHIEVEMENTS.reduce((sum, item) => sum + item.tiers.length, 0);
  return tieredTotal + OTHER_ACHIEVEMENTS.length;
}

function getUnclaimedCount() {
  let count = 0;

  for (const tierAch of TIERED_ACHIEVEMENTS) {
    const currentStage = getTieredCurrentStage(tierAch);
    const stageKey = `${tierAch.id}_${currentStage}`;
    if (completedAchievements.has(stageKey) && !claimedAchievements.has(stageKey)) {
      count += 1;
    }
  }

  for (const ach of OTHER_ACHIEVEMENTS) {
    if (completedAchievements.has(ach.id) && !claimedAchievements.has(ach.id)) {
      count += 1;
    }
  }

  return count;
}

function updateAchievementsBadge() {
  const badgeEl = document.getElementById("achievements-badge");
  if (!badgeEl) return;

  const unclaimedCount = getUnclaimedCount();
  badgeEl.textContent = unclaimedCount;
  badgeEl.classList.toggle("hidden", unclaimedCount === 0);
}

function unlockAchievement(id) {
  if (completedAchievements.has(id)) return;
  if (!isValidAchievementKey(id)) return;

  completedAchievements.add(id);
  updateAchievementsBadge();
  saveMergeState();
}

function claimTieredStage(tierAchId, stageNum) {
  const tierAch = TIERED_ACHIEVEMENTS.find((item) => item.id === tierAchId);
  if (!tierAch) return;

  const key = `${tierAch.id}_${stageNum}`;
  const tier = tierAch.tiers[stageNum - 1];
  if (!tier || !completedAchievements.has(key) || claimedAchievements.has(key)) return;

  claimedAchievements.add(key);
  gems += tier.reward;
  updateResourceHUD();
  updateAchievementsBadge();
  renderAchievementsModal();
  showAchievementsFeedback(
    `+${tier.reward} 💎 resgatados em "${tierAch.title}" (${stageNum}/${tierAch.tiers.length})!`
  );
}

function claimOtherAchievement(id) {
  if (!completedAchievements.has(id) || claimedAchievements.has(id)) return;
  const ach = OTHER_ACHIEVEMENTS.find((item) => item.id === id);
  if (!ach) return;

  claimedAchievements.add(id);
  gems += ACHIEVEMENT_REWARD_GEMS;
  updateResourceHUD();
  updateAchievementsBadge();
  renderAchievementsModal();
  showAchievementsFeedback(`🏆 "${ach.title}" resgatada! +${ACHIEVEMENT_REWARD_GEMS} 💎`);
}

function checkProgressAchievements() {
  peakGems = Math.max(peakGems, gems);

  if (isShopUnlocked()) unlockAchievement("shop_unlocked");
  if (hasVip) unlockAchievement("vip_unlocked");

  for (const tierAch of TIERED_ACHIEVEMENTS) {
    const currentValue = tierAch.getValue();
    tierAch.tiers.forEach((tier, idx) => {
      if (currentValue >= tier.target) {
        unlockAchievement(`${tierAch.id}_${idx + 1}`);
      }
    });
  }
}

function renderAchievementsModal() {
  const listEl = document.getElementById("achievements-list");
  const titleEl = document.getElementById("achievements-title");
  if (!listEl || !titleEl) return;

  checkProgressAchievements();
  titleEl.textContent = `Conquistas (${claimedAchievements.size}/${getTotalAchievementsCount()})`;
  listEl.innerHTML = "";

  const cardsToRender = [];

  // 1) Conquistas com etapas
  TIERED_ACHIEVEMENTS.forEach((tierAch) => {
    const totalStages = tierAch.tiers.length;
    const stage = getTieredCurrentStage(tierAch);
    const stageKey = `${tierAch.id}_${stage}`;
    const allClaimed = Array.from({ length: totalStages }, (_, i) =>
      claimedAchievements.has(`${tierAch.id}_${i + 1}`)
    ).every(Boolean);

    const tier = tierAch.tiers[stage - 1];
    const stageUnlocked = completedAchievements.has(stageKey);
    const stageClaimable = stageUnlocked && !claimedAchievements.has(stageKey) && !allClaimed;

    const statusIcon = allClaimed ? "✅ " : stageClaimable ? "🎁 " : `${tierAch.icon} `;
    const actionHtml = stageClaimable
      ? `<button class="btn-claim-achievement" type="button">Resgatar +${tier.reward} 💎</button>`
      : allClaimed
        ? `<span class="achievement-reward claimed-tag">Concluído</span>`
        : `<span class="achievement-reward">+${tier.reward} 💎</span>`;

    const row = document.createElement("div");
    row.className = `achievement-item ${
      stageClaimable ? "claimable" : allClaimed ? "unlocked" : "locked"
    }`;
    row.innerHTML = `
      <div>
        <strong>${statusIcon}${tierAch.title} (${stage}/${totalStages})</strong>
        <small>${tier.getDesc()}</small>
      </div>
      ${actionHtml}
    `;

    if (stageClaimable) {
      row.querySelector(".btn-claim-achievement").addEventListener("click", () => {
        claimTieredStage(tierAch.id, stage);
      });
    }

    cardsToRender.push({
      priority: stageClaimable ? 0 : allClaimed ? 2 : 1,
      el: row
    });
  });

  // 2) Conquistas únicas
  OTHER_ACHIEVEMENTS.forEach((ach) => {
    const isCompleted = completedAchievements.has(ach.id);
    const isClaimed = claimedAchievements.has(ach.id);
    const isClaimable = isCompleted && !isClaimed;

    const row = document.createElement("div");
    row.className = `achievement-item ${isClaimable ? "claimable" : isClaimed ? "unlocked" : "locked"}`;

    const actionHtml = isClaimable
      ? `<button class="btn-claim-achievement" type="button">Resgatar +${ACHIEVEMENT_REWARD_GEMS} 💎</button>`
      : isClaimed
        ? `<span class="achievement-reward claimed-tag">Resgatado</span>`
        : `<span class="achievement-reward">+${ACHIEVEMENT_REWARD_GEMS} 💎</span>`;

    row.innerHTML = `
      <div>
        <strong>${isClaimed ? "✅ " : isClaimable ? "🎁 " : "🔒 "}${ach.title}</strong>
        <small>${ach.desc}</small>
      </div>
      ${actionHtml}
    `;

    if (isClaimable) {
      row.querySelector(".btn-claim-achievement").addEventListener("click", () => {
        claimOtherAchievement(ach.id);
      });
    }

    cardsToRender.push({
      priority: isClaimable ? 0 : isClaimed ? 2 : 1,
      el: row
    });
  });

  cardsToRender.sort((a, b) => a.priority - b.priority);
  cardsToRender.forEach((item) => listEl.appendChild(item.el));
}

// NPCs
let npcOrders = [null, null];
let npcSwapReadyAt = [0, 0];
let npcSpawnDueAt = [0, 0];
let npcSpawnTimers = [null, null];
let npcSlotWrappers = [];
let activeNpcModalContext = null;

// Estado otimizado de arraste
let dragSourceIndex = null;
let dragGhost = null;
let dragStartX = 0;
let dragStartY = 0;
let isDraggingItem = false;
let cachedCellRects = [];
let highlightedCellIdx = null;
let dragRafId = null;
let latestPointerX = 0;
let latestPointerY = 0;

let tipTimeoutId = null;

const mergeBoardEl = document.getElementById("merge-board");
const mergeChainEl = document.getElementById("merge-chain");
const mergeDiscoveredEl = document.getElementById("merge-discovered");
const btnVipBadgeEl = document.getElementById("btn-vip-badge");
const btnResetMerge = document.getElementById("btn-reset-merge");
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

const btnBuyChest = document.getElementById("btn-buy-chest");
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

const shopModal = document.getElementById("shop-modal");
const shopCatalogView = document.getElementById("shop-catalog-view");
const shopCheckoutView = document.getElementById("shop-checkout-view");
const checkoutActionArea = document.getElementById("checkout-action-area");
const checkoutSuccessArea = document.getElementById("checkout-success-area");
const btnConfirmFakePay = document.getElementById("btn-confirm-fake-pay");

const npcModalEl = document.getElementById("npc-modal");
const npcDialogCardEl = document.getElementById("npc-dialog-card");
const npcDialogIconEl = document.getElementById("npc-dialog-icon");
const npcDialogTitleEl = document.getElementById("npc-dialog-title");
const npcDialogDescEl = document.getElementById("npc-dialog-desc");
const npcDialogActionsEl = document.getElementById("npc-dialog-actions");
const btnCloseNpcModal = document.getElementById("btn-close-npc-modal");

const achievementsModalEl = document.getElementById("achievements-modal");
const btnOpenAchievements = document.getElementById("btn-open-achievements");
const btnCloseAchievements = document.getElementById("btn-close-achievements");

const endgameScreenEl = document.getElementById("endgame-screen");
const endgameStickersWallEl = document.getElementById("endgame-stickers-wall");
const btnEndgameContinue = document.getElementById("btn-endgame-continue");

function saveMergeState() {
  if (!isMergeInitialized) return;

  try {
    const payload = {
      version: 1,
      savedAt: Date.now(),
      board: board.map((cell) => {
        if (!cell) return null;
        if (cell.type === "generator") return { type: "generator" };
        if (cell.type === "crate") {
          return {
            type: "crate",
            hp: Number(cell.hp) || 1,
            hiddenLevel: Number(cell.hiddenLevel) || 1
          };
        }
        if (cell.type === "item") {
          return {
            type: "item",
            level: Number(cell.level) || 1,
            frozen: Boolean(cell.frozen)
          };
        }
        return null;
      }),
      maxDiscovered,
      energy,
      energyGemCost,
      adsWatchedCount,
      adCooldownReadyAt,
      adSkipGemCost,
      generatorLevel,
      chestGemCost,
      chestsPurchased,
      gems,
      fakeSpentBRL,
      hasVip,
      level10PromptShown,
      whalePurchases,
      whaleBonusGems,
      whaleOfferCycles,
      gemSpendActionsSincePromo,
      lastPromoAt,
      completedAchievements: Array.from(completedAchievements),
      claimedAchievements: Array.from(claimedAchievements),
      energySpentCount,
      ordersDeliveredCount,
      peakGems,
      npcOrders: npcOrders.map((o) =>
        o
          ? {
              id: o.id,
              level: o.level,
              rewardType: o.rewardType,
              isHotOrder: Boolean(o.isHotOrder),
              rewardAmount: o.rewardAmount,
              avatarIdx: o.avatarIdx
            }
          : null
      ),
      npcSwapReadyAt: [...npcSwapReadyAt],
      npcSpawnDueAt: [...npcSpawnDueAt]
    };

    localStorage.setItem(MERGE_SAVE_KEY, JSON.stringify(payload));
  } catch (_) {
  }
}

function loadSavedMergeState() {
  try {
    const raw = localStorage.getItem(MERGE_SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.board) || data.board.length !== BOARD_SIZE) {
      return null;
    }
    return data;
  } catch (_) {
    return null;
  }
}

function syncModalOpenState() {
  const anyModalOpen =
    !shopModal.classList.contains("hidden") ||
    !npcModalEl.classList.contains("hidden") ||
    (achievementsModalEl && !achievementsModalEl.classList.contains("hidden")) ||
    (endgameScreenEl && !endgameScreenEl.classList.contains("hidden"));

  const isEnergyModalOpen =
    !npcModalEl.classList.contains("hidden") &&
    (activeNpcModalContext?.type === "out-of-energy" ||
      activeNpcModalContext?.type === "out-of-energy-ad");

  if (anyModalOpen) {
    cleanupDragState(false);
  }

  screenMerge.classList.toggle("modal-open", anyModalOpen);
  screenMerge.classList.toggle("energy-modal-open", isEnergyModalOpen);
}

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
  if (!mergeTipEl) return;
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

  if (level >= 1 && level <= MERGE_ITEMS.length) {
    unlockAchievement(`discover_${level}`);
  }

  if (level > maxDiscovered) {
    maxDiscovered = level;
    gems += 3;
    renderMergeChain();

    const unlockedItem = MERGE_ITEMS[level - 1];
    let extraNote = "";
    if (level === SHOP_UNLOCK_LEVEL) {
      extraNote = " • 🛒 Lojinha liberada!";
    } else if (level === GEN_UPGRADE_2_UNLOCK_LEVEL) {
      extraNote = " • 🎁 Melhoria Caixa Nv.2 liberada!";
    } else if (level === GEN_UPGRADE_3_UNLOCK_LEVEL) {
      extraNote = " • 🎁 Melhoria Caixa Nv.3 liberada!";
    } else if (level === CHEST_UNLOCK_LEVEL) {
      extraNote = " • 🧰 Baú Misterioso e Caixa Nv.4 liberados!";
    } else if (level === GEN_UPGRADE_5_UNLOCK_LEVEL) {
      extraNote = " • 🎁 Melhoria Máxima da Caixa liberada!";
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
    const promoMsg = `✨ Poucão de Gemas entrou em oferta especial (+${whaleBonusGems} 💎)!`;
    if (!shopModal.classList.contains("hidden")) {
      showShopFeedback(promoMsg, 4200);
    } else {
      showMergeTip(promoMsg, 4200);
    }
  }
}

// Progressão do Baú Misterioso
function getChestTierConfig(purchases) {
  if (purchases < 2) {
    return { min: 1, max: 3, weights: [0.5, 0.35, 0.15], label: "Nv.1 a Nv.3" };
  }
  if (purchases < 4) {
    return { min: 2, max: 4, weights: [0.45, 0.38, 0.17], label: "Nv.2 a Nv.4" };
  }
  if (purchases < 6) {
    return { min: 2, max: 5, weights: [0.35, 0.35, 0.2, 0.1], label: "Nv.2 a Nv.5" };
  }
  return {
    min: 3,
    max: 6,
    weights: [0.32, 0.34, 0.22, 0.12],
    label: "Nv.3 a Nv.6"
  };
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

  if (btnResetMerge) {
    btnResetMerge.classList.toggle("hidden", maxDiscovered < MERGE_ITEMS.length);
  }

  btnOpenShop.textContent = shopUnlocked ? "🛒 Loja" : "🔒 Loja";
  btnOpenShop.classList.toggle("locked-shop-btn", !shopUnlocked);
  btnEnergyPill.classList.toggle("locked-pill", !shopUnlocked);
  btnGemsPill.classList.toggle("locked-pill", !shopUnlocked);

  energyItemTitleEl.textContent = `+${energyGain} Energia`;
  energyItemSubEl.textContent = hasVip
    ? "+5 por compra (máx. 50 💎)\nDobro 👑"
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
    descEl.textContent = hasVip ? `${baseDesc}\n+20% 👑` : baseDesc;

    if (packId === "whale") {
      if (whaleBonusGems > 0) {
        const promoTotal = getPackTotalGems(baseGems + whaleBonusGems);
        btnWhalePack.classList.add("has-bonus");
        whalePackTitleEl.textContent = `${shopTitle} (+${whaleBonusGems})`;
        whaleBonusPillEl.textContent = `✨ +${whaleBonusGems} OFERTA`;
        whaleBonusPillEl.classList.remove("hidden");
        descEl.textContent = hasVip
          ? `${baseDesc} (total ${promoTotal} 💎)\n+20% 👑`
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

  checkProgressAchievements();
  updateAchievementsBadge();
  document.getElementById("shop-gems-display").textContent = gems;
  document.getElementById("fake-spent-display").textContent = fakeSpentBRL.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });

  saveMergeState();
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
  npcSlotWrappers = [0, 1].map(() => {
    const wrap = document.createElement("div");
    wrap.className = "npc-slot-wrap";
    npcOrdersRowEl.appendChild(wrap);
    return wrap;
  });
}

function renderNpcSlot(slotIdx, animateEnter = false) {
  if (isCollapsing) return;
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
      <button class="btn-swap-order ${onCooldown ? "on-cooldown" : ""}" type="button" aria-label="Jogar tomate">
        ${onCooldown ? `⏳ ${formatSecondsMMSS(remainingMs)}` : "🍅"}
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
      swapBtn.textContent = "🍅";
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

  if (
    activeNpcModalContext &&
    activeNpcModalContext.type === "out-of-energy" &&
    !npcModalEl.classList.contains("hidden")
  ) {
    const adTimerSpan = document.getElementById("energy-ad-cooldown-timer");
    if (adTimerSpan) {
      const rem = adCooldownReadyAt - now;
      if (rem > 0) {
        adTimerSpan.textContent = formatSecondsMMSS(rem);
      } else {
        openOutOfEnergyModal();
      }
    }
  }
}, 1000);

function spawnNpcInSlot(slotIdx, forcedSpec = null, forcedAvatar = null, excludeAvatar = null) {
  if (isCollapsing) return;
  if (npcSpawnTimers[slotIdx]) {
    clearTimeout(npcSpawnTimers[slotIdx]);
    npcSpawnTimers[slotIdx] = null;
  }
  npcSpawnDueAt[slotIdx] = 0;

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
  saveMergeState();
}

function scheduleNpcSpawn(slotIdx, delayMs) {
  if (isCollapsing) return;
  if (npcSpawnTimers[slotIdx]) {
    clearTimeout(npcSpawnTimers[slotIdx]);
  }
  npcSpawnDueAt[slotIdx] = Date.now() + delayMs;
  saveMergeState();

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

  ordersDeliveredCount++;

  if (order.rewardType === "energy") {
    energy += order.rewardAmount;
    showMergeTip(`Pedido entregue! +${order.rewardAmount} ⚡ recebidos!`);
  } else {
    gems += order.rewardAmount;
    showMergeTip(`Pedido entregue! +${order.rewardAmount} 💎 recebidas!`);
  }
  updateResourceHUD();

  vibrateSafely(45);
  confetti({ particleCount: 45, spread: 55, origin: { y: 0.82 } });

  npcOrders[slotIdx] = null;
  saveMergeState();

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

// Pop-ups de NPC, VIP, Info, Reset, Energia e Pergunta do Nível 10
let fakeAdInterval = null;

const FAKE_AD_MESSAGES = [
  "É de extrema importância e vital que você beba água e faça carinho num gatinho.",
  "Assine hoje o curso de como não gastar dinheiro em joguinhos.",
  "Compras compulsivas? Assista anúncios ou faça o seu próprio jogo.",
  "Você já parou para pensar? Pois eu estou sempre pensando em você.",
  "Há muitos cachorros por ai e isso não é sobre animais. Por isso eu sou um gatinho. Miau.",
  "Você nasceu no dia 16 de dezembro? Então esse anúncio é para você! Feliz aniversário 🎉"
];

function closeNpcModal() {
  if (fakeAdInterval) {
    clearInterval(fakeAdInterval);
    fakeAdInterval = null;
  }
  npcModalEl.classList.add("hidden");
  npcDialogCardEl.classList.remove("level10-card");
  const strayNoBtn = document.getElementById("btn-lvl10-no");
  if (strayNoBtn) strayNoBtn.remove();
  btnCloseNpcModal.classList.remove("hidden");
  activeNpcModalContext = null;
  syncModalOpenState();
}

btnCloseNpcModal.addEventListener("click", closeNpcModal);
npcModalEl.addEventListener("click", (e) => {
  if (
    e.target === npcModalEl &&
    activeNpcModalContext?.type !== "level10" &&
    activeNpcModalContext?.type !== "out-of-energy-ad"
  ) {
    closeNpcModal();
  }
});

function startEnergyFakeAd(coffeeGain) {
  activeNpcModalContext = { type: "out-of-energy-ad" };
  btnCloseNpcModal.classList.add("hidden");
  syncModalOpenState();

  const adText = FAKE_AD_MESSAGES[Math.floor(Math.random() * FAKE_AD_MESSAGES.length)];
  let secondsLeft = 8;

  npcDialogIconEl.textContent = "📺";
  npcDialogTitleEl.textContent = "Propaganda Patrocinada";
  npcDialogDescEl.innerHTML = `
    ${adText}<br><small style="opacity:0.8;">Recompensa liberada em <strong id="fake-ad-timer">${secondsLeft}s</strong>...</small>
  `;
  npcDialogActionsEl.innerHTML = `
    <div class="fake-ad-bar-wrap">
      <div id="fake-ad-bar-fill" class="fake-ad-bar-fill"></div>
    </div>
  `;

  requestAnimationFrame(() => {
    const fillEl = document.getElementById("fake-ad-bar-fill");
    if (fillEl) fillEl.style.width = "100%";
  });

  fakeAdInterval = setInterval(() => {
    secondsLeft--;
    const timerEl = document.getElementById("fake-ad-timer");
    if (timerEl && secondsLeft > 0) {
      timerEl.textContent = `${secondsLeft}s`;
      return;
    }

    clearInterval(fakeAdInterval);
    fakeAdInterval = null;

    adsWatchedCount++;
    adCooldownReadyAt = Date.now() + AD_COOLDOWN_MS;
    adSkipGemCost = Math.min(
      AD_SKIP_MAX_COST,
      AD_SKIP_BASE_COST + Math.max(0, adsWatchedCount - 1) * AD_SKIP_STEP_COST
    );

    energy += coffeeGain;
    updateResourceHUD();
    vibrateSafely(35);
    closeNpcModal();
    showMergeTip(`☕ Café tomado! +${coffeeGain} ⚡ de energia!`, 3500);
  }, 1000);
}

function openOutOfEnergyModal() {
  const shopUnlocked = isShopUnlocked();
  const coffeeGain = 5;
  const remainingMs = Math.max(0, adCooldownReadyAt - Date.now());
  const onCooldown = remainingMs > 0;

  activeNpcModalContext = { type: "out-of-energy" };
  btnCloseNpcModal.classList.remove("hidden");

  npcDialogIconEl.textContent = "🪫";
  npcDialogTitleEl.textContent = "Sua energia esgotou!";

  if (!onCooldown) {
    npcDialogDescEl.innerHTML =
      "Você pode recarregar na lojinha a qualquer momento usando suas gemas ou aceitar um café por conta da casa.<br><br>O café vem com gostinho de propaganda.";

    npcDialogActionsEl.innerHTML = `
      <button id="btn-watch-fake-ad" class="btn-primary" type="button">
        ☕ Eu quero café! (+${coffeeGain}⚡)
      </button>
      <button id="btn-energy-go-shop" class="btn-secondary-modal" type="button">
        ${shopUnlocked ? "🛒 Comprar na Lojinha" : `🔒 Lojinha (Libera no Nv.${SHOP_UNLOCK_LEVEL})`}
      </button>
    `;

    document.getElementById("btn-watch-fake-ad").addEventListener("click", () => {
      startEnergyFakeAd(coffeeGain);
    });
  } else {
    npcDialogDescEl.innerHTML =
      `A cafeteira está preparando o próximo café. Aguarde <strong id="energy-ad-cooldown-timer">${formatSecondsMMSS(remainingMs)}</strong> ou pule a espera para assistir agora.`;

    npcDialogActionsEl.innerHTML = `
      <button id="btn-skip-ad-cooldown" class="btn-primary" type="button">
        ⏩ Pular Espera (${adSkipGemCost} 💎)
      </button>
      <button id="btn-energy-go-shop" class="btn-secondary-modal" type="button">
        ${shopUnlocked ? "🛒 Comprar na Lojinha" : `🔒 Lojinha (Libera no Nv.${SHOP_UNLOCK_LEVEL})`}
      </button>
    `;

    const skipAdBtn = document.getElementById("btn-skip-ad-cooldown");
    skipAdBtn.addEventListener("click", () => {
      if (gems < adSkipGemCost) {
        showMergeTip(
          shopUnlocked
            ? `Precisa de ${adSkipGemCost} 💎! Visite a lojinha 🛒 para pegar mais.`
            : `Precisa de ${adSkipGemCost} 💎! A lojinha libera no Nível ${SHOP_UNLOCK_LEVEL}.`
        );
        shakeElement(skipAdBtn);
        return;
      }

      gems -= adSkipGemCost;
      adCooldownReadyAt = 0;
      updateResourceHUD();
      recordGemSpend();
      vibrateSafely(25);
      startEnergyFakeAd(coffeeGain);
    });
  }

  document.getElementById("btn-energy-go-shop").addEventListener("click", () => {
    if (!shopUnlocked) {
      showMergeTip(`🔒 A lojinha libera no Nível ${SHOP_UNLOCK_LEVEL} (atual: Nv.${maxDiscovered}).`);
      shakeElement(document.getElementById("btn-energy-go-shop"));
      return;
    }
    closeNpcModal();
    openShopModal();
  });

  npcModalEl.classList.remove("hidden");
  syncModalOpenState();
}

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
  syncModalOpenState();
}

btnVipBadgeEl.addEventListener("click", openVipInfoModal);

function openResetBoardModal() {
  activeNpcModalContext = { type: "reset-board" };
  npcDialogIconEl.textContent = "↺";
  npcDialogTitleEl.textContent = "Reiniciar Tabuleiro?";
  npcDialogDescEl.innerHTML =
    "Isso vai zerar o tabuleiro, gemas, energia, loja e conquistas do jogo para começar uma nova partida do início.";

  npcDialogActionsEl.innerHTML = `
    <button id="btn-confirm-reset-board" class="btn-primary" type="button">
      Reiniciar Agora ↺
    </button>
  `;

  document.getElementById("btn-confirm-reset-board").addEventListener("click", () => {
    closeNpcModal();
    resetMergeGame();
  });

  npcModalEl.classList.remove("hidden");
  syncModalOpenState();
}

if (btnResetMerge) {
  btnResetMerge.addEventListener("click", openResetBoardModal);
}

// Pop-up do Nível 10: fuga para fora do card, cadeado abrindo em 3 cliques e explosão negativa
function openLevel10QuestionModal() {
  level10PromptShown = true;
  saveMergeState();
  closeShopModal();
  closeAchievementsModal();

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
      vibrateSafely(25);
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
      vibrateSafely(35);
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

    vibrateSafely([30, 25, 45]);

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
      `+${VIP_REWARD_GEMS} 💎 e 👑 VIP ativado!`,
      5500
    );
  });

  npcModalEl.classList.remove("hidden");
  syncModalOpenState();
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
      `Evolui nos custos <strong>40 💎</strong> (Nv.${GEN_UPGRADE_2_UNLOCK_LEVEL}), <strong>110 💎</strong> (Nv.${GEN_UPGRADE_3_UNLOCK_LEVEL}), <strong>240 💎</strong> (Nv.${GEN_UPGRADE_4_UNLOCK_LEVEL}) e <strong>450 💎</strong> (Nv.${GEN_UPGRADE_5_UNLOCK_LEVEL}). No máximo, gera até o <strong>Nível 7</strong>.`;
  } else if (key === "chest") {
    const cfg = getChestTierConfig(chestsPurchased);
    npcDialogIconEl.textContent = "🧰";
    npcDialogTitleEl.textContent = "Baú Misterioso";
    npcDialogDescEl.innerHTML =
      `Libera no <strong>Nível ${CHEST_UNLOCK_LEVEL}</strong>. Começa em <strong>${CHEST_BASE_COST} 💎</strong> (+${CHEST_STEP_COST} 💎 até <strong>${CHEST_MAX_COST} 💎</strong>) e evolui aos poucos (<strong>${cfg.label}</strong>, chegando até <strong>Nv.3 a Nv.6</strong>).`;
  }

  npcModalEl.classList.remove("hidden");
  syncModalOpenState();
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
  syncModalOpenState();
}

function throwTomatoAtNpc(slotIdx) {
  const order = npcOrders[slotIdx];
  if (!order || order.isBeingSplatted) return;

  order.isBeingSplatted = true;
  const oldAvatarIdx = order.avatarIdx;
  const oldLevel = order.level;

  gems -= SWAP_ORDER_COST;
  npcSwapReadyAt[slotIdx] = Date.now() + SWAP_COOLDOWN_MS;
  unlockAchievement("tomato_thrown");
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
    if (isCollapsing || npcOrders[slotIdx] !== order) return;

    const currentAvatarWrap = npcSlotWrappers[slotIdx]?.querySelector(".npc-avatar-wrap");
    if (currentAvatarWrap) {
      currentAvatarWrap.classList.add("hit-recoil");
      const splat = document.createElement("div");
      splat.className = "tomato-splat";
      splat.innerHTML = `<span class="splat-blob"></span><span class="splat-tomato">🍅</span>`;
      currentAvatarWrap.appendChild(splat);
    }

    showMergeTip("🍅 Ploft!");

    setTimeout(() => {
      if (isCollapsing || npcOrders[slotIdx] !== order) return;
      const slotEl = npcSlotWrappers[slotIdx]?.querySelector(".npc-slot");
      if (slotEl) {
        slotEl.classList.add("npc-leave");
      }

      setTimeout(() => {
        if (isCollapsing || npcOrders[slotIdx] !== order) return;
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
      vibrateSafely(35);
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
        swapBtn.textContent = "🍅";
      }

      closeNpcModal();
      showMergeTip("⏳ Tempo pulado! Tomate pronto para uso 🍅");
    });
  }

  npcModalEl.classList.remove("hidden");
  syncModalOpenState();
}

function buildInitialBoard() {
  const initialBoard = Array(BOARD_SIZE).fill(null);

  initialBoard[GENERATOR_INDEX] = { type: "generator" };

  // Centro livre
  initialBoard[8] = { type: "item", level: 1, frozen: false };
  initialBoard[9] = { type: "item", level: 1, frozen: false };

  // Itens congelados
  initialBoard[1] = { type: "item", level: 1, frozen: true };
  initialBoard[10] = { type: "item", level: 2, frozen: true };
  initialBoard[19] = { type: "item", level: 1, frozen: true };
  initialBoard[22] = { type: "item", level: 2, frozen: true };
  initialBoard[26] = { type: "item", level: 3, frozen: true };

  // Caixas abertas
  initialBoard[2] = { type: "crate", hp: 1, hiddenLevel: 1 };
  initialBoard[6] = { type: "crate", hp: 1, hiddenLevel: 2 };
  initialBoard[16] = { type: "crate", hp: 1, hiddenLevel: 1 };
  initialBoard[25] = { type: "crate", hp: 1, hiddenLevel: 2 };
  initialBoard[27] = { type: "crate", hp: 1, hiddenLevel: 1 };
  initialBoard[28] = { type: "crate", hp: 1, hiddenLevel: 3 };

  // Caixas fechadas
  initialBoard[3] = { type: "crate", hp: 2, hiddenLevel: 2 };
  initialBoard[4] = { type: "crate", hp: 2, hiddenLevel: 1 };
  initialBoard[5] = { type: "crate", hp: 2, hiddenLevel: 3 };
  initialBoard[11] = { type: "crate", hp: 2, hiddenLevel: 2 };
  initialBoard[12] = { type: "crate", hp: 2, hiddenLevel: 1 };
  initialBoard[17] = { type: "crate", hp: 2, hiddenLevel: 2 };
  initialBoard[18] = { type: "crate", hp: 2, hiddenLevel: 3 };
  initialBoard[23] = { type: "crate", hp: 2, hiddenLevel: 2 };
  initialBoard[24] = { type: "crate", hp: 2, hiddenLevel: 1 };
  initialBoard[29] = { type: "crate", hp: 2, hiddenLevel: 3 };
  initialBoard[30] = { type: "crate", hp: 2, hiddenLevel: 2 };
  initialBoard[31] = { type: "crate", hp: 2, hiddenLevel: 1 };
  initialBoard[32] = { type: "crate", hp: 2, hiddenLevel: 2 };
  initialBoard[33] = { type: "crate", hp: 2, hiddenLevel: 3 };
  initialBoard[34] = { type: "crate", hp: 2, hiddenLevel: 2 };
  initialBoard[35] = { type: "crate", hp: 2, hiddenLevel: 4 };

  return initialBoard;
}

function resetMergeGame() {
  restoreAfterCollapse();
  cleanupDragState(false);

  npcSpawnTimers.forEach((timerId, idx) => {
    if (timerId) clearTimeout(timerId);
    npcSpawnTimers[idx] = null;
  });

  try {
    localStorage.removeItem(MERGE_SAVE_KEY);
  } catch (_) {
  }

  board = buildInitialBoard();
  maxDiscovered = 1;
  selectedIndex = null;

  energy = 25;
  energyGemCost = ENERGY_BASE_COST;
  adsWatchedCount = 0;
  adCooldownReadyAt = 0;
  adSkipGemCost = AD_SKIP_BASE_COST;
  generatorLevel = 1;
  chestGemCost = CHEST_BASE_COST;
  chestsPurchased = 0;
  gems = 15;
  fakeSpentBRL = 0;
  pendingPack = null;

  hasVip = false;
  level10PromptShown = false;

  whalePurchases = 0;
  whaleBonusGems = 0;
  whaleOfferCycles = 0;
  gemSpendActionsSincePromo = 0;
  lastPromoAt = 0;

  completedAchievements = new Set();
  claimedAchievements = new Set();
  energySpentCount = 0;
  ordersDeliveredCount = 0;
  peakGems = gems;

  npcOrders = [null, null];
  npcSwapReadyAt = [0, 0];
  npcSpawnDueAt = [0, 0];
  debugTargetLevel = 1;

  isMergeInitialized = true;
  unlockAchievement("discover_1");
  unlockAchievement("pinata_broken");
  unlockAchievement("voucher_validated");
  updateResourceHUD();
  renderMergeChain();

  setupNpcSlots();
  renderNpcSlot(0, false);
  renderNpcSlot(1, false);
  spawnNpcInSlot(0, { level: 2, rewardType: "gems", isHotOrder: false, rewardAmount: 7 }, 0);
  scheduleNpcSpawn(1, 5000);

  renderMergeBoard();
  saveMergeState();
  showMergeTip("🔄 Tabuleiro reiniciado! Boa partida!", 4000);
}

function initMergeGame() {
  const saved = loadSavedMergeState();

  if (saved) {
    board = saved.board.map((cell, idx) => {
      if (idx === GENERATOR_INDEX) return { type: "generator" };
      if (!cell) return null;
      if (cell.type === "crate") {
        return {
          type: "crate",
          hp: Math.max(1, Math.min(2, Number(cell.hp) || 1)),
          hiddenLevel: Math.max(1, Math.min(MERGE_ITEMS.length, Number(cell.hiddenLevel) || 1))
        };
      }
      if (cell.type === "item") {
        return {
          type: "item",
          level: Math.max(1, Math.min(MERGE_ITEMS.length, Number(cell.level) || 1)),
          frozen: Boolean(cell.frozen)
        };
      }
      return null;
    });

    maxDiscovered = Math.max(1, Math.min(MERGE_ITEMS.length, Number(saved.maxDiscovered) || 1));
    energyGemCost = Math.max(ENERGY_BASE_COST, Number(saved.energyGemCost) || ENERGY_BASE_COST);
    adsWatchedCount = Math.max(0, Number(saved.adsWatchedCount) || 0);
    adCooldownReadyAt = Math.max(0, Number(saved.adCooldownReadyAt) || 0);
    adSkipGemCost = Math.min(
      AD_SKIP_MAX_COST,
      Math.max(AD_SKIP_BASE_COST, Number(saved.adSkipGemCost) || AD_SKIP_BASE_COST)
    );
    generatorLevel = Math.max(1, Math.min(5, Number(saved.generatorLevel) || 1));
    chestGemCost = Math.max(CHEST_BASE_COST, Number(saved.chestGemCost) || CHEST_BASE_COST);
    chestsPurchased = Math.max(0, Number(saved.chestsPurchased) || 0);
    gems = Math.max(0, Number(saved.gems ?? 15) || 0);
    fakeSpentBRL = Math.max(0, Number(saved.fakeSpentBRL) || 0);
    hasVip = Boolean(saved.hasVip);
    level10PromptShown = Boolean(saved.level10PromptShown);

    whalePurchases = Math.max(0, Number(saved.whalePurchases) || 0);
    whaleBonusGems = Math.max(0, Number(saved.whaleBonusGems) || 0);
    whaleOfferCycles = Math.max(0, Number(saved.whaleOfferCycles) || 0);
    gemSpendActionsSincePromo = Math.max(0, Number(saved.gemSpendActionsSincePromo) || 0);
    lastPromoAt = Math.max(0, Number(saved.lastPromoAt) || 0);

    completedAchievements = new Set(
      Array.isArray(saved.completedAchievements) ? saved.completedAchievements.filter(isValidAchievementKey) : []
    );
    claimedAchievements = new Set(
      Array.isArray(saved.claimedAchievements) ? saved.claimedAchievements.filter(isValidAchievementKey) : []
    );
    energySpentCount = Math.max(0, Number(saved.energySpentCount) || 0);
    ordersDeliveredCount = Math.max(0, Number(saved.ordersDeliveredCount) || 0);
    peakGems = Math.max(gems, Number(saved.peakGems) || gems);

    // Regenera energia offline caso estivesse abaixo do máximo
    const savedEnergy = Math.max(0, Number(saved.energy ?? 25) || 0);
    if (savedEnergy < MAX_ENERGY && saved.savedAt) {
      const elapsedMs = Math.max(0, Date.now() - Number(saved.savedAt));
      const recovered = Math.floor(elapsedMs / 20000);
      energy = Math.min(MAX_ENERGY, savedEnergy + recovered);
    } else {
      energy = savedEnergy;
    }

    selectedIndex = null;
    isMergeInitialized = true;
    unlockAchievement("discover_1");
    unlockAchievement("pinata_broken");
    unlockAchievement("voucher_validated");
    updateResourceHUD();
    renderMergeChain();

    setupNpcSlots();
    npcOrders = [0, 1].map((idx) => {
      const o = Array.isArray(saved.npcOrders) ? saved.npcOrders[idx] : null;
      if (!o) return null;
      return {
        id: idx,
        level: Math.max(1, Math.min(MERGE_ITEMS.length, Number(o.level) || 2)),
        rewardType: o.rewardType === "energy" ? "energy" : "gems",
        isHotOrder: Boolean(o.isHotOrder),
        rewardAmount: Math.max(1, Number(o.rewardAmount) || 7),
        avatarIdx: Math.max(0, Math.min(NPC_AVATARS.length - 1, Number(o.avatarIdx) || 0)),
        isBeingSplatted: false
      };
    });
    npcSwapReadyAt = [0, 1].map((idx) =>
      Array.isArray(saved.npcSwapReadyAt) ? Math.max(0, Number(saved.npcSwapReadyAt[idx]) || 0) : 0
    );
    npcSpawnDueAt = [0, 1].map((idx) =>
      Array.isArray(saved.npcSpawnDueAt) ? Math.max(0, Number(saved.npcSpawnDueAt[idx]) || 0) : 0
    );

    [0, 1].forEach((slotIdx) => {
      if (npcOrders[slotIdx]) {
        renderNpcSlot(slotIdx, false);
      } else if (npcSpawnDueAt[slotIdx] > 0) {
        const remaining = npcSpawnDueAt[slotIdx] - Date.now();
        if (remaining <= 0) {
          spawnNpcInSlot(slotIdx);
        } else {
          renderNpcSlot(slotIdx, false);
          scheduleNpcSpawn(slotIdx, remaining);
        }
      } else {
        renderNpcSlot(slotIdx, false);
      }
    });

    renderMergeBoard();
    saveMergeState();
    showMergeTip("Progresso restaurado! Continue de onde parou ✨", 3500);
    return;
  }

  board = buildInitialBoard();

  selectedIndex = null;
  isMergeInitialized = true;
  unlockAchievement("discover_1");
  unlockAchievement("pinata_broken");
  unlockAchievement("voucher_validated");
  updateResourceHUD();
  renderMergeChain();

  setupNpcSlots();
  npcOrders = [null, null];
  npcSwapReadyAt = [0, 0];
  npcSpawnDueAt = [0, 0];
  renderNpcSlot(0, false);
  renderNpcSlot(1, false);
  spawnNpcInSlot(0, { level: 2, rewardType: "gems", isHotOrder: false, rewardAmount: 7 }, 0);
  scheduleNpcSpawn(1, 5000);

  renderMergeBoard();
  saveMergeState();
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

function createBoardCellElement(cell, idx) {
  const cellEl = document.createElement("div");
  cellEl.className = "merge-cell";
  cellEl.dataset.index = idx;
  cellEl.style.touchAction = "none";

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
    cellEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      handleGeneratorTap();
    });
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
    itemEl.style.touchAction = "none";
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
    if (cell && cell.type === "item" && !cell.frozen) return;

    if (selectedIndex !== null && selectedIndex !== idx) {
      attemptMoveOrMerge(selectedIndex, idx);
      selectedIndex = null;
      renderMergeBoard();
    } else if (cell && cell.type === "item" && cell.frozen) {
      const info = MERGE_ITEMS[cell.level - 1];
      showMergeTip(`❄️ ${info.name} (Nv.${cell.level}) congelado! Combine outro igual aqui.`);
    }
  });

  return cellEl;
}

function renderMergeBoard() {
  if (isCollapsing) return;

  mergeBoardEl.style.touchAction = "none";
  mergeBoardEl.innerHTML = "";

  board.forEach((cell, idx) => {
    mergeBoardEl.appendChild(createBoardCellElement(cell, idx));
  });

  updateNpcOrdersReadyState();
}

function rollGeneratorItemLevel() {
  const r = Math.random();
  if (generatorLevel === 1) return 1;
  if (generatorLevel === 2) return r < 0.65 ? 1 : 2;
  if (generatorLevel === 3) {
    if (r < 0.4) return 1;
    if (r < 0.8) return 2;
    return 3;
  }
  if (generatorLevel === 4) {
    if (r < 0.15) return 1;
    if (r < 0.5) return 2;
    if (r < 0.82) return 3;
    return 4;
  }
  if (r < 0.2) return 2;
  if (r < 0.48) return 3;
  if (r < 0.73) return 4;
  if (r < 0.88) return 5;
  if (r < 0.96) return 6;
  return 7;
}

function handleGeneratorTap() {
  if (screenMerge.classList.contains("modal-open")) return;

  const emptyIndices = [];
  board.forEach((val, idx) => {
    if (val === null) emptyIndices.push(idx);
  });

  if (emptyIndices.length === 0) {
    showMergeTip("Tabuleiro cheio! Combine itens iguais ou entregue um pedido.");
    return;
  }

  if (energy <= 0) {
    openOutOfEnergyModal();
    return;
  }

  energy--;
  energySpentCount++;
  vibrateSafely(12);

  const spawnedLevel = rollGeneratorItemLevel();
  const targetIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  board[targetIdx] = {
    type: "item",
    level: spawnedLevel,
    frozen: false,
    justCreated: true
  };

  const prevSelected = selectedIndex;
  selectedIndex = null;
  if (prevSelected !== null && mergeBoardEl.children[prevSelected]) {
    mergeBoardEl.children[prevSelected].classList.remove("selected");
  }

  const oldCellEl = mergeBoardEl.children[targetIdx];
  if (oldCellEl) {
    mergeBoardEl.replaceChild(createBoardCellElement(board[targetIdx], targetIdx), oldCellEl);
  } else {
    renderMergeBoard();
  }

  updateNpcOrdersReadyState();
  updateResourceHUD();
  registerDiscovery(spawnedLevel);
}

function cacheBoardCellRects() {
  cachedCellRects = Array.from(mergeBoardEl.children).map((cellEl, idx) => ({
    idx,
    rect: cellEl.getBoundingClientRect()
  }));
}

function getCellIndexFromPoint(x, y) {
  if (cachedCellRects.length === 0) {
    cacheBoardCellRects();
  }

  // 1. Célula
  for (let i = 0; i < cachedCellRects.length; i++) {
    const { idx, rect } = cachedCellRects[i];
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
      return idx;
    }
  }

  // 2. Gaps
  const pad = 12;
  let bestIdx = null;
  let bestDistSq = Infinity;

  for (let i = 0; i < cachedCellRects.length; i++) {
    const { idx, rect } = cachedCellRects[i];
    if (
      x >= rect.left - pad &&
      x <= rect.right + pad &&
      y >= rect.top - pad &&
      y <= rect.bottom + pad
    ) {
      const cx = (rect.left + rect.right) * 0.5;
      const cy = (rect.top + rect.bottom) * 0.5;
      const distSq = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestIdx = idx;
      }
    }
  }

  return bestIdx;
}

function clearDragHighlights() {
  highlightedCellIdx = null;
  if (dragGhost) {
    dragGhost.classList.remove("castle-hover-shake");
  }
  Array.from(mergeBoardEl.children).forEach((cell) => {
    cell.classList.remove("drag-over-valid", "drag-over-move", "castle-hover-shake");
  });
}

function cleanupDragState(shouldRerender = false) {
  window.removeEventListener("pointermove", handleWindowPointerMove);
  window.removeEventListener("pointerup", handleWindowPointerUp);
  window.removeEventListener("pointercancel", handleWindowPointerCancel);
  window.removeEventListener("blur", handleWindowPointerCancel);

  if (dragRafId !== null) {
    cancelAnimationFrame(dragRafId);
    dragRafId = null;
  }

  if (dragGhost) {
    dragGhost.remove();
    dragGhost = null;
  }

  // Remove qualquer cópia fantasma órfã (ex.: após print de tela)
  document.querySelectorAll(".drag-ghost").forEach((el) => el.remove());

  clearDragHighlights();

  dragSourceIndex = null;
  isDraggingItem = false;
  cachedCellRects = [];

  if (shouldRerender) {
    renderMergeBoard();
  }
}

function updateDragFrame() {
  dragRafId = null;
  if (dragSourceIndex === null || !isDraggingItem || !dragGhost) return;

  dragGhost.style.transform = `translate3d(${latestPointerX}px, ${latestPointerY}px, 0) translate(-50%, -50%) scale(1.15)`;

  const targetIdx = getCellIndexFromPoint(latestPointerX, latestPointerY);
  if (targetIdx !== highlightedCellIdx) {
    if (highlightedCellIdx !== null && mergeBoardEl.children[highlightedCellIdx]) {
      mergeBoardEl.children[highlightedCellIdx].classList.remove(
        "drag-over-valid",
        "drag-over-move",
        "castle-hover-shake"
      );
    }
    if (dragSourceIndex !== null && mergeBoardEl.children[dragSourceIndex]) {
      mergeBoardEl.children[dragSourceIndex].classList.remove("castle-hover-shake");
    }
    dragGhost.classList.remove("castle-hover-shake");
    highlightedCellIdx = null;

    if (targetIdx !== null && targetIdx !== dragSourceIndex && targetIdx !== GENERATOR_INDEX) {
      const targetCellEl = mergeBoardEl.children[targetIdx];
      const srcCell = board[dragSourceIndex];
      const dstCell = board[targetIdx];

      if (
        targetCellEl &&
        srcCell &&
        dstCell &&
        dstCell.type === "item" &&
        dstCell.level === srcCell.level &&
        srcCell.level <= MERGE_ITEMS.length
      ) {
        targetCellEl.classList.add("drag-over-valid");
        if (srcCell.level === MERGE_ITEMS.length) {
          targetCellEl.classList.add("castle-hover-shake");
          if (mergeBoardEl.children[dragSourceIndex]) {
            mergeBoardEl.children[dragSourceIndex].classList.add("castle-hover-shake");
          }
          dragGhost.classList.add("castle-hover-shake");
        }
        highlightedCellIdx = targetIdx;
      } else if (targetCellEl && dstCell === null) {
        targetCellEl.classList.add("drag-over-move");
        highlightedCellIdx = targetIdx;
      }
    }
  }
}

function handleItemPointerDown(e, idx) {
  const cell = board[idx];
  if (!cell || cell.type !== "item" || cell.frozen) return;

  e.preventDefault();
  e.stopPropagation();

  cleanupDragState(false);

  dragSourceIndex = idx;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  latestPointerX = e.clientX;
  latestPointerY = e.clientY;
  isDraggingItem = false;
  cacheBoardCellRects();

  window.addEventListener("pointermove", handleWindowPointerMove, { passive: false });
  window.addEventListener("pointerup", handleWindowPointerUp);
  window.addEventListener("pointercancel", handleWindowPointerCancel);
  window.addEventListener("blur", handleWindowPointerCancel);
}

function handleWindowPointerMove(e) {
  if (dragSourceIndex === null) return;
  e.preventDefault();

  latestPointerX = e.clientX;
  latestPointerY = e.clientY;

  const dx = latestPointerX - dragStartX;
  const dy = latestPointerY - dragStartY;

  if (!isDraggingItem && Math.hypot(dx, dy) > 6) {
    isDraggingItem = true;
    const cell = board[dragSourceIndex];
    if (!cell) return;

    const info = MERGE_ITEMS[cell.level - 1];
    dragGhost = document.createElement("div");
    dragGhost.className = "drag-ghost";
    const ghostInner = document.createElement("span");
    ghostInner.className = "drag-ghost-inner";
    ghostInner.textContent = info.emoji;
    dragGhost.appendChild(ghostInner);
    dragGhost.style.position = "fixed";
    dragGhost.style.left = "0px";
    dragGhost.style.top = "0px";
    dragGhost.style.margin = "0";
    dragGhost.style.pointerEvents = "none";
    dragGhost.style.transition = "none";
    dragGhost.style.willChange = "transform";
    dragGhost.style.zIndex = "9999";
    dragGhost.style.transform = `translate3d(${latestPointerX}px, ${latestPointerY}px, 0) translate(-50%, -50%) scale(1.15)`;
    document.body.appendChild(dragGhost);

    const sourceItemEl = mergeBoardEl.children[dragSourceIndex]?.querySelector(".merge-item");
    if (sourceItemEl) sourceItemEl.classList.add("dragging-source");
  }

  if (isDraggingItem && dragRafId === null) {
    dragRafId = requestAnimationFrame(updateDragFrame);
  }
}

function handleWindowPointerCancel() {
  if (dragSourceIndex !== null || dragGhost !== null) {
    cleanupDragState(true);
  }
}

function handleWindowPointerUp(e) {
  const fromIdx = dragSourceIndex;
  const wasDragging = isDraggingItem;
  const endX = typeof e.clientX === "number" ? e.clientX : latestPointerX;
  const endY = typeof e.clientY === "number" ? e.clientY : latestPointerY;

  const targetIdx = wasDragging ? getCellIndexFromPoint(endX, endY) : null;
  cleanupDragState(false);

  if (fromIdx === null) return;

  if (!wasDragging) {
    if (selectedIndex === null) {
      selectedIndex = fromIdx;
    } else if (selectedIndex === fromIdx) {
      selectedIndex = null;
    } else {
      const prevCell = board[selectedIndex];
      const clickedCell = board[fromIdx];
      const canMergeByClick =
        prevCell &&
        prevCell.type === "item" &&
        !prevCell.frozen &&
        clickedCell &&
        clickedCell.type === "item" &&
        prevCell.level === clickedCell.level &&
        prevCell.level <= MERGE_ITEMS.length;

      if (canMergeByClick) {
        attemptMoveOrMerge(selectedIndex, fromIdx);
        selectedIndex = null;
      } else {
        selectedIndex = fromIdx;
      }
    }
    renderMergeBoard();
    return;
  }

  if (targetIdx !== null && targetIdx !== fromIdx && targetIdx !== GENERATOR_INDEX) {
    attemptMoveOrMerge(fromIdx, targetIdx);
    selectedIndex = null;
  }
  renderMergeBoard();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden && (dragSourceIndex !== null || dragGhost !== null)) {
    cleanupDragState(true);
  }
});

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
    vibrateSafely(35);
  } else if (openedCount > 0) {
    showMergeTip("📭❄️ A caixa abriu! Combine ao lado mais 1 vez para liberar o item.");
    vibrateSafely(20);
  }
}

// Colapso Endgame (Nv.12 + Nv.12)
let isCollapsing = false;
let collapseTimeouts = [];
let collapseAnimations = [];
let collapseOverlayEl = null;

function scheduleCollapseStep(fn, delayMs) {
  const id = setTimeout(fn, delayMs);
  collapseTimeouts.push(id);
  return id;
}

function trackCollapseAnim(el, keyframes, options) {
  if (!el || typeof el.animate !== "function") return null;
  const anim = el.animate(keyframes, options);
  collapseAnimations.push(anim);
  return anim;
}

function spawnCollapseShatter(originX, originY) {
  const flash = document.createElement("div");
  flash.className = "collapse-flash";
  flash.style.left = `${originX}px`;
  flash.style.top = `${originY}px`;
  document.body.appendChild(flash);

  const flashAnim = trackCollapseAnim(
    flash,
    [
      { transform: "translate(-50%, -50%) scale(0.3)", opacity: 0.92 },
      { transform: "translate(-50%, -50%) scale(1.9)", opacity: 0 }
    ],
    { duration: 240, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" }
  );
  if (flashAnim) flashAnim.onfinish = () => flash.remove();
  else setTimeout(() => flash.remove(), 260);

  const wave = document.createElement("div");
  wave.className = "collapse-shockwave";
  wave.style.left = `${originX}px`;
  wave.style.top = `${originY}px`;
  document.body.appendChild(wave);

  const waveAnim = trackCollapseAnim(
    wave,
    [
      { transform: "translate(-50%, -50%) scale(0.15)", opacity: 0.95 },
      { transform: "translate(-50%, -50%) scale(3.2)", opacity: 0 }
    ],
    { duration: 500, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" }
  );
  if (waveAnim) waveAnim.onfinish = () => wave.remove();
  else setTimeout(() => wave.remove(), 520);

  const shardShapes = [
    "polygon(12% 0%, 100% 18%, 82% 100%, 0% 76%)",
    "polygon(50% 0%, 100% 62%, 34% 100%, 0% 38%)",
    "polygon(0% 14%, 86% 0%, 100% 78%, 24% 100%)",
    "polygon(28% 0%, 96% 24%, 72% 100%, 6% 68%)",
    "polygon(0% 42%, 68% 0%, 100% 48%, 38% 100%)"
  ];

  const shardPalettes = [
    ["#ffffff", "#e2e8f0"],
    ["#f8fafc", "#cbd5e1"],
    ["#fce7f3", "#f472b6"],
    ["#f472b6", "#db2777"],
    ["#fef3c7", "#f59e0b"],
    ["#e2e8f0", "#94a3b8"]
  ];

  const totalShards = 34;
  for (let i = 0; i < totalShards; i++) {
    const isFine = i >= 20;
    const shard = document.createElement("span");
    shard.className = "collapse-shard";

    const w = isFine ? 5 + Math.random() * 5 : 10 + Math.random() * 11;
    const h = isFine ? 4 + Math.random() * 5 : 7 + Math.random() * 10;
    const [c1, c2] = shardPalettes[i % shardPalettes.length];

    shard.style.width = `${w.toFixed(1)}px`;
    shard.style.height = `${h.toFixed(1)}px`;
    shard.style.left = `${originX}px`;
    shard.style.top = `${originY}px`;
    shard.style.clipPath = shardShapes[i % shardShapes.length];
    shard.style.background = `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`;
    document.body.appendChild(shard);

    const angle = (Math.PI * 2 * i) / totalShards + (Math.random() * 0.28 - 0.14);
    const dist = isFine ? 105 + Math.random() * 125 : 65 + Math.random() * 110;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const lift = 18 + Math.random() * 28;
    const gravity = isFine ? 65 + Math.random() * 55 : 90 + Math.random() * 65;
    const rot = (Math.random() > 0.5 ? 1 : -1) * (160 + Math.random() * 280);
    const dur = isFine ? 560 + Math.random() * 220 : 680 + Math.random() * 260;

    const anim = trackCollapseAnim(
      shard,
      [
        {
          transform: "translate(-50%, -50%) scale(0.7) rotate(0deg)",
          opacity: 1
        },
        {
          transform: `translate(calc(-50% + ${(dx * 0.62).toFixed(1)}px), calc(-50% + ${(dy * 0.58 - lift).toFixed(1)}px)) scale(1) rotate(${(rot * 0.45).toFixed(0)}deg)`,
          opacity: 1,
          offset: 0.36
        },
        {
          transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${(dy + gravity).toFixed(1)}px)) scale(0.28) rotate(${rot.toFixed(0)}deg)`,
          opacity: 0
        }
      ],
      {
        duration: dur,
        easing: "cubic-bezier(0.2, 0.72, 0.35, 1)",
        fill: "forwards"
      }
    );

    if (anim) anim.onfinish = () => shard.remove();
    else setTimeout(() => shard.remove(), dur + 40);
  }
}

function getOrCreateCollapseOverlay() {
  if (collapseOverlayEl) return collapseOverlayEl;

  const overlay = document.createElement("div");
  overlay.id = "collapse-end-overlay";
  overlay.className = "collapse-end-overlay hidden";
  overlay.setAttribute("aria-live", "polite");
  overlay.innerHTML = `
    <div id="collapse-message-box" class="collapse-message-box">
      <p class="collapse-credits-text">
        Você já estava no nível máximo, não há nada depois disso.
      </p>
    </div>

    <div id="collapse-replay-wrap" class="collapse-replay-wrap hidden">
      <button id="btn-collapse-replay" class="btn-collapse-replay" type="button" aria-label="Jogar novamente">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
      </button>
      <span class="collapse-replay-label">Jogar novamente</span>
    </div>
  `;

  document.body.appendChild(overlay);

  const replayBtn = overlay.querySelector("#btn-collapse-replay");
  replayBtn.addEventListener("click", () => {
    vibrateSafely(30);
    replayBtn.disabled = true;
    overlay.classList.add("fade-out");
    setTimeout(() => {
      replayBtn.disabled = false;
      resetMergeGame();
    }, 320);
  });

  collapseOverlayEl = overlay;
  return overlay;
}

function restoreAfterCollapse() {
  collapseTimeouts.forEach((id) => clearTimeout(id));
  collapseTimeouts = [];

  collapseAnimations.forEach((anim) => {
    try {
      anim.cancel();
    } catch (_) {}
  });
  collapseAnimations = [];

  document
    .querySelectorAll(".collapse-shard, .collapse-shockwave, .collapse-flash")
    .forEach((el) => el.remove());

  isCollapsing = false;
  document.body.classList.remove("collapse-lock");
  screenMerge.classList.remove("collapse-active");

  const containerEl = screenMerge.querySelector(".merge-container");
  if (containerEl) {
    containerEl.classList.remove("collapse-shake-soft", "collapse-shake-hard");
    containerEl.style.opacity = "";
    containerEl.style.transform = "";
  }

  mergeChainEl.classList.remove("container-shell-broken");
  mergeBoardEl.classList.remove("container-shell-broken");

  if (collapseOverlayEl) {
    collapseOverlayEl.classList.add("hidden");
    collapseOverlayEl.classList.remove("fade-out");

    const msgBox = collapseOverlayEl.querySelector("#collapse-message-box");
    const replayWrap = collapseOverlayEl.querySelector("#collapse-replay-wrap");
    const replayBtn = collapseOverlayEl.querySelector("#btn-collapse-replay");

    msgBox.classList.remove("hidden", "show", "leave");
    replayWrap.classList.add("hidden");
    replayWrap.classList.remove("show");
    replayBtn.disabled = false;
  }
}

function triggerLevel12Collapse(fromIdx, toIdx) {
  if (isCollapsing) return;
  isCollapsing = true;

  npcSpawnTimers.forEach((timerId, idx) => {
    if (timerId) clearTimeout(timerId);
    npcSpawnTimers[idx] = null;
  });

  cleanupDragState(false);
  closeShopModal();
  closeNpcModal();
  closeAchievementsModal();
  closeLevel12EndgameScreen();
  selectedIndex = null;

  Array.from(mergeBoardEl.children).forEach((el) => el.classList.remove("selected"));
  if (tipTimeoutId) clearTimeout(tipTimeoutId);
  if (mergeTipEl) mergeTipEl.classList.remove("visible");

  document.body.classList.add("collapse-lock");
  screenMerge.classList.add("collapse-active");

  const containerEl = screenMerge.querySelector(".merge-container");
  const topbarEl = screenMerge.querySelector(".merge-topbar");
  const headerEl = screenMerge.querySelector(".merge-header");
  const chainSlots = Array.from(mergeChainEl.querySelectorAll(".chain-slot"));
  const boardCells = Array.from(mergeBoardEl.querySelectorAll(".merge-cell"));
  const npcWraps = Array.from(npcOrdersRowEl.querySelectorAll(".npc-slot-wrap"));

  const targetCell = mergeBoardEl.children[toIdx];
  const srcCell = mergeBoardEl.children[fromIdx];
  const targetRect = targetCell ? targetCell.getBoundingClientRect() : null;
  const burstX = targetRect ? targetRect.left + targetRect.width * 0.5 : window.innerWidth * 0.5;
  const burstY = targetRect ? targetRect.top + targetRect.height * 0.5 : window.innerHeight * 0.45;

  // Coleta as peças e calcula destino de queda e arremesso lateral
  const pieces = [];
  const halfW = window.innerWidth * 0.5;
  const addPiece = (el, sideOverride = null, isLight = false) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width * 0.5;
    const dir = sideOverride !== null ? sideOverride : centerX < halfW ? -1 : 1;

    pieces.push({
      el,
      dir,
      dropX: Math.random() * 28 - 14,
      dropY: isLight ? 20 + Math.random() * 35 : 34 + Math.random() * 78,
      dropRot: Math.random() * 44 - 22,
      dropDelay: Math.random() * 300,
      dropDur: 560 + Math.random() * 220,
      sweepDelay: Math.random() * 170,
      sweepDur: 460 + Math.random() * 170,
      sweepX: dir * (window.innerWidth + 240 + Math.random() * 140),
      sweepYOffset: Math.random() * 150 - 65,
      sweepRotOffset: dir * (75 + Math.random() * 135),
      dropAnim: null
    });
  };

  addPiece(topbarEl, -1, true);
  addPiece(headerEl, 1, true);
  chainSlots.forEach((el) => addPiece(el, null, true));
  boardCells.forEach((el) => addPiece(el, null, false));
  npcWraps.forEach((el) => addPiece(el, null, true));

  // Impacto inicial nos dois Castelos
  vibrateSafely([35, 25, 60]);
  [srcCell, targetCell].forEach((el) => {
    if (!el) return;
    trackCollapseAnim(
      el,
      [
        { transform: "scale(1)" },
        { transform: "scale(1.22)" },
        { transform: "scale(0.95)" },
        { transform: "scale(1)" }
      ],
      { duration: 280, easing: "ease-out" }
    );
  });

  // Etapa 1: tremor crescente
  scheduleCollapseStep(() => {
    if (containerEl) containerEl.classList.add("collapse-shake-soft");
    vibrateSafely(25);
  }, 260);

  scheduleCollapseStep(() => {
    if (containerEl) {
      containerEl.classList.remove("collapse-shake-soft");
      containerEl.classList.add("collapse-shake-hard");
    }
    vibrateSafely([40, 20, 55, 20, 75]);
  }, 900);

  // Etapa 2: tudo desmorona
  scheduleCollapseStep(() => {
    if (containerEl) {
      containerEl.classList.remove("collapse-shake-hard");
    }
    mergeChainEl.classList.add("container-shell-broken");
    mergeBoardEl.classList.add("container-shell-broken");
    spawnCollapseShatter(burstX, burstY);
    vibrateSafely([50, 25, 80]);

    pieces.forEach((p) => {
      p.dropAnim = trackCollapseAnim(
        p.el,
        [
          { transform: "translate(0px, 0px) rotate(0deg)" },
          { transform: `translate(${p.dropX.toFixed(1)}px, ${p.dropY.toFixed(1)}px) rotate(${p.dropRot.toFixed(1)}deg)` }
        ],
        {
          duration: p.dropDur,
          delay: p.dropDelay,
          easing: "cubic-bezier(0.55, 0.05, 0.68, 0.19)",
          fill: "forwards"
        }
      );
    });
  }, 1600);

  // Etapa 3: tudo é arremessado para os lados
  scheduleCollapseStep(() => {
    vibrateSafely([45, 30, 85]);

    pieces.forEach((p) => {
      scheduleCollapseStep(() => {
        const startTransform = `translate(${p.dropX.toFixed(1)}px, ${p.dropY.toFixed(1)}px) rotate(${p.dropRot.toFixed(1)}deg)`;
        const endTransform = `translate(${p.sweepX.toFixed(1)}px, ${(p.dropY + p.sweepYOffset).toFixed(1)}px) rotate(${(p.dropRot + p.sweepRotOffset).toFixed(1)}deg)`;

        if (p.dropAnim) p.dropAnim.cancel();
        trackCollapseAnim(
          p.el,
          [
            { transform: startTransform, opacity: 1 },
            { transform: endTransform, opacity: 0 }
          ],
          {
            duration: p.sweepDur,
            easing: "cubic-bezier(0.4, 0, 1, 1)",
            fill: "forwards"
          }
        );
      }, p.sweepDelay);
    });
  }, 2650);

  // Etapa 4: mensagem de créditos sobe -> some -> botão de replay no centro
  scheduleCollapseStep(() => {
    if (containerEl) containerEl.style.opacity = "0";

    const overlay = getOrCreateCollapseOverlay();
    const msgBox = overlay.querySelector("#collapse-message-box");
    const replayWrap = overlay.querySelector("#collapse-replay-wrap");

    overlay.classList.remove("hidden", "fade-out");
    msgBox.classList.remove("hidden", "leave");
    replayWrap.classList.add("hidden");
    replayWrap.classList.remove("show");

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        msgBox.classList.add("show");
      });
    });

    // Segura tempo de leitura e sobe/desaparece
    scheduleCollapseStep(() => {
      msgBox.classList.add("leave");

      scheduleCollapseStep(() => {
        msgBox.classList.add("hidden");
        replayWrap.classList.remove("hidden");
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            replayWrap.classList.add("show");
          });
        });
      }, 620);
    }, 3400);
  }, 3450);
}

function attemptMoveOrMerge(fromIdx, toIdx) {
  if (isCollapsing) return;
  if (fromIdx === toIdx || toIdx === GENERATOR_INDEX) return;

  const srcCell = board[fromIdx];
  const dstCell = board[toIdx];

  if (!srcCell || srcCell.type !== "item" || srcCell.frozen) return;

  if (dstCell === null) {
    board[toIdx] = srcCell;
    board[fromIdx] = null;
    saveMergeState();
    return;
  }

  if (dstCell.type === "item" && srcCell.level === dstCell.level) {
    if (srcCell.level >= MERGE_ITEMS.length) {
      triggerLevel12Collapse(fromIdx, toIdx);
      return;
    }

    const wasFrozen = dstCell.frozen;
    const newLevel = srcCell.level + 1;

    board[toIdx] = { type: "item", level: newLevel, frozen: false, justCreated: true };
    board[fromIdx] = null;

    vibrateSafely(22);
    hitAdjacentCrates(toIdx);

    if (wasFrozen) {
      gems += 2;
      unlockAchievement("item_unfrozen");
      updateResourceHUD();
      showMergeTip("❄️ Item descongelado! +2 💎 de bônus!");
      vibrateSafely(40);
    }

    registerDiscovery(newLevel);
    saveMergeState();
  }
}

// Lojinha
const shopFeedbackEl = document.getElementById("shop-feedback");
let shopFeedbackTimeout = null;

function showShopFeedback(text, duration = 2600) {
  if (!shopFeedbackEl) return;
  shopFeedbackEl.textContent = text;
  shopFeedbackEl.classList.remove("visible");
  void shopFeedbackEl.offsetWidth;
  shopFeedbackEl.classList.add("visible");

  if (shopFeedbackTimeout) {
    clearTimeout(shopFeedbackTimeout);
  }

  shopFeedbackTimeout = setTimeout(() => {
    shopFeedbackEl.classList.remove("visible");
  }, duration);
}

function hideShopFeedback() {
  if (shopFeedbackTimeout) {
    clearTimeout(shopFeedbackTimeout);
    shopFeedbackTimeout = null;
  }
  if (shopFeedbackEl) {
    shopFeedbackEl.classList.remove("visible");
  }
}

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
  closeAchievementsModal();
  hideShopFeedback();
  updateResourceHUD();
  shopCatalogView.classList.remove("hidden");
  shopCheckoutView.classList.add("hidden");
  document.getElementById("shop-title").textContent = "Lojinha de Dopamina";
  shopModal.classList.remove("hidden");
  syncModalOpenState();
}

function closeShopModal() {
  hideShopFeedback();
  shopModal.classList.add("hidden");
  syncModalOpenState();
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
    showShopFeedback(`Precisa de ${energyGemCost} 💎 para comprar energia!`);
    shakeElement(btnBuyEnergy);
    return;
  }

  const gain = getEnergyBuyAmount();
  gems -= energyGemCost;
  energy += gain;
  energyGemCost = Math.min(ENERGY_MAX_COST, energyGemCost + ENERGY_STEP_COST);
  updateResourceHUD();
  recordGemSpend();
  showShopFeedback(`⚡ +${gain} Energia adicionada!`);
});

btnUpgradeGenerator.addEventListener("click", () => {
  const genInfo = GENERATOR_UPGRADES[generatorLevel];
  if (genInfo.cost === null) {
    showShopFeedback("🎁 A Caixa de Presentes já está no nível máximo (Nv. Máx)!");
    return;
  }

  if (maxDiscovered < genInfo.unlockLevel) {
    showShopFeedback(`🔒 Essa melhoria libera no Nível ${genInfo.unlockLevel} (atual: Nv.${maxDiscovered}).`);
    shakeElement(btnUpgradeGenerator);
    return;
  }

  if (gems < genInfo.cost) {
    showShopFeedback(`Precisa de ${genInfo.cost} 💎 para melhorar a Caixa de Presentes!`);
    shakeElement(btnUpgradeGenerator);
    return;
  }

  gems -= genInfo.cost;
  generatorLevel++;
  updateResourceHUD();
  recordGemSpend();
  renderMergeBoard();

  const label = generatorLevel >= 5 ? "Nv. Máx" : `Nível ${generatorLevel}`;
  showShopFeedback(`🎁 Caixa de Presentes evoluída para ${label}!`);
  confetti({ particleCount: 40, spread: 50, origin: { y: 0.45 } });
});

btnBuyChest.addEventListener("click", () => {
  if (!isChestUnlocked()) {
    showShopFeedback(`🔒 O Baú Misterioso libera no Nível ${CHEST_UNLOCK_LEVEL} (atual: Nv.${maxDiscovered}).`);
    shakeElement(btnBuyChest);
    return;
  }

  const emptyIndices = [];
  board.forEach((val, idx) => {
    if (val === null) emptyIndices.push(idx);
  });

  if (emptyIndices.length === 0) {
    showShopFeedback("Tabuleiro cheio! Libere espaço antes de abrir o Baú Misterioso.");
    shakeElement(btnBuyChest);
    return;
  }

  if (gems < chestGemCost) {
    showShopFeedback(`Precisa de ${chestGemCost} 💎 para abrir o Baú Misterioso!`);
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

  showShopFeedback(`🧰 Baú aberto! +${count} itens surgiram no tabuleiro!`);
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
    document.getElementById("checkout-item-name").textContent = `${pendingPack.name} (${totalGems} 💎)`;
    document.getElementById("checkout-item-sub").textContent = hasVip
      ? "Inclui o bônus de +20% 👑"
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

  vibrateSafely([35, 35, 70]);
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

    unlockAchievement("shop_used");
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

// Endgame
let endgameStickerInterval = null;
let endgameConfettiInterval = null;

function startEndgameVisuals() {
  stopEndgameVisuals();
  if (!endgameStickersWallEl) return;

  endgameStickersWallEl.innerHTML = "";
  [1.5, 3.8, 6.1, 8.4, 10.7, 13.0].forEach((offset) =>
    spawnStickerInContainer(endgameStickersWallEl, offset)
  );

  endgameStickerInterval = setInterval(() => {
    if (!document.hidden && endgameScreenEl && !endgameScreenEl.classList.contains("hidden")) {
      spawnStickerInContainer(endgameStickersWallEl, 0);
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
  closeAchievementsModal();
  endgameScreenEl.classList.remove("hidden");
  syncModalOpenState();
  startEndgameVisuals();
}

function closeLevel12EndgameScreen() {
  if (!endgameScreenEl) return;
  endgameScreenEl.classList.add("hidden");
  stopEndgameVisuals();
  syncModalOpenState();
}

if (btnEndgameContinue) {
  btnEndgameContinue.addEventListener("click", closeLevel12EndgameScreen);
}


// Spawner (SHIFT + L)
let debugTargetLevel = 1;

function spawnNextDebugItem() {
  if (isCollapsing) return;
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
  saveMergeState();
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

// Conquistas Modal
function openAchievementsModal() {
  if (!achievementsModalEl) return;
  closeShopModal();
  closeNpcModal();
  renderAchievementsModal();
  achievementsModalEl.classList.remove("hidden");
  syncModalOpenState();
}

function closeAchievementsModal() {
  if (!achievementsModalEl) return;
  achievementsModalEl.classList.add("hidden");
  syncModalOpenState();
}

if (btnOpenAchievements) {
  btnOpenAchievements.addEventListener("click", openAchievementsModal);
}

if (btnCloseAchievements) {
  btnCloseAchievements.addEventListener("click", closeAchievementsModal);
}

if (achievementsModalEl) {
  achievementsModalEl.addEventListener("click", (e) => {
    if (e.target === achievementsModalEl) closeAchievementsModal();
  });
}

initMergeGame();
