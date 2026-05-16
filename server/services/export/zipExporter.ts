import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { TaskRecord } from "../../types.ts";
import { getTaskWorkspaceDir } from "../../store/fileLayout.ts";
import { buildManifest } from "./manifestBuilder.ts";

type ZipEntry = {
  name: string;
  data: Buffer;
};

function buildCopyText(task: TaskRecord) {
  return [
    `Title: ${task.copy.title || task.name}`,
    `Theme: ${task.theme}`,
    `Description: ${task.copy.description || ""}`,
    `Tags: ${task.copy.tags.join(", ")}`,
    `Etsy Notes: ${task.copy.etsyNotes || ""}`,
    `Gumroad Notes: ${task.copy.gumroadNotes || ""}`
  ].join("\n");
}

function buildReadmeText(task: TaskRecord) {
  return [
    `${task.copy.title || task.name}`,
    "",
    "Included files:",
    "- printable.pdf: printable PDF export",
    "- pages/*.svg: page-by-page printable placeholders",
    "- copy.txt: listing copy summary",
    "- platform/*.txt: marketplace-specific notes",
    "",
    "Recommended next steps:",
    "1. Review cover and preview images",
    "2. Verify page count and line-art consistency",
    "3. Upload PDF and preview assets to your marketplace listing"
  ].join("\n");
}

function buildListingNotesText(task: TaskRecord) {
  return [
    `Title: ${task.copy.title || task.name}`,
    `Theme: ${task.theme}`,
    `Page assets: ${task.pages.length > 0 ? task.pages.length : task.pageCount}`,
    `Preview-ready pages: ${task.exportBundle.previewCount}`,
    "",
    "Listing checklist:",
    "- Confirm product title, thumbnail, and page count",
    "- Mention digital download and printable usage",
    "- Upload printable.pdf and selected preview images",
    "- Review platform-specific notes before publishing"
  ].join("\n");
}

function buildPlatformNotes(task: TaskRecord, platform: "etsy" | "gumroad") {
  const defaultNote =
    platform === "etsy"
      ? "Highlight digital download, page count, and printable usage in the listing."
      : "Emphasize printable PDF quality and instant download access on the product page.";
  const note = platform === "etsy" ? task.copy.etsyNotes : task.copy.gumroadNotes;

  return [
    `Platform: ${platform}`,
    `Title: ${task.copy.title || task.name}`,
    `Theme: ${task.theme}`,
    `Notes: ${note || defaultNote}`
  ].join("\n");
}

function buildPageAssetSvg(task: TaskRecord, pageIndex: number) {
  const page = task.pages[pageIndex];
  const title = page?.title ?? `Page ${pageIndex + 1}`;
  const status = page?.status ?? "kept";
  const generationPath = page?.generationPath ?? task.generation.mode;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="2550" height="3300" viewBox="0 0 2550 3300">`,
    `<rect width="2550" height="3300" fill="#ffffff" />`,
    `<rect x="120" y="120" width="2310" height="3060" rx="36" fill="none" stroke="#111111" stroke-width="10" />`,
    `<text x="180" y="260" font-family="Arial, sans-serif" font-size="52" fill="#111111">${title}</text>`,
    `<text x="180" y="340" font-family="Arial, sans-serif" font-size="30" fill="#444444">Theme: ${task.theme}</text>`,
    `<text x="180" y="390" font-family="Arial, sans-serif" font-size="30" fill="#444444">Status: ${status}</text>`,
    `<text x="180" y="440" font-family="Arial, sans-serif" font-size="30" fill="#444444">Mode: ${generationPath}</text>`,
    `<text x="180" y="520" font-family="Arial, sans-serif" font-size="28" fill="#666666">Printable placeholder line-art page ${pageIndex + 1} / ${task.pageCount}</text>`,
    `<circle cx="1275" cy="1800" r="720" fill="none" stroke="#111111" stroke-width="12" />`,
    `<rect x="735" y="1260" width="1080" height="1080" rx="48" fill="none" stroke="#111111" stroke-width="12" />`,
    `<path d="M780 2340 C980 2080 1570 2080 1770 2340" fill="none" stroke="#111111" stroke-width="12" />`,
    `</svg>`
  ].join("");
}

async function buildPageEntry(task: TaskRecord, pageIndex: number): Promise<ZipEntry> {
  const page = task.pages[pageIndex];
  const name = `pages/page-${String(pageIndex + 1).padStart(2, "0")}.svg`;

  if (page?.assetPath) {
    try {
      return {
        name,
        data: Buffer.from(await readFile(page.assetPath))
      };
    } catch {
      // Fall through to the inline placeholder when the persisted asset is missing.
    }
  }

  return {
    name,
    data: Buffer.from(buildPageAssetSvg(task, pageIndex), "utf8")
  };
}

async function createZipEntries(task: TaskRecord): Promise<ZipEntry[]> {
  const entries: ZipEntry[] = [
    {
      name: "manifest.json",
      data: Buffer.from(JSON.stringify(buildManifest(task), null, 2), "utf8")
    },
    {
      name: "task.json",
      data: Buffer.from(JSON.stringify(task, null, 2), "utf8")
    },
    {
      name: "copy.txt",
      data: Buffer.from(buildCopyText(task), "utf8")
    },
    {
      name: "README.txt",
      data: Buffer.from(buildReadmeText(task), "utf8")
    },
    {
      name: "listing-notes.txt",
      data: Buffer.from(buildListingNotesText(task), "utf8")
    }
  ];

  const pageCount = task.pages.length > 0 ? task.pages.length : task.pageCount;

  for (let index = 0; index < pageCount; index += 1) {
    entries.push(await buildPageEntry(task, index));
  }

  if (task.exportBundle.pdfPath) {
    try {
      const pdfBuffer = await readFile(task.exportBundle.pdfPath);
      entries.push({
        name: "printable.pdf",
        data: Buffer.from(pdfBuffer)
      });
    } catch {
      entries.push({
        name: "printable.pdf",
        data: Buffer.from(`Missing PDF source: ${task.exportBundle.pdfPath}`, "utf8")
      });
    }
  }

  for (const platform of task.platforms) {
    entries.push({
      name: `platform/${platform}-notes.txt`,
      data: Buffer.from(buildPlatformNotes(task, platform), "utf8")
    });
  }

  return entries;
}

function createCrc32Table() {
  const table = new Uint32Array(256);

  for (let index = 0; index < 256; index += 1) {
    let value = index;

    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) === 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }

    table[index] = value >>> 0;
  }

  return table;
}

const CRC32_TABLE = createCrc32Table();

function crc32(buffer: Buffer) {
  let crc = 0xffffffff;

  for (const byte of buffer) {
    crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function uint16(value: number) {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16LE(value & 0xffff, 0);
  return buffer;
}

function uint32(value: number) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value >>> 0, 0);
  return buffer;
}

function buildZip(entries: ZipEntry[]) {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const fileName = Buffer.from(entry.name, "utf8");
    const data = entry.data;
    const checksum = crc32(data);

    const localHeader = Buffer.concat([
      uint32(0x04034b50),
      uint16(20),
      uint16(0),
      uint16(0),
      uint16(0),
      uint16(0),
      uint32(checksum),
      uint32(data.length),
      uint32(data.length),
      uint16(fileName.length),
      uint16(0),
      fileName
    ]);

    localParts.push(localHeader, data);

    const centralHeader = Buffer.concat([
      uint32(0x02014b50),
      uint16(20),
      uint16(20),
      uint16(0),
      uint16(0),
      uint16(0),
      uint16(0),
      uint32(checksum),
      uint32(data.length),
      uint32(data.length),
      uint16(fileName.length),
      uint16(0),
      uint16(0),
      uint16(0),
      uint16(0),
      uint32(0),
      uint32(offset),
      fileName
    ]);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const localDirectory = Buffer.concat(localParts);

  const endOfCentralDirectory = Buffer.concat([
    uint32(0x06054b50),
    uint16(0),
    uint16(0),
    uint16(entries.length),
    uint16(entries.length),
    uint32(centralDirectory.length),
    uint32(localDirectory.length),
    uint16(0)
  ]);

  return Buffer.concat([localDirectory, centralDirectory, endOfCentralDirectory]);
}

export async function exportZip(task: TaskRecord, baseDir: string) {
  const taskDir = getTaskWorkspaceDir(baseDir, task.id);
  const filePath = path.join(taskDir, "product-bundle.zip");

  await mkdir(taskDir, { recursive: true });
  await writeFile(filePath, buildZip(await createZipEntries(task)));

  return {
    zipReady: true,
    zipPath: filePath
  };
}
