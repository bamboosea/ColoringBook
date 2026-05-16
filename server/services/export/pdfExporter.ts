import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { TaskRecord } from "../../types.ts";
import { getTaskWorkspaceDir } from "../../store/fileLayout.ts";
import { createPageArtwork, renderArtworkToPdfCommands } from "../artwork.ts";

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;

type PdfPageSpec = {
  lines: Array<{ text: string; size: number; x: number; y: number }>;
  footer?: string;
  artworkCommands?: string;
};

function sanitizePdfText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, "?");
}

function createTextLine(text: string, size: number, x: number, y: number) {
  return { text, size, x, y };
}

function getAssetFileName(assetPath: string) {
  const normalized = assetPath.replace(/\\/g, "/");
  const segments = normalized.split("/");
  return segments[segments.length - 1] || assetPath;
}

function scaleArtworkCommands(commands: string) {
  return [
    "q",
    "0.16 0 0 0.16 74 118 cm",
    commands,
    "Q"
  ].join("\n");
}

function buildCoverPage(task: TaskRecord, innerPageCount: number): PdfPageSpec {
  const bundleTitle = task.copy.title.trim() || task.name;

  return {
    lines: [
      createTextLine(bundleTitle, 24, 56, 760),
      createTextLine("Printable Coloring Page Bundle", 14, 56, 720),
      createTextLine(`Theme: ${task.theme}`, 12, 56, 664),
      createTextLine(`Audience: ${task.audience}`, 12, 56, 640),
      createTextLine(`Difficulty: ${task.difficulty}`, 12, 56, 616),
      createTextLine(`Platforms: ${task.platforms.join(", ") || "N/A"}`, 12, 56, 592),
      createTextLine(`Included pages: ${innerPageCount}`, 12, 56, 568),
      createTextLine(`Prompt mode: ${task.generation.mode}`, 12, 56, 544),
      createTextLine("Print instructions", 14, 56, 480),
      createTextLine("1. Print at 100% scale on US Letter or A4 paper.", 11, 56, 446),
      createTextLine("2. Use single-sided printing for best coloring results.", 11, 56, 422),
      createTextLine("3. Review line weight and trim margins before listing.", 11, 56, 398)
    ],
    footer: "Cover page"
  };
}

function buildInnerPage(task: TaskRecord, pageIndex: number, totalPages: number): PdfPageSpec {
  const page = task.pages[pageIndex];
  const pageNumber = pageIndex + 1;
  const title = page?.title ?? `Page ${pageNumber}`;
  const assetLabel = page?.assetPath ? getAssetFileName(page.assetPath) : "generated artwork";
  const providerImageUrl = page?.providerImageUrl ?? "N/A";
  const artwork = createPageArtwork(task, page ?? { title }, pageIndex);

  return {
    lines: [
      createTextLine(task.copy.title.trim() || task.name, 18, 56, 792),
      createTextLine(title, 16, 56, 760),
      createTextLine(`Asset file: ${assetLabel}`, 10, 56, 92),
      createTextLine(`Provider image: ${providerImageUrl}`, 10, 56, 74)
    ],
    footer: `Page ${pageIndex + 2} / ${totalPages}`,
    artworkCommands: scaleArtworkCommands(renderArtworkToPdfCommands(artwork))
  };
}

function buildTextStream(page: PdfPageSpec) {
  const commands = ["BT"];

  for (const line of page.lines) {
    commands.push(`/F1 ${line.size} Tf`);
    commands.push(`1 0 0 1 ${line.x} ${line.y} Tm`);
    commands.push(`(${sanitizePdfText(line.text)}) Tj`);
  }

  if (page.footer) {
    commands.push("/F1 10 Tf");
    commands.push("1 0 0 1 56 40 Tm");
    commands.push(`(${sanitizePdfText(page.footer)}) Tj`);
  }

  commands.push("ET");

  if (page.artworkCommands) {
    commands.push(page.artworkCommands);
  }

  return commands.join("\n");
}

function buildPdf(task: TaskRecord) {
  const innerPageCount = task.pages.length > 0 ? task.pages.length : Math.max(1, task.pageCount);
  const pageSpecs: PdfPageSpec[] = [
    buildCoverPage(task, innerPageCount),
    ...Array.from({ length: innerPageCount }, (_, index) =>
      buildInnerPage(task, index, innerPageCount + 1)
    )
  ];
  const fontObjectId = 1;
  const pagesObjectId = 2;
  const firstPageObjectId = 3;
  const infoObjectId = firstPageObjectId + pageSpecs.length * 2;
  const catalogObjectId = infoObjectId + 1;

  const objects = new Map<number, string>();
  objects.set(fontObjectId, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  const pageObjectIds: number[] = [];

  for (const [index, pageSpec] of pageSpecs.entries()) {
    const pageObjectId = firstPageObjectId + index * 2;
    const contentObjectId = pageObjectId + 1;
    const contentStream = buildTextStream(pageSpec);

    objects.set(
      contentObjectId,
      `<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream`
    );
    objects.set(
      pageObjectId,
      [
        "<<",
        "/Type /Page",
        `/Parent ${pagesObjectId} 0 R`,
        `/MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}]`,
        `/Resources << /Font << /F1 ${fontObjectId} 0 R >> >>`,
        `/Contents ${contentObjectId} 0 R`,
        ">>"
      ].join("\n")
    );

    pageObjectIds.push(pageObjectId);
  }

  objects.set(
    pagesObjectId,
    `<< /Type /Pages /Count ${pageSpecs.length} /Kids [${pageObjectIds
      .map((id) => `${id} 0 R`)
      .join(" ")}] >>`
  );
  objects.set(
    infoObjectId,
    `<< /Title (${sanitizePdfText(task.copy.title || task.name)}) /Producer (ColoringPage) >>`
  );
  objects.set(catalogObjectId, `<< /Type /Catalog /Pages ${pagesObjectId} 0 R >>`);

  const orderedObjectIds = [...objects.keys()].sort((left, right) => left - right);
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];

  for (const objectId of orderedObjectIds) {
    offsets[objectId] = pdf.length;
    pdf += `${objectId} 0 obj\n${objects.get(objectId)}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${orderedObjectIds.length + 1}\n`;
  pdf += "0000000000 65535 f \n";

  for (const objectId of orderedObjectIds) {
    pdf += `${String(offsets[objectId]).padStart(10, "0")} 00000 n \n`;
  }

  pdf +=
    `trailer\n<< /Size ${orderedObjectIds.length + 1} /Root ${catalogObjectId} 0 R /Info ${infoObjectId} 0 R >>\n` +
    `startxref\n${xrefOffset}\n%%EOF`;

  return pdf;
}

export async function exportPdf(task: TaskRecord, baseDir: string) {
  const taskDir = getTaskWorkspaceDir(baseDir, task.id);
  const filePath = path.join(taskDir, "printable.pdf");

  await mkdir(taskDir, { recursive: true });
  await writeFile(filePath, buildPdf(task), "utf8");

  return {
    pdfReady: true,
    pdfPath: filePath
  };
}
