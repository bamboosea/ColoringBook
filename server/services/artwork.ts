import type { PageAsset, Task } from "../../src/types/task.ts";

type Point = { x: number; y: number };
type EllipseShape = {
  kind: "ellipse";
  cx: number;
  cy: number;
  rx: number;
  ry: number;
};
type LineShape = {
  kind: "line";
  from: Point;
  to: Point;
};
type PathShape = {
  kind: "path";
  d: string;
  pdf: string[];
};
type Shape = EllipseShape | LineShape | PathShape;

export type PageArtwork = {
  shapes: Shape[];
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function hashSeed(input: string) {
  let hash = 2166136261;

  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return Math.abs(hash >>> 0);
}

function seededValue(seed: number, offset: number, min: number, max: number) {
  const next = Math.abs(Math.sin(seed * 0.0001 + offset * 1.61803398875));
  return min + (max - min) * next;
}

function createCloud(cx: number, cy: number, scale: number): Shape[] {
  return [
    { kind: "ellipse", cx, cy, rx: 64 * scale, ry: 34 * scale },
    {
      kind: "ellipse",
      cx: cx - 48 * scale,
      cy: cy + 10 * scale,
      rx: 42 * scale,
      ry: 28 * scale
    },
    {
      kind: "ellipse",
      cx: cx + 46 * scale,
      cy: cy + 6 * scale,
      rx: 38 * scale,
      ry: 24 * scale
    }
  ];
}

function createFlower(centerX: number, baseY: number, scale: number): Shape[] {
  return [
    {
      kind: "line",
      from: { x: centerX, y: baseY },
      to: { x: centerX, y: baseY - 180 * scale }
    },
    {
      kind: "ellipse",
      cx: centerX - 30 * scale,
      cy: baseY - 90 * scale,
      rx: 20 * scale,
      ry: 36 * scale
    },
    {
      kind: "ellipse",
      cx: centerX + 32 * scale,
      cy: baseY - 126 * scale,
      rx: 22 * scale,
      ry: 34 * scale
    },
    {
      kind: "ellipse",
      cx: centerX,
      cy: baseY - 210 * scale,
      rx: 22 * scale,
      ry: 54 * scale
    },
    {
      kind: "ellipse",
      cx: centerX - 44 * scale,
      cy: baseY - 196 * scale,
      rx: 20 * scale,
      ry: 46 * scale
    },
    {
      kind: "ellipse",
      cx: centerX + 44 * scale,
      cy: baseY - 196 * scale,
      rx: 20 * scale,
      ry: 46 * scale
    },
    {
      kind: "ellipse",
      cx: centerX,
      cy: baseY - 188 * scale,
      rx: 24 * scale,
      ry: 24 * scale
    }
  ];
}

function createRabbitFace(centerX: number, centerY: number, scale: number): Shape[] {
  return [
    { kind: "ellipse", cx: centerX, cy: centerY, rx: 120 * scale, ry: 102 * scale },
    { kind: "ellipse", cx: centerX - 56 * scale, cy: centerY - 154 * scale, rx: 34 * scale, ry: 108 * scale },
    { kind: "ellipse", cx: centerX + 56 * scale, cy: centerY - 154 * scale, rx: 34 * scale, ry: 108 * scale },
    { kind: "ellipse", cx: centerX - 42 * scale, cy: centerY - 20 * scale, rx: 12 * scale, ry: 14 * scale },
    { kind: "ellipse", cx: centerX + 42 * scale, cy: centerY - 20 * scale, rx: 12 * scale, ry: 14 * scale },
    { kind: "ellipse", cx: centerX, cy: centerY + 24 * scale, rx: 18 * scale, ry: 14 * scale },
    {
      kind: "path",
      d: `M ${centerX - 46 * scale} ${centerY + 56 * scale} C ${centerX - 16 * scale} ${centerY + 86 * scale}, ${centerX - 4 * scale} ${centerY + 86 * scale}, ${centerX} ${centerY + 62 * scale} C ${centerX + 4 * scale} ${centerY + 86 * scale}, ${centerX + 16 * scale} ${centerY + 86 * scale}, ${centerX + 46 * scale} ${centerY + 56 * scale}`,
      pdf: [
        `${centerX - 46 * scale} ${centerY + 56 * scale} m`,
        `${centerX - 16 * scale} ${centerY + 86 * scale} ${centerX - 4 * scale} ${centerY + 86 * scale} ${centerX} ${centerY + 62 * scale} c`,
        `${centerX + 4 * scale} ${centerY + 86 * scale} ${centerX + 16 * scale} ${centerY + 86 * scale} ${centerX + 46 * scale} ${centerY + 56 * scale} c`,
        "S"
      ]
    }
  ];
}

function createGround(seed: number): Shape[] {
  const hillLeft = seededValue(seed, 1, 900, 1120);
  const hillRight = seededValue(seed, 2, 1400, 1670);
  const horizonY = seededValue(seed, 3, 2220, 2360);

  return [
    {
      kind: "path",
      d: `M 220 ${horizonY} C 640 ${horizonY - 220}, ${hillLeft} ${horizonY - 180}, 1275 ${horizonY} C ${hillRight} ${horizonY - 190}, 1880 ${horizonY - 210}, 2330 ${horizonY} M 240 ${horizonY + 220} C 680 ${horizonY + 90}, 1040 ${horizonY + 110}, 1490 ${horizonY + 230} C 1800 ${horizonY + 310}, 2100 ${horizonY + 270}, 2310 ${horizonY + 220}`,
      pdf: [
        `220 ${horizonY} m`,
        `640 ${horizonY - 220} ${hillLeft} ${horizonY - 180} 1275 ${horizonY} c`,
        `${hillRight} ${horizonY - 190} 1880 ${horizonY - 210} 2330 ${horizonY} c`,
        "S",
        `240 ${horizonY + 220} m`,
        `680 ${horizonY + 90} 1040 ${horizonY + 110} 1490 ${horizonY + 230} c`,
        `1800 ${horizonY + 310} 2100 ${horizonY + 270} 2310 ${horizonY + 220} c`,
        "S"
      ]
    }
  ];
}

export function createPageArtwork(task: Task | Pick<Task, "id" | "theme">, page: Partial<PageAsset>, pageIndex: number): PageArtwork {
  const seed = hashSeed(`${task.id}:${task.theme}:${page.title ?? pageIndex}`);
  const rabbitX = seededValue(seed, 10, 1180, 1370);
  const rabbitY = seededValue(seed, 11, 1580, 1730);
  const rabbitScale = seededValue(seed, 12, 0.92, 1.08);
  const sunX = seededValue(seed, 13, 440, 650);
  const sunY = seededValue(seed, 14, 420, 560);
  const flowerBaseY = seededValue(seed, 15, 2610, 2740);

  const shapes: Shape[] = [
    { kind: "ellipse", cx: sunX, cy: sunY, rx: 96, ry: 96 },
    ...createCloud(860, 480, 1),
    ...createCloud(1710, 430, 0.9),
    ...createGround(seed),
    ...createRabbitFace(rabbitX, rabbitY, rabbitScale),
    ...createFlower(740, flowerBaseY, 1),
    ...createFlower(1800, flowerBaseY + 30, 0.92),
    ...createFlower(2120, flowerBaseY - 10, 0.8)
  ];

  return { shapes };
}

function ellipseToPdf(shape: EllipseShape) {
  const k = 0.552284749831;
  const ox = shape.rx * k;
  const oy = shape.ry * k;
  const x0 = shape.cx - shape.rx;
  const y0 = shape.cy;
  const x1 = shape.cx;
  const y1 = shape.cy - shape.ry;
  const x2 = shape.cx + shape.rx;
  const y2 = shape.cy;
  const x3 = shape.cx;
  const y3 = shape.cy + shape.ry;

  return [
    `${x0} ${y0} m`,
    `${x0} ${y0 - oy} ${x1 - ox} ${y1} ${x1} ${y1} c`,
    `${x1 + ox} ${y1} ${x2} ${y0 - oy} ${x2} ${y2} c`,
    `${x2} ${y2 + oy} ${x1 + ox} ${y3} ${x3} ${y3} c`,
    `${x3 - ox} ${y3} ${x0} ${y2 + oy} ${x0} ${y0} c`,
    "S"
  ];
}

export function renderArtworkToPdfCommands(artwork: PageArtwork) {
  const commands: string[] = [
    "0.7 w",
    "0 G"
  ];

  for (const shape of artwork.shapes) {
    if (shape.kind === "line") {
      commands.push(`${shape.from.x} ${shape.from.y} m`);
      commands.push(`${shape.to.x} ${shape.to.y} l`);
      commands.push("S");
      continue;
    }

    if (shape.kind === "ellipse") {
      commands.push(...ellipseToPdf(shape));
      continue;
    }

    commands.push(...shape.pdf);
  }

  return commands.join("\n");
}

export function renderArtworkToSvg(artwork: PageArtwork) {
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="2550" height="3300" viewBox="0 0 2550 3300">`,
    `<rect width="2550" height="3300" fill="#ffffff" />`,
    `<g fill="none" stroke="#111111" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">`
  ];

  for (const shape of artwork.shapes) {
    if (shape.kind === "line") {
      parts.push(
        `<line x1="${shape.from.x}" y1="${shape.from.y}" x2="${shape.to.x}" y2="${shape.to.y}" />`
      );
      continue;
    }

    if (shape.kind === "ellipse") {
      parts.push(
        `<ellipse cx="${shape.cx}" cy="${shape.cy}" rx="${shape.rx}" ry="${shape.ry}" />`
      );
      continue;
    }

    parts.push(`<path d="${shape.d}" />`);
  }

  parts.push(`</g>`);
  parts.push(`</svg>`);

  return parts.join("");
}
