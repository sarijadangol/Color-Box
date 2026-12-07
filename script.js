/* =========================================================
   ColorBox – JavaScript Logic
   Generates palettes, updates CSS gradients, previews UI cards,
   copies codes to clipboard, and saves favorites in localStorage.
   ========================================================= */

const PALETTE_SIZE = 5;
const STORAGE_KEY = "colorbox_saved_palettes";

// Application state: 5 color slots with lock state
let palette = [
  { hex: "#3A86FF", locked: false },
  { hex: "#8338EC", locked: false },
  { hex: "#FF006E", locked: false },
  { hex: "#FB5607", locked: false },
  { hex: "#FFBE0B", locked: false }
];

// DOM element references
const paletteGrid = document.getElementById("paletteGrid");
const paletteModeSelect = document.getElementById("paletteMode");
const generateBtn = document.getElementById("generateBtn");
const savePaletteBtn = document.getElementById("savePaletteBtn");
const copyPaletteBtn = document.getElementById("copyPaletteBtn");

const gradColor1Select = document.getElementById("gradColor1");
const gradColor2Select = document.getElementById("gradColor2");
const gradAngleInput = document.getElementById("gradAngle");
const angleValue = document.getElementById("angleValue");
const gradientPreview = document.getElementById("gradientPreview");
const gradientLabel = document.getElementById("gradientLabel");
const gradientCode = document.getElementById("gradientCode");
const copyGradientBtn = document.getElementById("copyGradientBtn");

const savedList = document.getElementById("savedList");
const clearSavedBtn = document.getElementById("clearSavedBtn");
const toast = document.getElementById("toast");

let toastTimer = null;

/* ---------- Color Generation Helpers ---------- */

// Generate a random 6-digit HEX color using Math.random()
function getRandomHex() {
  const letters = "0123456789ABCDEF";
  let hex = "#";
  for (let i = 0; i < 6; i++) {
    hex += letters[Math.floor(Math.random() * 16)];
  }
  return hex;
}

// Convert HSL values (h: 0-360, s: 0-100, l: 0-100) to uppercase HEX
function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const light = l / 100;

  const a = sat * Math.min(light, 1 - light);
  const channel = (n) => {
    const k = (n + hue / 30) % 12;
    const color = light - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };

  return `#${channel(0)}${channel(8)}${channel(4)}`.toUpperCase();
}

// Build 5 colors based on the selected harmony mode
function createPaletteColors(mode) {
  if (mode === "random") {
    return Array.from({ length: PALETTE_SIZE }, () => getRandomHex());
  }

  const baseHue = Math.floor(Math.random() * 360);
  const baseSat = 65 + Math.floor(Math.random() * 25); // 65% - 89%
  const baseLight = 48 + Math.floor(Math.random() * 16); // 48% - 63%

  if (mode === "analogous") {
    return [-36, -18, 0, 18, 36].map((offset, idx) =>
      hslToHex(baseHue + offset, baseSat, Math.min(75, Math.max(30, baseLight + (idx - 2) * 5)))
    );
  }

  if (mode === "complementary") {
    return [
      hslToHex(baseHue, baseSat, 36),
      hslToHex(baseHue, baseSat, 52),
      hslToHex(baseHue, baseSat - 15, 72),
      hslToHex(baseHue + 180, baseSat, 48),
      hslToHex(baseHue + 180, baseSat, 66)
    ];
  }

  // Monochromatic mode
  return [25, 38, 52, 66, 80].map((lightness) => hslToHex(baseHue, baseSat, lightness));
}

// Return "#111827" or "#FFFFFF" so text remains readable on any background color
function getContrastTextColor(hex) {
  const cleanHex = hex.replace("#", "");
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 155 ? "#111827" : "#FFFFFF";
}

/* ---------- Core Rendering Functions ---------- */

function generatePalette() {
  const mode = paletteModeSelect.value;
  const freshColors = createPaletteColors(mode);

  palette = palette.map((slot, index) => {
    if (slot.locked) {
      return slot; // Keep locked favorite colors unchanged
    }
    return { hex: freshColors[index], locked: false };
  });

  renderAll();
}

function renderPalette() {
  paletteGrid.innerHTML = "";

  palette.forEach((slot, index) => {
    const card = document.createElement("div");
    card.className = "color-card";
    card.style.backgroundColor = slot.hex;
    card.style.color = getContrastTextColor(slot.hex);
    card.title = "Click to copy " + slot.hex;

    const topRow = document.createElement("div");
    topRow.className = "color-card-top";

    const lockBtn = document.createElement("button");
    lockBtn.type = "button";
    lockBtn.className = slot.locked ? "lock-btn locked" : "lock-btn";
    lockBtn.textContent = slot.locked ? "Locked" : "Lock";
    lockBtn.addEventListener("click", (event) => {
      event.stopPropagation(); // Prevent copying when clicking Lock
      palette[index].locked = !palette[index].locked;
      renderPalette();
    });

    topRow.appendChild(lockBtn);

    const info = document.createElement("div");
    info.className = "color-info";

    const hexLabel = document.createElement("span");
    hexLabel.className = "hex-code";
    hexLabel.textContent = slot.hex;

    const hint = document.createElement("span");
    hint.className = "copy-hint";
    hint.textContent = "Click to copy";

    info.appendChild(hexLabel);
    info.appendChild(hint);

    card.appendChild(topRow);
    card.appendChild(info);

    card.addEventListener("click", () => {
      copyToClipboard(slot.hex, `Copied ${slot.hex} to clipboard!`);
    });

    paletteGrid.appendChild(card);
  });
}

function populateGradientSelectors() {
  const prevIndex1 = gradColor1Select.selectedIndex >= 0 ? gradColor1Select.selectedIndex : 0;
  const prevIndex2 = gradColor2Select.selectedIndex >= 0 ? gradColor2Select.selectedIndex : 2;

  gradColor1Select.innerHTML = "";
  gradColor2Select.innerHTML = "";

  palette.forEach((slot, index) => {
    const option1 = document.createElement("option");
    option1.value = slot.hex;
    option1.textContent = `Color ${index + 1} (${slot.hex})`;

    const option2 = document.createElement("option");
    option2.value = slot.hex;
    option2.textContent = `Color ${index + 1} (${slot.hex})`;

    gradColor1Select.appendChild(option1);
    gradColor2Select.appendChild(option2);
  });

  gradColor1Select.selectedIndex = Math.min(prevIndex1, palette.length - 1);
  gradColor2Select.selectedIndex = Math.min(prevIndex2, palette.length - 1);
}

function renderGradient() {
  const color1 = gradColor1Select.value || palette[0].hex;
  const color2 = gradColor2Select.value || palette[2].hex;
  const angle = gradAngleInput.value;

  const linearGradientValue = `linear-gradient(${angle}deg, ${color1}, ${color2})`;
  const cssRule = `background: ${linearGradientValue};`;

  gradientPreview.style.background = linearGradientValue;
  gradientLabel.textContent = `${angle}deg`;
  angleValue.textContent = `${angle}deg`;
  gradientCode.textContent = cssRule;

  // Also update the gradient preview card in the Live UI Preview section
  const previewCard3 = document.getElementById("previewCard3");
  const previewGradientTag = document.getElementById("previewGradientTag");
  previewCard3.style.background = linearGradientValue;
  previewCard3.style.color = getContrastTextColor(color1);
  previewGradientTag.textContent = linearGradientValue;
}

function renderUIPreview() {
  const c0 = palette[0].hex;
  const c1 = palette[1].hex;
  const c2 = palette[2].hex;

  const previewBanner = document.getElementById("previewBanner");
  const previewPill = document.getElementById("previewPill");
  const previewBtnPrimary = document.getElementById("previewBtnPrimary");
  const previewBtnOutline = document.getElementById("previewBtnOutline");
  const previewMetricBadge = document.getElementById("previewMetricBadge");
  const previewProgress = document.getElementById("previewProgress");

  previewBanner.style.backgroundColor = c0;
  previewPill.style.backgroundColor = c2;
  previewPill.style.color = getContrastTextColor(c2);

  previewBtnPrimary.style.backgroundColor = c0;
  previewBtnPrimary.style.color = getContrastTextColor(c0);

  previewBtnOutline.style.borderColor = c1;
  previewBtnOutline.style.color = c1;

  previewMetricBadge.style.backgroundColor = c1;
  previewMetricBadge.style.color = getContrastTextColor(c1);
  previewProgress.style.backgroundColor = c0;

  palette.forEach((slot, index) => {
    const dot = document.getElementById(`dot${index}`);
    if (dot) {
      dot.style.backgroundColor = slot.hex;
    }
  });
}

function renderAll() {
  renderPalette();
  populateGradientSelectors();
  renderGradient();
  renderUIPreview();
}

/* ---------- Clipboard & Toast ---------- */

function copyToClipboard(text, message) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => showToast(message))
      .catch(() => fallbackCopy(text, message));
  } else {
    fallbackCopy(text, message);
  }
}

function fallbackCopy(text, message) {
  const tempInput = document.createElement("textarea");
  tempInput.value = text;
  document.body.appendChild(tempInput);
  tempInput.select();
  document.execCommand("copy");
  document.body.removeChild(tempInput);
  showToast(message);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  if (toastTimer) {
    clearTimeout(toastTimer);
  }
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

/* ---------- LocalStorage Saved Palettes ---------- */

function getSavedPalettes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    return [];
  }
}

function setSavedPalettes(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function saveCurrentPalette() {
  const currentHexList = palette.map((slot) => slot.hex);
  const saved = getSavedPalettes();

  // Avoid duplicate consecutive saves of the exact same palette
  const alreadyExists = saved.some(
    (entry) => JSON.stringify(entry.colors) === JSON.stringify(currentHexList)
  );

  if (alreadyExists) {
    showToast("This palette is already saved!");
    return;
  }

  saved.unshift({
    id: Date.now(),
    colors: currentHexList,
    createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });

  setSavedPalettes(saved);
  renderSavedPalettes();
  showToast("Palette saved to localStorage!");
}

function deleteSavedPalette(id) {
  const updated = getSavedPalettes().filter((entry) => entry.id !== id);
  setSavedPalettes(updated);
  renderSavedPalettes();
  showToast("Saved palette removed.");
}

function clearAllSavedPalettes() {
  localStorage.removeItem(STORAGE_KEY);
  renderSavedPalettes();
  showToast("All saved palettes cleared.");
}

function renderSavedPalettes() {
  const saved = getSavedPalettes();
  savedList.innerHTML = "";

  if (saved.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "saved-empty";
    emptyMsg.textContent = 'No palettes saved yet. Click "Save Palette" above to store your favorite combinations.';
    savedList.appendChild(emptyMsg);
    return;
  }

  saved.forEach((entry) => {
    const item = document.createElement("div");
    item.className = "saved-item";
    item.title = "Click to load this palette";

    const strip = document.createElement("div");
    strip.className = "saved-strip";

    entry.colors.forEach((hex) => {
      const swatch = document.createElement("div");
      swatch.style.backgroundColor = hex;
      strip.appendChild(swatch);
    });

    const meta = document.createElement("div");
    meta.className = "saved-meta";

    const label = document.createElement("span");
    label.textContent = `${entry.colors[0]} • ${entry.createdAt}`;

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-saved-btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      deleteSavedPalette(entry.id);
    });

    meta.appendChild(label);
    meta.appendChild(deleteBtn);

    item.appendChild(strip);
    item.appendChild(meta);

    item.addEventListener("click", () => {
      palette = entry.colors.map((hex) => ({ hex, locked: false }));
      renderAll();
      showToast("Saved palette loaded!");
    });

    savedList.appendChild(item);
  });
}

/* ---------- Event Listeners ---------- */

generateBtn.addEventListener("click", generatePalette);
paletteModeSelect.addEventListener("change", generatePalette);
savePaletteBtn.addEventListener("click", saveCurrentPalette);

copyPaletteBtn.addEventListener("click", () => {
  const allHex = palette.map((slot) => slot.hex).join(", ");
  copyToClipboard(allHex, "All 5 HEX codes copied!");
});

gradColor1Select.addEventListener("change", renderGradient);
gradColor2Select.addEventListener("change", renderGradient);
gradAngleInput.addEventListener("input", renderGradient);

copyGradientBtn.addEventListener("click", () => {
  copyToClipboard(gradientCode.textContent, "CSS gradient code copied!");
});

clearSavedBtn.addEventListener("click", clearAllSavedPalettes);

// Allow pressing Spacebar to generate a new palette (when not typing or focused on a control)
document.addEventListener("keydown", (event) => {
  const activeTag = document.activeElement ? document.activeElement.tagName : "";
  if (event.code === "Space" && activeTag !== "SELECT" && activeTag !== "INPUT" && activeTag !== "BUTTON") {
    event.preventDefault();
    generatePalette();
  }
});

/* ---------- Initialize App on Load ---------- */
renderAll();
renderSavedPalettes();
