import fs from "node:fs/promises";
import path from "node:path";
import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph
} from "docx";
import { extractDocxDataFromBuffer } from "../server/docxText.js";

const workspaceRoot = process.cwd();
const storyBlocksPath = path.join(workspaceRoot, "src", "data", "storyBlocks.ts");
const englishDocsDir = path.join(process.env.USERPROFILE, "Downloads", "English", "Acts");
const hatamDocsDir = path.join(process.env.USERPROFILE, "Downloads", "Hatam", "Acts");
const outputPath = path.join(
  workspaceRoot,
  "Hatam_Acts_Script_Storyboard_Review.docx"
);

const normalizeWhitespace = (value) => value.replace(/\s+/g, " ").trim();

const parseVerseRange = (value) => {
  const compact = value.replace(/\s+/g, " ").trim();
  const match = compact.match(/^([1-3]?\s?[A-Za-z]+)\s+(\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/i);
  if (!match) {
    return null;
  }

  const [, book, startChapter, startVerse, maybeEndChapter, maybeEndVerse] = match;
  return {
    start: {
      book,
      chapter: Number(startChapter),
      verse: Number(startVerse)
    },
    end: {
      book,
      chapter: maybeEndChapter ? Number(maybeEndChapter) : Number(startChapter),
      verse: maybeEndVerse ? Number(maybeEndVerse) : Number(startVerse)
    }
  };
};

const compareVerseReferences = (left, right) => {
  if (left.chapter !== right.chapter) {
    return left.chapter - right.chapter;
  }
  return left.verse - right.verse;
};

const isReferenceInRange = (reference, range) =>
  compareVerseReferences(reference, range.start) >= 0 &&
  compareVerseReferences(reference, range.end) <= 0;

const formatVerseRange = (range) => {
  const { start, end } = range;
  if (start.chapter === end.chapter) {
    return `${start.book} ${start.chapter}:${start.verse}-${end.verse}`;
  }
  return `${start.book} ${start.chapter}:${start.verse}-${end.chapter}:${end.verse}`;
};

const expandVerseRange = (range) => {
  const results = [];
  for (let chapter = range.start.chapter; chapter <= range.end.chapter; chapter += 1) {
    const startVerse = chapter === range.start.chapter ? range.start.verse : 1;
    const endVerse = chapter === range.end.chapter ? range.end.verse : startVerse + 200;
    for (let verse = startVerse; verse <= endVerse; verse += 1) {
      results.push({ book: range.start.book, chapter, verse });
      if (chapter === range.end.chapter && verse === range.end.verse) {
        return results;
      }
    }
  }
  return results;
};

const chunkVerseRange = (range, parts) => {
  const verses = expandVerseRange(range);
  if (verses.length === 0 || parts <= 0) {
    return [];
  }

  const size = Math.ceil(verses.length / parts);
  const chunks = [];

  for (let index = 0; index < verses.length; index += size) {
    const chunk = verses.slice(index, index + size);
    if (chunk.length > 0) {
      chunks.push({
        start: chunk[0],
        end: chunk[chunk.length - 1]
      });
    }
  }

  while (chunks.length < parts && chunks.length > 0) {
    chunks.push(chunks[chunks.length - 1]);
  }

  return chunks.slice(0, parts);
};

const quotePattern = /["\u201c]([\s\S]*?)["\u201d]/g;

const extractQuoteMatches = (value) =>
  Array.from(value.matchAll(quotePattern))
    .map((match) => ({
      text: normalizeWhitespace(match[1] ?? ""),
      fullText: `"${normalizeWhitespace(match[1] ?? "")}"`,
      start: match.index ?? 0,
      end: (match.index ?? 0) + match[0].length
    }))
    .filter((item) => item.text);

const extractNarrationRemainderText = (value) =>
  normalizeWhitespace(value.replace(quotePattern, " "));

const titleCase = (value) =>
  value
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());

const normalizeSpeakerLabel = (value, fallbackSpeaker) => {
  const normalized = value.replace(/\s+/g, " ").trim().toLowerCase();

  if (!normalized) {
    return fallbackSpeaker;
  }
  if (normalized === "he" || normalized === "him" || normalized === "his") {
    return fallbackSpeaker;
  }
  if (normalized === "they" || normalized === "them" || normalized === "their") {
    return fallbackSpeaker === "Jesus" ? "Disciples" : "Crowd";
  }
  if (normalized === "the disciples") return "Disciples";
  if (normalized === "the apostles") return "Apostles";
  if (normalized === "the crowd") return "Crowd";
  if (normalized === "the people") return "People";
  if (normalized === "the jews") return "Jews";
  if (normalized === "the believers") return "Believers";
  if (normalized === "the brothers") return "Believers";
  if (normalized === "the church") return "Believers";
  if (normalized === "an angel" || normalized === "the angel") return "Angel";
  if (normalized === "two men" || normalized === "the two men") return "Heavenly Messengers";
  if (normalized === "peter and john") return "Peter and John";
  if (normalized === "paul and silas") return "Paul and Silas";
  return titleCase(normalized);
};

const speechVerbPattern =
  "(?:said|asked|answered|replied|ordered|commanded|cried|called|declared|told|warned|explained|proclaimed|preached|shouted|testified|wrote)";

const inferSpeakerFromContext = (verseText, quote, fallbackSpeaker) => {
  const before = verseText.slice(Math.max(0, quote.start - 140), quote.start);
  const after = verseText.slice(quote.end, Math.min(verseText.length, quote.end + 140));

  const beforeMatch =
    before.match(
      new RegExp(
        `([A-Za-z][A-Za-z\\s'-]{0,60}?)\\s+${speechVerbPattern}(?:\\s+to\\s+[A-Za-z][A-Za-z\\s'-]{0,40})?\\s*,?\\s*$`,
        "i"
      )
    ) ??
    before.match(
      new RegExp(
        `([A-Za-z][A-Za-z\\s'-]{0,60}?)\\s*,\\s*(?:${speechVerbPattern})\\s*$`,
        "i"
      )
    );

  if (beforeMatch?.[1]) {
    return normalizeSpeakerLabel(beforeMatch[1], fallbackSpeaker);
  }

  const afterMatch = after.match(
    new RegExp(
      `^\\s*,?\\s*([A-Za-z][A-Za-z\\s'-]{0,60}?)\\s+${speechVerbPattern}\\b`,
      "i"
    )
  );

  if (afterMatch?.[1]) {
    return normalizeSpeakerLabel(afterMatch[1], fallbackSpeaker);
  }

  return fallbackSpeaker;
};

const extractStoryBlocks = async () => {
  const source = await fs.readFile(storyBlocksPath, "utf8");
  const startToken = "export const storyBlocks: StoryBlockPlan[] = ";
  const endToken = "\n];\n\nexport const getStoryPanelDescription";
  const startIndex = source.indexOf(startToken);
  const endIndex = source.indexOf(endToken);

  if (startIndex === -1 || endIndex === -1) {
    throw new Error("Could not locate storyBlocks in src/data/storyBlocks.ts");
  }

  const arrayLiteral = source
    .slice(startIndex + startToken.length, endIndex + 2)
    .trim();

  return Function(`"use strict"; return (${arrayLiteral});`)();
};

const loadSourceDocs = async (directory) => {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".docx"))
    .sort((left, right) =>
      left.name.localeCompare(right.name, undefined, { numeric: true, sensitivity: "base" })
    );

  const loaded = await Promise.all(
    files.map(async (entry) => {
      const absolutePath = path.join(directory, entry.name);
      try {
        const buffer = await fs.readFile(absolutePath);
        const extracted = await extractDocxDataFromBuffer(buffer, entry.name);
        const chapterMatch = entry.name.match(/Acts\s+(\d{1,3})/i);

        return {
          fileName: entry.name,
          absolutePath,
          chapter: chapterMatch ? Number(chapterMatch[1]) : undefined,
          ...extracted
        };
      } catch (error) {
        console.warn(`Skipping invalid DOCX: ${absolutePath}`);
        console.warn(String(error));
        return null;
      }
    })
  );

  return loaded.filter(Boolean);
};

const chapterOverlapsRange = (chapter, range) =>
  chapter !== undefined &&
  chapter >= range.start.chapter &&
  chapter <= range.end.chapter;

const paragraphTitleForRange = (titles, range) =>
  titles.find((title) =>
    isReferenceInRange(
      { book: "Acts", chapter: title.chapter, verse: title.verse },
      range
    )
  )?.text ?? "";

const buildPanelScript = ({
  panelRange,
  panelSpeaker,
  englishVerses,
  hatamVerses
}) => {
  const hatamByReference = new Map(hatamVerses.map((verse) => [verse.reference, verse]));
  const englishNarrationParts = [];
  const hatamNarrationParts = [];
  const speechLines = [];

  englishVerses.forEach((englishVerse) => {
    const hatamVerse = hatamByReference.get(englishVerse.reference);
    const englishQuotes = extractQuoteMatches(englishVerse.text);
    const hatamQuotes = extractQuoteMatches(hatamVerse?.text ?? "");
    const englishNarration = extractNarrationRemainderText(englishVerse.text);
    const hatamNarration = extractNarrationRemainderText(hatamVerse?.text ?? "");

    if (englishNarration) {
      englishNarrationParts.push({
        reference: englishVerse.reference,
        text: englishNarration
      });
    }

    if (hatamNarration) {
      hatamNarrationParts.push({
        reference: englishVerse.reference,
        text: hatamNarration
      });
    }

    englishQuotes.forEach((quote, quoteIndex) => {
      speechLines.push({
        order: speechLines.length + 1,
        speaker: inferSpeakerFromContext(englishVerse.text, quote, panelSpeaker),
        reference: englishVerse.reference,
        englishText: quote.fullText,
        hatamText: hatamQuotes[quoteIndex]?.fullText ?? ""
      });
    });
  });

  return {
    rangeText: formatVerseRange(panelRange),
    englishNarration: englishNarrationParts,
    hatamNarration: hatamNarrationParts,
    speechLines
  };
};

const paragraph = (text) => new Paragraph(text);

const buildDocument = (storyBlocks, englishDocs, hatamDocs) => {
  let pageNumber = 1;

  const sections = [
    {
      properties: {},
      children: [
        new Paragraph({
          text: "Hatam Acts Script Storyboard Review",
          heading: HeadingLevel.TITLE
        }),
        paragraph(
          "This review document lists each panel's visual instruction together with the currently mapped narration and direct speech in order."
        ),
        paragraph(
          "Use this document to check speaker attribution, verse boundaries, quote order, and whether the selected lines fit the scene well."
        )
      ]
    }
  ];

  storyBlocks.forEach((block, blockIndex) => {
    const blockRange = parseVerseRange(block.scriptureRange);
    if (!blockRange) {
      return;
    }

    const matchingEnglishDocs = englishDocs.filter((doc) =>
      chapterOverlapsRange(doc.chapter, blockRange)
    );
    const matchingHatamDocs = hatamDocs.filter((doc) =>
      chapterOverlapsRange(doc.chapter, blockRange)
    );
    const englishVerses = matchingEnglishDocs.flatMap((doc) => doc.verses);
    const hatamVerses = matchingHatamDocs.flatMap((doc) => doc.verses);
    const englishTitles = matchingEnglishDocs.flatMap((doc) => doc.paragraphTitles);
    const hatamTitles = matchingHatamDocs.flatMap((doc) => doc.paragraphTitles);
    const panelCount = block.pages.length * 2;
    const panelRanges = chunkVerseRange(blockRange, panelCount);
    let absolutePanelIndex = 0;

    sections.push({
      properties: {},
      children: [
        new Paragraph({
          text: `Block ${blockIndex + 1}: ${block.englishTitle}`,
          heading: HeadingLevel.HEADING_1
        }),
        paragraph(`Scripture range: ${block.scriptureRange}`),
        paragraph(`Overview: ${block.overview}`),
        paragraph(`Goal: ${block.goal}`),
        paragraph(`Layout strategy: ${block.layoutStrategy}`),
        ...block.pages.flatMap((pagePlan) => {
          const currentPageNumber = pageNumber++;
          const pageChildren = [
            new Paragraph({
              text: `Page ${currentPageNumber}: ${block.englishTitle} ${pagePlan.titleSuffix}`,
              heading: HeadingLevel.HEADING_2
            })
          ];

          pagePlan.panelDescriptions.forEach((panelDescription, panelIndex) => {
            const panelRange = panelRanges[absolutePanelIndex];
            const panelSpeaker = pagePlan.panelSpeakers[panelIndex];
            absolutePanelIndex += 1;

            const matchingEnglishVerses = englishVerses.filter((verse) =>
              panelRange
                ? isReferenceInRange(
                    { book: "Acts", chapter: verse.chapter, verse: verse.verse },
                    panelRange
                  )
                : false
            );
            const matchingHatamVerses = hatamVerses.filter((verse) =>
              panelRange
                ? isReferenceInRange(
                    { book: "Acts", chapter: verse.chapter, verse: verse.verse },
                    panelRange
                  )
                : false
            );
            const script = buildPanelScript({
              panelRange,
              panelSpeaker,
              englishVerses: matchingEnglishVerses,
              hatamVerses: matchingHatamVerses
            });
            const englishTitle = panelRange
              ? paragraphTitleForRange(englishTitles, panelRange)
              : "";
            const hatamTitle = panelRange
              ? paragraphTitleForRange(hatamTitles, panelRange)
              : "";

            pageChildren.push(
              new Paragraph({
                text: `Panel ${currentPageNumber}.${panelIndex + 1}`,
                heading: HeadingLevel.HEADING_3
              }),
              paragraph(`Visual: ${panelDescription}`),
              paragraph(`Planned primary speaker: ${panelSpeaker}`),
              paragraph(`Panel range: ${script.rangeText}`),
              ...(englishTitle ? [paragraph(`English panel title: ${englishTitle}`)] : []),
              ...(hatamTitle ? [paragraph(`Hatam panel title: ${hatamTitle}`)] : []),
              ...(script.englishNarration.length > 0
                ? script.englishNarration.map((item, index) =>
                    paragraph(
                      `Narration ${index + 1} (English - ${item.reference}): "${item.text}"`
                    )
                  )
                : []),
              ...(script.hatamNarration.length > 0
                ? script.hatamNarration.map((item, index) =>
                    paragraph(
                      `Narration ${index + 1} (Hatam - ${item.reference}): "${item.text}"`
                    )
                  )
                : []),
              ...(script.speechLines.length > 0
                ? script.speechLines.flatMap((line) => [
                    paragraph(
                      `${line.speaker} (Speech Bubble ${line.order} - ${line.reference} - English): ${line.englishText}`
                    ),
                    paragraph(
                      `${line.speaker} (Speech Bubble ${line.order} - ${line.reference} - Hatam): ${line.hatamText || "[No Hatam quote extracted]"}`
                    )
                  ])
                : [paragraph("Speech bubbles: none mapped for this panel.")])
            );
          });

          return pageChildren;
        })
      ]
    });
  });

  return new Document({ sections });
};

const storyBlocks = await extractStoryBlocks();
const [englishDocs, hatamDocs] = await Promise.all([
  loadSourceDocs(englishDocsDir),
  loadSourceDocs(hatamDocsDir)
]);
const document = buildDocument(storyBlocks, englishDocs, hatamDocs);
const buffer = await Packer.toBuffer(document);
await fs.writeFile(outputPath, buffer);

console.log(outputPath);
