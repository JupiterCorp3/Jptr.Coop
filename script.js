const progressBar = document.querySelector(".journey-progress-bar");
const currentChapter = document.querySelector("[data-current-chapter]");
const journeyHeader = document.querySelector(".journey-header");
const journeyTitle = document.querySelector(".journey-title");
const headerWordmark = document.querySelector(".journey-wordmark");
const chapters = Array.from(document.querySelectorAll("[data-chapter]"));
const reveals = Array.from(document.querySelectorAll(".reveal"));
const wordmarks = Array.from(document.querySelectorAll(".flat-wordmark"));

const sourceWordmark = new Image();
const headerPalettes = {
  "03": "#1294ff,#ff9b16,#ff2b8a,#79f22e",
  "04": "#9a4dff,#00d7d7,#ff7b19,#79f22e",
  "05": "#ff454f,#ffd21a,#9a4dff,#1294ff",
  "06": "#00bfb8,#ff2b8a,#1294ff,#9a4dff",
  "07": "#00d7d7,#ffd21a,#79f22e,#9a4dff",
  "08": "#9a4dff,#ff7b19,#1294ff,#ff2b8a",
  "09": "#ff2b8a,#ffd21a,#00d7d7,#79f22e",
  "10": "#1294ff,#ffd21a,#ff2b8a,#79f22e",
};

const hexToRgb = (hex) => {
  const value = hex.replace("#", "");
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
};

const rgbToHue = (red, green, blue) => {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  if (delta === 0) return 0;
  if (max === r) return 60 * (((g - b) / delta) % 6);
  if (max === g) return 60 * ((b - r) / delta + 2);
  return 60 * ((r - g) / delta + 4);
};

const flattenWordmark = (canvas) => {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const palette = canvas.dataset.colors.split(",").map(hexToRgb);

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(sourceWordmark, 0, 0, canvas.width, canvas.height);

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = image.data;

  for (let index = 0; index < pixels.length; index += 4) {
    if (pixels[index + 3] === 0) continue;

    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    const saturation = max === 0 ? 0 : (max - min) / max;
    const x = (index / 4) % canvas.width;

    let color;

    if (x >= 230 && saturation < 0.35) {
      color = [255, 255, 255];
    } else if (saturation >= 0.08) {
      const hue = (rgbToHue(red, green, blue) + 360) % 360;

      if (hue >= 175 && hue < 245) color = palette[0];
      else if (hue >= 25 && hue < 75) color = x > 185 ? palette[3] : palette[1];
      else if (hue >= 300 || hue < 25) color = palette[2];
      else color = palette[3];
    } else if (x < 88) {
      color = palette[0];
    } else if (x < 168) {
      color = palette[1];
    } else if (x < 205) {
      color = palette[2];
    } else {
      color = palette[3];
    }

    pixels[index] = color[0];
    pixels[index + 1] = color[1];
    pixels[index + 2] = color[2];
  }

  context.putImageData(image, 0, 0);
  canvas.dataset.rendered = "true";
};

const updateHeaderIdentity = (chapter) => {
  const palette = headerPalettes[chapter];
  journeyHeader.classList.toggle("has-wordmark", Boolean(palette));
  journeyTitle.hidden = Boolean(palette);
  headerWordmark.hidden = !palette;

  if (palette && headerWordmark.dataset.colors !== palette) {
    headerWordmark.dataset.colors = palette;
    if (sourceWordmark.complete) flattenWordmark(headerWordmark);
  }
};

sourceWordmark.addEventListener("load", () => {
  wordmarks.forEach(flattenWordmark);
});
sourceWordmark.src = "assets/wordmarks/wordmark-01.png";

const updateProgress = () => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
  progressBar.style.width = `${Math.min(1, Math.max(0, progress)) * 100}%`;
};

const chapterObserver = new IntersectionObserver(
  (entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

    if (visible[0]) {
      const chapter = visible[0].target.dataset.chapter;
      currentChapter.textContent = chapter;
      updateHeaderIdentity(chapter);
    }
  },
  { threshold: [0.2, 0.45, 0.7] },
);

const revealObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.18 },
);

chapters.forEach((chapter) => chapterObserver.observe(chapter));
reveals.forEach((element) => revealObserver.observe(element));
window.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("resize", updateProgress);
updateProgress();
