const width = 2480;
const height = 3508;
const gold = "#ffe3a2";
const ivory = "#fff6ee";
const palette = {
  rose: ["#f1e4f4", "#fcf5ff", "#63336e", "#8c477e", "#382640", "#80516f"],
  purple: ["#e6dcf5", "#f7f1ff", "#573681", "#7046a1", "#33254c", "#705290"],
  blue: ["#e0edf9", "#f5faff", "#164c89", "#2866a5", "#183450", "#37628d"],
};

export function birthdayArt(theme) {
  return new URL(theme === "blue" ? "./art-blue.webp" : "./art-rose.webp", import.meta.url).href;
}

async function drawCard(data, { theme, sample, statsFields, sections }) {
  theme = ["rose","blue","purple"].includes(data.theme) ? data.theme : (["rose","blue","purple"].includes(theme) ? theme : "rose");
  const art = new Image();
  art.src = birthdayArt(theme);
  await art.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.scale(width / 1000, height / 1414);
  ctx.drawImage(art, 0, 0, 1000, 1414);
  const [ink, tile, heading, accent, bodyColor, labelColor] = palette[theme] ?? palette.rose;

  function box(x, y, w, h, fill, border = "#b68b57") {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 11);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  function write(value, x, y, maxWidth, maxHeight, size, {
    color = bodyColor, weight = 400, serif = false, centered = false,
  } = {}) {
    const words = String(value ?? "").trim().split(/\s+/);
    let lines;
    let lineHeight;
    do {
      ctx.font = `${weight} ${size}px ${serif ? "Georgia" : "Arial"}`;
      lineHeight = size * 1.22;
      lines = [""];
      for (const word of words) {
        const last = lines.length - 1;
        const next = lines[last] ? lines[last] + " " + word : word;
        if (lines[last] && ctx.measureText(next).width > maxWidth) lines.push(word);
        else lines[last] = next;
      }
      if (lines.length * lineHeight <= maxHeight &&
          lines.every(line => ctx.measureText(line).width <= maxWidth)) break;
      size -= 1;
    } while (size >= 7);
    ctx.fillStyle = color;
    ctx.textAlign = centered ? "center" : "left";
    ctx.textBaseline = "top";
    lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight, maxWidth));
  }

  box(66, 94, 868, 1152, ink, "#b68b57");
  write(sample ? "ILLUSTRATIVE SAMPLE  ·  QUICKAGECALC" : "QUICKAGECALC  ·  MAGICAL BIRTHDAY CARD",
    500, 118, 820, 22, 16, { color: labelColor, centered: true, weight: 700 });
  write(`Happy Birthday, ${data.name || "Birthday Star"}!`, 500, 146, 814, 63, 48,
    { color: heading, centered: true, serif: true, weight: 700 });
  write(data.message || "May your day be filled with love, joy, magic, and beautiful new beginnings.",
    500, 216, 780, 54, 23, { centered: true, serif: true });

  if (data.stats) {
    write("Your Life in Numbers", 500, 284, 820, 31, 25, { color: accent, centered: true, serif: true });
    for (const [i, [key, label]] of statsFields.entries()) {
      const x = 89 + (i % 3) * 275;
      const y = 321 + Math.floor(i / 3) * 51;
      box(x, y, 272, 47, tile);
      write(data.stats[key], x + 136, y + 6, 250, 22, 18, { centered: true, weight: 700 });
      write(label, x + 136, y + 29, 250, 16, 13, { color: labelColor, centered: true });
    }
    write(`As of ${data.stats.asof}. Date-only totals use 24 hours per day. Estimated heartbeats use 70/min. February 29 anniversaries use February 28 in common years.`,
      500, 633, 807, 34, 13, { centered: true });
  } else {
    write("Your personal numerology reading", 500, 376, 820, 38, 28,
      { color: labelColor, centered: true, serif: true });
  }
  const readingOffset = data.stats ? 0 : -165;
  write("Your 2027 Birthday Destiny Card", 500, 671 + readingOffset, 820, 35, 29,
    { color: accent, centered: true, serif: true });
  const primary = [
    ["Life Path", data.life, data.lifeTitle, data.lifeText],
    ["Personal Year 2027", data.year, data.yearTitle, data.yearText],
  ];
  for (const [i, [label, number, title, body]] of primary.entries()) {
    const x = 89 + i * 413;
    box(x, 712 + readingOffset, 409, 101, tile);
    write(`${label} ${number} · ${title}`, x + 15, 722 + readingOffset, 379, 46, 22,
      { color: labelColor, weight: 700, serif: true });
    write(body, x + 15, 764 + readingOffset, 379, 43, 16);
  }
  for (const [i, [label, body]] of sections.entries()) {
    const last = i === sections.length - 1;
    const x = 89 + (i % 2) * 413;
    const y = 820 + readingOffset + Math.floor(i / 2) * 88;
    const w = last ? 822 : 409;
    box(x, y, w, 83, tile);
    write(label, x + 14, y + 9, w - 28, 29, 18, { color: labelColor, weight: 700, serif: true });
    write(body, x + 14, y + 39, w - 28, 40, 16);
  }
  write(data.disclaimer, 500, 1184 + readingOffset, 810, 41, 14, { centered: true });
  return canvas;
}

// PNG stores its print resolution as pixels per metre in the pHYs chunk.
async function at300Dpi(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const resolution = new Uint8Array(21);
  const metadata = new DataView(resolution.buffer);
  metadata.setUint32(0, 9);
  resolution.set([112, 72, 89, 115], 4); // pHYs
  metadata.setUint32(8, 11811);
  metadata.setUint32(12, 11811);
  resolution[16] = 1;
  let crc = 0xffffffff;
  for (const byte of resolution.subarray(4, 17)) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  metadata.setUint32(17, crc ^ 0xffffffff);
  const chunks = [bytes.subarray(0, 33), resolution];
  const view = new DataView(bytes.buffer);
  for (let offset = 33; offset < bytes.length;) {
    const end = offset + view.getUint32(offset) + 12;
    if (view.getUint32(offset + 4) !== 0x70485973) chunks.push(bytes.subarray(offset, end));
    offset = end;
  }
  return new Blob(chunks, { type: "image/png" });
}

export async function makeBirthdayA4(data, options) {
  const canvas = await drawCard(data, options);
  const png = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  if (!png) throw new Error("Could not export the image.");
  return at300Dpi(png);
}
