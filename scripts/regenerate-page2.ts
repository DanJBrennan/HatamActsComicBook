import fs from "node:fs/promises";
import path from "node:path";
import { extractDocxDataFromBuffer } from "../server/docxText.js";
import { fileURLToPath } from "node:url";
import { defaultGlobalImageDirection } from "../src/constants/imageDirection.js";
import { buildProjectFromMasterStoryboard } from "../src/services/masterStoryboardProject.js";
import { buildPageImagePromptContext } from "../src/utils/canonPrompting.js";
import type { SourceDocument } from "../src/types/models.js";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const masterScriptPath = path.join(rootDir, "Master Storyboard v4.docx");
const outputDir = path.join(rootDir, ".codex", "art-review", "page2");

const ensureOutputDir = async () => {
  await fs.mkdir(outputDir, { recursive: true });
};

const loadSourceDoc = async (): Promise<SourceDocument> => {
  const buffer = await fs.readFile(masterScriptPath);
  const parsed = await extractDocxDataFromBuffer(buffer, path.basename(masterScriptPath));
  return {
    id: "source-master-storyboard-v4",
    fileName: path.basename(masterScriptPath),
    inferredBlockNumber: undefined,
    importedAt: new Date().toISOString(),
    ...parsed
  };
};

const writeBase64Png = async (filePath: string, base64: string) => {
  await fs.writeFile(filePath, Buffer.from(base64, "base64"));
};

const generateVariant = async (
  page: ReturnType<typeof buildProjectFromMasterStoryboard>["blocks"][number]["pages"][number],
  variant: "english" | "hatam"
) => {
  const promptContext = buildPageImagePromptContext(page);
  const response = await fetch("http://localhost:4180/api/generate-page-image", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      page,
      variant,
      globalImageDirection: defaultGlobalImageDirection,
      promptContext
    })
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? `Image generation failed for ${variant}.`);
  }

  const payload = (await response.json()) as {
    imageBase64: string;
    prompt: string;
    model?: string;
  };

  const imagePath = path.join(outputDir, `page2-${variant}.png`);
  const promptPath = path.join(outputDir, `page2-${variant}-prompt.txt`);
  await writeBase64Png(imagePath, payload.imageBase64);
  await fs.writeFile(promptPath, payload.prompt, "utf8");

  return {
    imagePath,
    promptPath,
    model: payload.model ?? "unknown",
    promptContext
  };
};

const main = async () => {
  await ensureOutputDir();
  const sourceDoc = await loadSourceDoc();
  const project = buildProjectFromMasterStoryboard(sourceDoc);
  const page = project.blocks.flatMap((block) => block.pages).find((item) => item.pageNumber === 2);

  if (!page) {
    throw new Error("Page 2 was not found in the master storyboard.");
  }

  const english = await generateVariant(page, "english");
  const hatam = await generateVariant(page, "hatam");

  const summary = {
    pageTitle: page.title,
    panelTitles: page.panels.map((panel) => ({
      panelNumber: panel.panelNumber,
      englishPanelTitle: panel.englishPanelTitle,
      characters: panel.characters
    })),
    english,
    hatam
  };

  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
};

await main();
