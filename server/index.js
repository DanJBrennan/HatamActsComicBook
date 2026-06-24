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
const IMAGE_SIZE = process.env.HATAM_COMIC_IMAGE_SIZE ?? "2160x3024";
const APPROVED_IMAGE_DIR = "approved-images";
const JSON_BODY_LIMIT = process.env.HATAM_COMIC_JSON_LIMIT ?? "80mb";

const app = express();
app.use(express.json({ limit: JSON_BODY_LIMIT }));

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
const toApprovedImageUrl = (relativePath) =>
  `http://localhost:${PORT}/${APPROVED_IMAGE_DIR}/${relativePath
    .split(path.sep)
    .map((segment) => encodeURIComponent(segment))
    .join("/")}`;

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

const detectImageVariantFromFileName = (fileName) => {
  const normalized = String(fileName ?? "").toLowerCase();
  if (normalized.includes("english")) {
    return "english";
  }
  if (normalized.includes("hatam")) {
    return "hatam";
  }
  return null;
};

app.use(`/${APPROVED_IMAGE_DIR}`, express.static(resolveApprovedImageDir()));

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

app.get("/api/approved-images", async (_request, response) => {
  try {
    const approvedRoot = resolveApprovedImageDir();
    const directoryEntries = await fs.readdir(approvedRoot, { withFileTypes: true }).catch(
      (error) => {
        if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
          return [];
        }
        throw error;
      }
    );

    const pages = {};
    for (const entry of directoryEntries) {
      if (!entry.isDirectory()) {
        continue;
      }

      const pageDirMatch = entry.name.match(/^page-(\d{3})-/i);
      if (!pageDirMatch) {
        continue;
      }

      const pageNumber = Number(pageDirMatch[1]);
      const files = await fs.readdir(path.join(approvedRoot, entry.name), {
        withFileTypes: true
      });

      const variants = {
        english: null,
        hatam: null
      };

      for (const fileEntry of files) {
        if (!fileEntry.isFile() || !fileEntry.name.toLowerCase().endsWith(".png")) {
          continue;
        }

        const match = fileEntry.name.match(/_approved_(\d{14})_(english|hatam)\.png$/i);
        if (!match) {
          continue;
        }

        const [, approvalStamp, variant] = match;
        const relativePath = path.join(entry.name, fileEntry.name);
        const nextValue = {
          approvalStamp,
          fileName: fileEntry.name,
          relativePath,
          url: toApprovedImageUrl(relativePath)
        };

        if (
          !variants[variant] ||
          approvalStamp > variants[variant].approvalStamp
        ) {
          variants[variant] = nextValue;
        }
      }

      if (!variants.english || !variants.hatam) {
        for (const fileEntry of files) {
          if (!fileEntry.isFile() || !fileEntry.name.toLowerCase().endsWith(".png")) {
            continue;
          }

          const inferredVariant = detectImageVariantFromFileName(fileEntry.name);
          if (!inferredVariant || variants[inferredVariant]) {
            continue;
          }

          const relativePath = path.join(entry.name, fileEntry.name);
          variants[inferredVariant] = {
            approvalStamp: "legacy",
            fileName: fileEntry.name,
            relativePath,
            url: toApprovedImageUrl(relativePath)
          };
        }
      }

      if (variants.english || variants.hatam) {
        pages[pageNumber] = variants;
      }
    }

    response.json({ pages });
  } catch (error) {
    response.status(500).json({
      error: error instanceof Error ? error.message : "Unknown approved image index error"
    });
  }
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
  const hatamVisualAnchor =
    "Important: all human figures must read unmistakably as Hatam/Papuan people with darker brown Papuan skin tones, Papuan facial structure, and Papuan hair texture. Do not drift toward pale skin, fair complexions, Euro-American faces, or generic lighter Mediterranean Bible-art defaults.";
  const antiBleachingAnchor =
    "Important: do not let lighting, highlights, or painterly rendering bleach characters into lighter complexions. Preserve rich darker Hatam/Papuan complexion in both key characters and background crowds.";
  const antiGenericBibleAnchor =
    "Important: avoid generic Westernized or standard Bible-movie faces. Use the canon sheets as identity locks so recurring characters and extras still feel specifically Hatam rather than vaguely ancient-near-east.";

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
      hatamVisualAnchor,
      antiBleachingAnchor,
      antiGenericBibleAnchor,
      "Design a bold, iconic cover image for the Book of Acts in the established Hatam Bible Comics visual universe.",
      "Use a strong single-cover composition with no panel borders, no speech bubbles, no narration boxes, and no interior-page layout.",
      "The cover may feature Jesus, the disciples, or a dramatic Acts-themed symbolic composition, but recurring characters must remain exactly on-model with their canonical reference sheets.",
      "Important: this front cover must contain exactly five human figures total, no more and no less.",
      "Important: the only human figures allowed anywhere in the image are Jesus, Peter, Paul, James son of Zebedee, and John son of Zebedee.",
      "Important: Jesus must be centered in the foreground, Peter must appear at upper left, James son of Zebedee at upper right, Paul at lower left holding scrolls, and John son of Zebedee at lower right.",
      "Important: do not add any other disciples, crowds, bystanders, guards, city pedestrians, sailors, passengers, silhouettes, or tiny background figures.",
      "Important: the ship must contain no people at all.",
      "Important: the Jerusalem city backdrop must contain no people at all.",
      "Important: if an extra person would appear in the background, omit that person entirely and leave the area as architecture, sky, landscape, or light.",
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

  if (page.pageType === "back_cover") {
    return [
      `Create a finished portrait-orientation back cover for page ${page.pageNumber} titled "${page.title}".`,
      `Language version: ${languageLabel}.`,
      "This is a back cover image, not a comic interior page.",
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
      hatamVisualAnchor,
      antiBleachingAnchor,
      antiGenericBibleAnchor,
      "Design the back cover as a commission scene for Hatam readers: a strong sense that Hatam people are being called and sent to carry the gospel outward.",
      "Important: Jesus must not be physically visible anywhere on the back cover.",
      "Important: the Holy Spirit should be visibly present in the composition as a clear sign of divine sending and empowerment.",
      "Use a two-part back-cover layout: the top two-thirds should be a designed commission scene, and the bottom third should feature the open Bible with Acts 1:8.",
      "The top two-thirds should show Hatam people receiving a sense of calling, mission, and gospel movement outward, with visual energy of sending, witness, and obedience.",
      "The bottom third should be an open Bible presentation that feels weighty, sacred, and mission-defining rather than casual decoration.",
      variant === "english"
        ? "Important: remove the 'Design Notes / Reviewer Guidance' section entirely. Do not show that heading, its instructions, or the ruled note lines."
        : "",
      variant === "english"
        ? "Important: keep the overall commission layout intact and preserve Acts 1:8 as the key textual anchor on the open Bible."
        : "",
      variant === "hatam"
        ? "Important: remove all visible text from the Hatam back cover except the words of Acts 1:8 in approved Hatam."
        : "",
      variant === "hatam"
        ? "Do not include headings, captions, reviewer notes, guidance boxes, bottom banner text, bullet lists, or any other written text anywhere on the page besides Acts 1:8 in Hatam."
        : "",
      variant === "hatam"
        ? "Present Acts 1:8 in Hatam prominently and reverently, like a great commission declaration, ideally on the open book as the single textual focus of the back cover."
        : "",
      variant === "hatam"
        ? "Keep the artwork and symbolic scenes, but make Acts 1:8 in Hatam the only visible text on the page."
        : "",
      variant === "hatam"
        ? "Keep the Acts 1:8 text entirely on one side of the open book or page spread. Do not split the verse across both facing pages."
        : "",
      variant === "hatam"
        ? "The opposite side of the open book should remain blank or purely decorative with no text."
        : "",
      variant === "english"
        ? "Keep Acts 1:8 confined to the open Bible in the bottom third, and do not add reviewer notes, guidance boxes, or extra back-cover blocks elsewhere."
        : "",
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
    hatamVisualAnchor,
    antiBleachingAnchor,
    antiGenericBibleAnchor,
    "Important: recurring named characters must match their canonical reference sheets exactly, especially Jesus and the first disciples.",
    "Important: treat the canonical reference sheets as exact identity targets, not loose inspiration, for face shape, age, hair length, hair color, beard color, expression, and clothing silhouette.",
    "Important: keep the whole cast in the same Hatam/Papuan complexion family. Do not make featured elders, priests, messengers, or apostles noticeably lighter-skinned than the established canon unless a reference sheet explicitly requires it.",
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
      size: IMAGE_SIZE,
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
      size: IMAGE_SIZE,
      quality: "high",
      output_format: "png"
    });
  } catch (error) {
    return openai.images.generate({
      model: IMAGE_MODEL,
      prompt,
      size: IMAGE_SIZE,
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
