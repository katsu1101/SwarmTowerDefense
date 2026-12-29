import { writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(width, height, pixels) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    pixels.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11100", "10010", "10001", "10001", "10001", "10010", "11100"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
};

class Canvas {
  constructor(width, height, background) {
    this.width = width;
    this.height = height;
    this.pixels = Buffer.alloc(width * height * 4);
    this.fillRect(0, 0, width, height, background);
  }

  setPixel(x, y, [r, g, b, a = 255]) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = (y * this.width + x) * 4;
    const alpha = a / 255;
    this.pixels[i] = r * alpha + this.pixels[i] * (1 - alpha);
    this.pixels[i + 1] = g * alpha + this.pixels[i + 1] * (1 - alpha);
    this.pixels[i + 2] = b * alpha + this.pixels[i + 2] * (1 - alpha);
    this.pixels[i + 3] = 255;
  }

  fillRect(x, y, width, height, color) {
    for (let yy = Math.floor(y); yy < y + height; yy++) {
      for (let xx = Math.floor(x); xx < x + width; xx++) this.setPixel(xx, yy, color);
    }
  }

  gradient(from, to) {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const t = (x / this.width + y / this.height) / 2;
        this.setPixel(x, y, from.map((value, i) => value + (to[i] - value) * t));
      }
    }
  }

  circle(cx, cy, radius, color) {
    for (let y = cy - radius; y <= cy + radius; y++) {
      for (let x = cx - radius; x <= cx + radius; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) this.setPixel(x, y, color);
      }
    }
  }

  ring(cx, cy, radius, width, color) {
    for (let y = cy - radius - width; y <= cy + radius + width; y++) {
      for (let x = cx - radius - width; x <= cx + radius + width; x++) {
        const distance = Math.hypot(x - cx, y - cy);
        if (Math.abs(distance - radius) <= width / 2) this.setPixel(x, y, color);
      }
    }
  }

  polygon(points, color) {
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
        let inside = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [xi, yi] = points[i];
          const [xj, yj] = points[j];
          if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.setPixel(x, y, color);
      }
    }
  }

  star(cx, cy, outer, inner, color) {
    const points = [];
    for (let i = 0; i < 16; i++) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = (Math.PI / 8) * i - Math.PI / 2;
      points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
    }
    this.polygon(points, color);
  }

  text(value, x, y, scale, color) {
    let cursor = x;
    for (const character of value.toUpperCase()) {
      const glyph = FONT[character] || FONT[" "];
      glyph.forEach((row, rowIndex) => {
        [...row].forEach((bit, columnIndex) => {
          if (bit === "1") {
            this.fillRect(cursor + columnIndex * scale, y + rowIndex * scale, scale, scale, color);
          }
        });
      });
      cursor += 6 * scale;
    }
    return cursor - x;
  }

  async save(path) {
    await writeFile(path, encodePng(this.width, this.height, this.pixels));
  }
}

const DARK = [18, 18, 22];
const GREEN = [0, 204, 136];
const CYAN = [0, 255, 204];
const YELLOW = [255, 204, 0];
const WHITE = [255, 255, 255];

function drawIcon(size) {
  const canvas = new Canvas(size, size, DARK);
  canvas.gradient([10, 42, 38], DARK);
  canvas.star(size / 2, size / 2, size * 0.34, size * 0.16, [0, 204, 136, 70]);
  canvas.ring(size / 2, size / 2, size * 0.30, Math.max(3, size * 0.025), CYAN);
  canvas.circle(size / 2, size / 2, size * 0.13, GREEN);
  canvas.circle(size / 2, size / 2, size * 0.055, DARK);
  for (const [x, y] of [[0.5, 0.13], [0.87, 0.5], [0.5, 0.87], [0.13, 0.5]]) {
    canvas.circle(size * x, size * y, size * 0.032, YELLOW);
  }
  return canvas;
}

function drawSocialPreview() {
  const canvas = new Canvas(1200, 630, DARK);
  canvas.gradient([0, 70, 58], DARK);
  for (const radius of [120, 180, 240]) canvas.ring(930, 315, radius, 4, [0, 255, 204, 55]);
  canvas.star(930, 315, 235, 105, GREEN);
  canvas.circle(930, 315, 58, DARK);
  canvas.ring(930, 315, 58, 10, YELLOW);
  canvas.text("STRATEGY BROWSER GAME", 80, 150, 5, CYAN);
  canvas.text("SWARM TOWER", 76, 235, 10, WHITE);
  canvas.text("DEFENSE", 76, 330, 10, WHITE);
  canvas.text("DEPLOY - EVOLVE - DEFEND", 82, 475, 5, YELLOW);
  return canvas;
}

function drawScreenshot(width, height, narrow) {
  const canvas = new Canvas(width, height, DARK);
  canvas.gradient([12, 48, 44], DARK);
  const titleScale = narrow ? 8 : 10;
  canvas.text("SWARM TOWER", narrow ? 70 : 90, narrow ? 80 : 70, titleScale, WHITE);
  canvas.text("DEFENSE", narrow ? 70 : 90, narrow ? 165 : 165, titleScale, CYAN);

  const boardX = narrow ? 70 : 90;
  const boardY = narrow ? 330 : 300;
  const boardWidth = width - boardX * 2;
  const boardHeight = narrow ? 620 : 330;
  const cols = 14;
  const rows = narrow ? 12 : 8;
  const cellWidth = boardWidth / cols;
  const cellHeight = boardHeight / rows;
  canvas.fillRect(boardX, boardY, boardWidth, boardHeight, [24, 28, 38]);
  for (let x = 0; x <= cols; x++) canvas.fillRect(boardX + x * cellWidth, boardY, 2, boardHeight, [48, 58, 72]);
  for (let y = 0; y <= rows; y++) canvas.fillRect(boardX, boardY + y * cellHeight, boardWidth, 2, [48, 58, 72]);

  const towers = [[3, 2], [6, 4], [9, 2], [11, 5], [5, 6]];
  for (const [gx, gy] of towers) {
    if (gy >= rows) continue;
    const cx = boardX + (gx + 0.5) * cellWidth;
    const cy = boardY + (gy + 0.5) * cellHeight;
    canvas.ring(cx, cy, cellWidth * 1.25, 3, [0, 255, 204, 90]);
    canvas.star(cx, cy, cellWidth * 0.34, cellWidth * 0.17, GREEN);
    canvas.circle(cx, cy, cellWidth * 0.10, YELLOW);
  }
  for (let i = 0; i < 28; i++) {
    const x = boardX + ((i * 137) % boardWidth);
    const y = boardY + ((i * 89) % boardHeight);
    canvas.circle(x, y, narrow ? 9 : 7, i % 5 === 0 ? [255, 51, 102] : [255, 153, 51]);
  }

  const labelY = boardY + boardHeight + (narrow ? 70 : 35);
  canvas.text("DEPLOY - EVOLVE - DEFEND", boardX, labelY, narrow ? 5 : 5, YELLOW);
  return canvas;
}

export async function generateImages(outputDirectory) {
  await Promise.all([
    drawIcon(192).save(`${outputDirectory}/icon-192.png`),
    drawIcon(512).save(`${outputDirectory}/icon-512.png`),
    drawIcon(180).save(`${outputDirectory}/apple-touch-icon.png`),
    drawSocialPreview().save(`${outputDirectory}/social-preview.png`),
    drawScreenshot(1280, 720, false).save(`${outputDirectory}/screenshot-wide.png`),
    drawScreenshot(720, 1280, true).save(`${outputDirectory}/screenshot-narrow.png`),
  ]);
}
