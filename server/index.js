import express from "express";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import OpenAI from "openai";
import { extractDocxDataFromBuffer } from "./docxText.js";

const DEFAULT_HATAM_DIR = "C:\\Users\\danbr\\Downloads\\Hatam\\Acts\\";
const DEFAULT_ENGLISH_DIR = "C:\\Users\\danbr\\Downloads\\English\\Acts\\";
const DEFAULT_MASTER_SCRIPT_FILE = "Master Storyboard v5.docx";
const PORT = Number(process.env.HATAM_COMIC_SERVER_PORT ?? 4180);
const IMAGE_MODEL = process.env.HATAM_COMIC_IMAGE_MODEL ?? "gpt-image-2";
const APPROVED_IMAGE_DIR = "approved-images";

const app = express();
app.use(express.json({ limit: "20mb" }));

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const inferBlockNumber = (fileName) => {
  const match =
    fileName.match(/(?:acts?|block|buku|kisah)[^\d]{0,6}(\d{1,2})/i) ??
    fileName.match(/(\d{1,2})/);
  if (!match) {
    return undefined;
  }
  const value = Number(match[1]);
  return Number.isInteger(value) && value >= 1 && value <= 10 ? value : undefined;
};

const resolveHatamDir = (rawDir) => {
  const dir = typeof rawDir === "string" && rawDir.trim() ? rawDir.trim() : DEFAULT_HATAM_DIR;
  return path.resolve(dir);
};

const resolveSourceDir = (rawDir, fallbackDir) => {
  const dir = typeof rawDir === "string" && rawDir.trim() ? rawDir.trim() : fallbackDir;
  return path.resolve(dir);
};

const resolveMasterScriptPath = () => path.resolve(process.cwd(), DEFAULT_MASTER_SCRIPT_FILE);
const resolveApprovedImageDir = () => path.resolve(process.cwd(), APPROVED_IMAGE_DIR);

const slugify = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "untitled";

const formatApprovalStamp = (value) =>
  String(value ?? "")
    .replace(/[^0-9]/g, "")
    .slice(0, 14) || new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14);

app.get("/api/health", (_request, response) => {
  response.json({
    ok: true,
    defaultHatamDir: DEFAULT_HATAM_DIR,
    defaultEnglishDir: DEFAULT_ENGLISH_DIR,
    defaultMasterScriptFile: DEFAULT_MASTER_SCRIPT_FILE,
    imageGenerationConfigured: Boolean(openai),
    imageModel: IMAGE_MODEL
  });
});

const stripVerseNumbers = (value) =>
  String(value ?? "")
    .replace(/(^|\s)\d{1,3}(?=\s|[A-Za-z\u00C0-\u024F\u201c\u201d"'])/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const normalizeName = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const expandPromptCharacters = (characters) => {
  const list = Array.isArray(characters) ? characters.filter(Boolean) : [];
  const normalized = list.map(normalizeName);
  if (normalized.includes("jesus") && normalized.includes("disciples")) {
    return Array.from(
      new Set([
        "Jesus",
        "Peter",
        "Andrew",
        "James son of Zebedee",
        "John son of Zebedee",
        ...list
      ])
    );
  }

  return list;
};

const buildPanelPrompt = (panel, variant, promptContext) => {
  const textBlocks = [];
  const visibleCharacters = expandPromptCharacters(panel.characters);
  const panelSpecificDirectives =
    promptContext?.panelDirectives?.[panel.panelNumber] ?? [];
  const panelTitle =
    variant === "english" ? panel.englishPanelTitle : panel.hatamPanelTitle;
  if (panel.speechBubbles?.length) {
    const bubbles = panel.speechBubbles
      .map((bubble) => {
        const text =
          variant === "english"
            ? stripVerseNumbers(bubble.englishText)
            : stripVerseNumbers(bubble.hatamText);
        return text ? `${bubble.speaker}: ${text}` : null;
      })
      .filter(Boolean);
    if (bubbles.length > 0) {
      textBlocks.push(`Speech bubbles: ${bubbles.join(" | ")}`);
    }
  }

  if (panel.narrationBoxes?.length) {
    const narration = panel.narrationBoxes
      .map((item) =>
        variant === "english"
          ? stripVerseNumbers(item.englishText)
          : stripVerseNumbers(item.hatamText)
      )
      .filter(Boolean);
    if (narration.length > 0) {
      textBlocks.push(`Narration boxes: ${narration.join(" | ")}`);
    }
  }

  return [
    `${panel.panelNumber}: ${panel.sceneDescription}`,
    panelTitle ? `Panel title: ${panelTitle}.` : "",
    `Characters visible: ${visibleCharacters.join(", ") || "none listed"}.`,
    `Primary speaker: ${panel.speaker || "Narrator"}.`,
    panelSpecificDirectives.length
      ? `Required composition: ${panelSpecificDirectives.join(" ")}`
      : "",
    ...textBlocks
  ].join("\n");
};

const buildImagePrompt = (page, variant, globalImageDirection) => {
  const promptContext = page.promptContext ?? {};
  const languageLabel = variant === "english" ? "English" : "Hatam";

  if (page.pageType === "title") {
    const coverWord = variant === "english" ? "ACTS" : "KISAH";

    return [
      `Create a finished portrait-orientation comic-book cover for page ${page.pageNumber}.`,
      `Language version: ${languageLabel}.`,
      "This is a cover image, not a comic interior page.",
      "Style: clean, readable comic storytelling with confident linework, expressive faces, strong composition, bright readable lighting, and canon-level face detail.",
      globalImageDirection ? `Project-wide cultural direction: ${globalImageDirection}` : "",
      promptContext.continuityReminder
        ? `Character continuity rule: ${promptContext.continuityReminder}`
        : "",
      promptContext.referenceSheets?.length
        ? `Canonical reference sheets to follow: ${promptContext.referenceSheets.join("; ")}.`
        : "",
      promptContext.characterNotes?.length
        ? `Canonical character notes: ${promptContext.characterNotes.join(" | ")}`
        : "",
      promptContext.sceneDirectives?.length
        ? `Scene-specific continuity directions: ${promptContext.sceneDirectives.join(" ")}`
        : "",
      "Design a bold, iconic cover image for the Book of Acts in the established Hatam Bible Comics visual universe.",
      "Use a strong single-cover composition with no panel borders, no speech bubbles, no narration boxes, and no interior-page layout.",
      "The cover may feature Jesus, the disciples, or a dramatic Acts-themed symbolic composition, but recurring characters must remain exactly on-model with their canonical reference sheets.",
      "Important: the only visible text anywhere on the cover must be the single word title.",
      `Important: the only visible text on this version is \"${coverWord}\".`,
      "Important: do not include subtitles, issue numbers, captions, credits, logos, extra headers, verse references, or any other words.",
      promptContext.visualRequirements?.length
        ? `Visual requirements: ${promptContext.visualRequirements.join(", ")}.`
        : "",
      page.promptPatch ? `Additional art direction: ${page.promptPatch}` : ""
    ]
      .filter(Boolean)
      .join("\n");
  }

  const panelPrompts = (page.panels ?? [])
    .map((panel) => buildPanelPrompt(panel, variant, promptContext))
    .join("\n\n");

  return [
    `Create a finished two-panel comic page in portrait orientation for page ${page.pageNumber} titled "${page.title}".`,
    `Language version: ${languageLabel}.`,
    "Style: clean, readable comic storytelling with confident linework, expressive faces, strong composition, clear panel separation, and canon-level face detail.",
    globalImageDirection ? `Project-wide cultural direction: ${globalImageDirection}` : "",
    promptContext.continuityReminder
      ? `Character continuity rule: ${promptContext.continuityReminder}`
      : "",
    promptContext.referenceSheets?.length
      ? `Canonical reference sheets to follow: ${promptContext.referenceSheets.join("; ")}.`
      : "",
    promptContext.characterNotes?.length
      ? `Canonical character notes: ${promptContext.characterNotes.join(" | ")}`
      : "",
    promptContext.sceneDirectives?.length
      ? `Scene-specific continuity directions: ${promptContext.sceneDirectives.join(" ")}`
      : "",
    "Important: recurring named characters must match their canonical reference sheets exactly, especially Jesus and the first disciples.",
    "Important: treat the canonical reference sheets as exact identity targets, not loose inspiration, for face shape, age, hair length, hair color, beard color, expression, and clothing silhouette.",
    "Important: do not duplicate disciple faces, hair, beards, body types, or clothing colors; visible disciples must read as distinct individuals rather than clones.",
    "Important: if a scene includes Jesus with disciples, depict named canonical disciples rather than an anonymous generic ring of followers whenever the composition allows.",
    "Important: in Jesus-with-disciples teaching scenes, keep at least three disciples clearly visible and readable as individuals, not just cropped heads at the edge of the frame.",
    "Important: prefer Peter, Andrew, James son of Zebedee, and John son of Zebedee as the visible disciple lineup in early Acts teaching scenes, and make each one visually distinct.",
    "Important: when disciples ask Jesus a question, make the composition read as a conversation with a visible questioner, visible listeners, and a clear answering posture from Jesus.",
    "Important: preserve detailed facial drawing. Do not simplify Jesus or the disciples into lower-detail generic faces, younger-looking faces, or smoothed-over expressions.",
    promptContext.visualRequirements?.length
      ? `Visual requirements: ${promptContext.visualRequirements.join(", ")}.`
      : "",
    "Make it suitable for review and downstream layout work.",
    "Important: include the requested characters, actions, and emotional beats from each panel.",
    "Important: leave readable space for dialogue and narration, and render the supplied dialogue and narration text inside speech balloons or narration boxes when possible.",
    "Important: do not invent decorative page headers, panel-number labels, or borrowed panel titles from other pages. Only include text that belongs to the current page's dialogue or narration.",
    "Important: preserve the order of the two panels from top to bottom.",
    page.promptPatch ? `Additional art direction: ${page.promptPatch}` : "",
    "",
    "Panel breakdown:",
    panelPrompts
  ]
    .filter(Boolean)
    .join("\n");
};

const resolveReferenceImageUploads = (promptContext) => {
  const rawPaths = Array.isArray(promptContext?.referenceImagePaths)
    ? promptContext.referenceImagePaths
    : [];

  return rawPaths
    .map((relativePath) => path.resolve(process.cwd(), relativePath))
    .filter((absolutePath, index, all) => all.indexOf(absolutePath) === index)
    .filter((absolutePath) => fsSync.existsSync(absolutePath))
    .slice(0, 6)
    .map((absolutePath) => fsSync.createReadStream(absolutePath));
};

const generateImageWithReferences = async ({
  prompt,
  promptContext
}) => {
  const referenceImages = resolveReferenceImageUploads(promptContext);

  if (referenceImages.length === 0) {
    return openai.images.generate({
      model: IMAGE_MODEL,
      prompt,
      size: "1024x1536",
      quality: "high",
      output_format: "png",
      moderation: "auto"
    });
  }

  try {
    return await openai.images.edit({
      model: IMAGE_MODEL,
      image: referenceImages,
      prompt: `${prompt}\n\nUse the provided reference image set as mandatory canon for recurring characters and costume continuity.`,
      input_fidelity: "high",
      size: "1024x1536",
      quality: "high",
      output_format: "png"
    });
  } catch (error) {
    return openai.images.generate({
      model: IMAGE_MODEL,
      prompt,
      size: "1024x1536",
      quality: "high",
      output_format: "png",
      moderation: "auto"
    });
  }
};

app.post("/api/generate-page-image", async (request, response) => {
  if (!openai) {
    response.status(400).json({
      error:
        "OPENAI_API_KEY is not configured for the local server. Set it before generating real images."
    });
    return;
  }

  const { page, variant, globalImageDirection, promptContext } = request.body ?? {};
  if (!page || (variant !== "english" && variant !== "hatam")) {
    response.status(400).json({
      error: "Request must include a page object and an image variant of english or hatam."
    });
    return;
  }

  try {
    const prompt = buildImagePrompt(
      {
        ...page,
        promptContext
      },
      variant,
      globalImageDirection
    );
    const result = await generateImageWithReferences({
      prompt,
      promptContext
    });

    const imageBase64 = result.data?.[0]?.b64_json;
    if (!imageBase64) {
      throw new Error("OpenAI did not return image data.");
    }

    response.json({
      mimeType: "image/png",
      imageBase64,
      model: IMAGE_MODEL,
      prompt
    });
  } catch (error) {
    response.status(500).json({
      error: error instanceof Error ? error.message : "Unknown image generation error"
    });
  }
});

app.post("/api/save-approved-images", async (request, response) => {
  const {
    pageNumber,
    pageTitle,
    approvedAt,
    englishImageBase64,
    hatamImageBase64
  } = request.body ?? {};

  if (
    !Number.isInteger(pageNumber) ||
    typeof pageTitle !== "string" ||
    !pageTitle.trim() ||
    typeof englishImageBase64 !== "string" ||
    typeof hatamImageBase64 !== "string"
  ) {
    response.status(400).json({
      error:
        "Request must include pageNumber, pageTitle, englishImageBase64, and hatamImageBase64."
    });
    return;
  }

  try {
    const safePage = `page-${String(pageNumber).padStart(3, "0")}`;
    const safeTitle = slugify(pageTitle);
    const approvalStamp = formatApprovalStamp(approvedAt);
    const outputDir = path.join(resolveApprovedImageDir(), `${safePage}-${safeTitle}`);
    await fs.mkdir(outputDir, { recursive: true });

    const englishFileName = `${safePage}_${safeTitle}_approved_${approvalStamp}_english.png`;
    const hatamFileName = `${safePage}_${safeTitle}_approved_${approvalStamp}_hatam.png`;
    const englishAbsolutePath = path.join(outputDir, englishFileName);
    const hatamAbsolutePath = path.join(outputDir, hatamFileName);

    await fs.writeFile(englishAbsolutePath, Buffer.from(englishImageBase64, "base64"));
    await fs.writeFile(hatamAbsolutePath, Buffer.from(hatamImageBase64, "base64"));

    response.json({
      saved: true,
      directory: outputDir,
      englishFilePath: englishAbsolutePath,
      hatamFilePath: hatamAbsolutePath,
      englishFileName,
      hatamFileName
    });
  } catch (error) {
    response.status(500).json({
      error: error instanceof Error ? error.message : "Unknown approved image save error"
    });
  }
});

const sendSourceDocs = async (targetDir, response) => {
  try {
    const entries = await fs.readdir(targetDir, { withFileTypes: true });
    const docxFiles = entries.filter(
      (entry) =>
        entry.isFile() &&
        entry.name.toLowerCase().endsWith(".docx") &&
        !entry.name.startsWith("~$")
    );

    const docs = await Promise.all(
      docxFiles.map(async (entry) => {
        const absolutePath = path.join(targetDir, entry.name);
        const buffer = await fs.readFile(absolutePath);
        const parsed = await extractDocxDataFromBuffer(buffer, entry.name);
        return {
          id: `source-${entry.name}`,
          fileName: entry.name,
          absolutePath,
          inferredBlockNumber: inferBlockNumber(entry.name),
          importedAt: new Date().toISOString(),
          ...parsed
        };
      })
    );

    response.json({
      directory: targetDir,
      count: docs.length,
      docs
    });
  } catch (error) {
    response.status(500).json({
      error: error instanceof Error ? error.message : "Unknown server error",
      directory: targetDir
    });
  }
};

app.get("/api/hatam-docx", async (request, response) => {
  const targetDir = resolveHatamDir(request.query.dir);
  await sendSourceDocs(targetDir, response);
});

app.get("/api/source-docx", async (request, response) => {
  const targetDir = resolveSourceDir(request.query.dir, DEFAULT_ENGLISH_DIR);
  await sendSourceDocs(targetDir, response);
});

app.get("/api/master-script", async (_request, response) => {
  const absolutePath = resolveMasterScriptPath();

  try {
    const buffer = await fs.readFile(absolutePath);
    const parsed = await extractDocxDataFromBuffer(buffer, DEFAULT_MASTER_SCRIPT_FILE);
    response.json({
      doc: {
        id: `source-${DEFAULT_MASTER_SCRIPT_FILE}`,
        fileName: DEFAULT_MASTER_SCRIPT_FILE,
        absolutePath,
        inferredBlockNumber: undefined,
        importedAt: new Date().toISOString(),
        ...parsed
      }
    });
  } catch (error) {
    response.status(500).json({
      error: error instanceof Error ? error.message : "Unknown master script error",
      file: absolutePath
    });
  }
});

app.listen(PORT, () => {
  console.log(`Hatam comic local server listening on http://localhost:${PORT}`);
});
