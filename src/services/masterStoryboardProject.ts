import { Block, Page, Panel, ProjectState, SourceAssignment, SourceDocument } from "../types/models";
import { defaultGlobalImageDirection } from "../constants/imageDirection";
import { makeId } from "../utils/ids";
import { makeNarrationBox, makeSpeechBubble, syncPanelLegacyFields } from "../utils/panelState";
import { nowIso } from "../utils/time";
import {
  expandGenericDiscipleMentions,
  inferCharacterNamesFromText
} from "../utils/canonPrompting";

const DEFAULT_MASTER_SCRIPT_FILE = "Master Storyboard v5.docx";
export const MASTER_SCRIPT_REVISION = "v5-rebuild-2026-06-18c";

const blockHeadingPattern = /^BLOCK\s+(\d+):\s*(.+)$/i;
const pageHeadingPattern = /^Page\s+(\d+):\s*(.+)$/i;
const panelHeadingPattern = /^Panel\s+(\d+)\s*\.\s*(\d+)(?:\s+(\d+))?$/i;
const languageHeadingPattern = /^(English|Hatam):$/i;
const panelTitlePattern = /^Panel Title:\s*(.+)$/i;
const visualPattern = /^Visual:\s*(.+)$/i;
const narrationPattern = /^Narration\s*\(([^)]+)\)\s*:\s*(.+)$/i;
const narrationNotePattern = /^Narration\s*:\s*(.+)$/i;
const speechBubblePattern = /^(.+?)\s*\(\s*Speech Bubble\s*-\s*([^)]+)\)\s*:\s*(.+)$/i;

type TargetLanguage = "english" | "hatam";

interface ParsedScriptureRange {
  chapter: number;
  startVerse: number;
  endVerse: number;
}

const makeMasterAssignment = (
  referenceRange: string | undefined,
  sourceDoc: string
): SourceAssignment => ({
  strategy: "paragraph_fallback",
  confidence: "high",
  referenceRange,
  matchedVerseCount: 0,
  sourceDoc,
  notes: "Loaded directly from the curated master storyboard."
});

const normalizeTextValue = (value: string) => value.trim().replace(/\s+/g, " ");

const extractScriptureBounds = (reference: string): ParsedScriptureRange | null => {
  const normalized = normalizeTextValue(reference);
  const chapterMatch = normalized.match(/Acts\s+(\d+):(.+)/i);
  if (!chapterMatch) {
    return null;
  }

  const chapter = Number(chapterMatch[1]);
  const remainder = chapterMatch[2];
  const verseMatches = Array.from(remainder.matchAll(/\d+(?=[a-z]?)/gi)).map((match) =>
    Number(match[0])
  );

  if (!Number.isInteger(chapter) || verseMatches.length === 0) {
    return null;
  }

  return {
    chapter,
    startVerse: Math.min(...verseMatches),
    endVerse: Math.max(...verseMatches)
  };
};

const formatBlockScriptureRange = (references: string[]) => {
  const ranges = references
    .map(extractScriptureBounds)
    .filter((value): value is ParsedScriptureRange => Boolean(value));

  if (ranges.length === 0) {
    return "";
  }

  const ordered = [...ranges].sort((left, right) =>
    left.chapter === right.chapter
      ? left.startVerse - right.startVerse
      : left.chapter - right.chapter
  );
  const first = ordered[0];
  const last = ordered[ordered.length - 1];

  if (first.chapter === last.chapter) {
    return `Acts ${first.chapter}:${first.startVerse}-${last.endVerse}`;
  }

  return `Acts ${first.chapter}:${first.startVerse}-${last.chapter}:${last.endVerse}`;
};

const buildFrontMatterPage = (
  pageNumber: number,
  title: string,
  pageType: Page["pageType"],
  narratorText: string
): Page => {
  const createdAt = nowIso();
  return {
    pageId: makeId("page"),
    pageNumber,
    blockId: "front-matter",
    pageType,
    title,
    panels: [
      syncPanelLegacyFields({
        panelId: makeId("panel"),
        panelNumber: `Panel ${pageNumber}.1`,
        pageNumber,
        sceneDescription: `${title} single-panel layout with space for design notes and reviewer guidance.`,
        englishPanelTitle: "",
        hatamPanelTitle: "",
        characters: pageType === "back_cover" ? ["Symbolic scene"] : ["Acts ensemble"],
        speaker: "Narrator",
        speechBubbles: [],
        narrationBoxes: [makeNarrationBox(narratorText, "[Insert approved Hatam text]")],
        englishBubbleText: "",
        englishNarratorText: "",
        hatamBubbleText: "",
        hatamNarratorText: "",
        scriptureReferences: {},
        englishSourceAssignment: {
          strategy: "unmatched",
          confidence: "low",
          matchedVerseCount: 0,
          notes: "Front-matter page does not map to the master script."
        },
        hatamSourceAssignment: {
          strategy: "unmatched",
          confidence: "low",
          matchedVerseCount: 0,
          notes: "Front-matter page does not map to the master script."
        },
        verification: {
          hatamExtractedVerified: false,
          speakerVerified: true,
          textBubbleVerified: true,
          scriptureIntegrityLocked: false
        },
        notes: ""
      })
    ],
    images: {},
    approvalStatus: "drafted",
    reviewerNotes: "",
    revisionHistory: [],
    promptPatch: "",
    createdAt,
    updatedAt: createdAt
  };
};

const ensurePanel = (
  page: Page,
  rawPanelLabel: string | undefined,
  sourceDoc: string
) => {
  const currentCount = page.panels.length;
  const expectedLabel = `Panel ${page.pageNumber}.${currentCount + 1}`;
  const panel = syncPanelLegacyFields({
    panelId: makeId("panel"),
    panelNumber: expectedLabel,
    pageNumber: page.pageNumber,
    sceneDescription: "",
    englishPanelTitle: "",
    hatamPanelTitle: "",
    characters: [],
    speaker: "Narrator",
    speechBubbles: [],
    narrationBoxes: [],
    englishBubbleText: "",
    englishNarratorText: "",
    hatamBubbleText: "",
    hatamNarratorText: "",
    scriptureReferences: {
      sourceDoc
    },
    englishSourceAssignment: makeMasterAssignment(undefined, sourceDoc),
    hatamSourceAssignment: makeMasterAssignment(undefined, sourceDoc),
    verification: {
      hatamExtractedVerified: true,
      speakerVerified: true,
      textBubbleVerified: true,
      scriptureIntegrityLocked: false
    },
    notes:
      rawPanelLabel && rawPanelLabel !== expectedLabel
        ? `Master storyboard label: ${rawPanelLabel}`
        : ""
  });

  page.panels.push(panel);

  return page.panels[page.panels.length - 1];
};

const addNarrationLine = (
  panel: Panel,
  language: TargetLanguage,
  reference: string | undefined,
  text: string,
  sourceDoc: string,
  targetIndex: number
) => {
  const assignment = makeMasterAssignment(reference, sourceDoc);
  const existing = panel.narrationBoxes[targetIndex];

  if (language === "english" || !existing) {
    panel.narrationBoxes.push(
      makeNarrationBox(
        language === "english" ? text : "",
        language === "hatam" ? text : "",
        reference,
        language === "english" ? assignment : undefined,
        language === "hatam" ? assignment : undefined
      )
    );
  } else {
    existing.hatamText = text;
    existing.scriptureReference = existing.scriptureReference ?? reference;
    existing.hatamSourceAssignment = assignment;
  }

  if (reference && !panel.scriptureReferences.narration) {
    panel.scriptureReferences.narration = reference;
  }
  panel.scriptureReferences.sourceDoc = sourceDoc;
  if (language === "english") {
    panel.englishSourceAssignment = assignment;
  } else {
    panel.hatamSourceAssignment = assignment;
  }
};

const addSpeechLine = (
  panel: Panel,
  language: TargetLanguage,
  speaker: string,
  reference: string,
  text: string,
  sourceDoc: string,
  targetIndex: number
) => {
  const assignment = makeMasterAssignment(reference, sourceDoc);
  const normalizedSpeaker = normalizeTextValue(speaker);
  const existing = panel.speechBubbles[targetIndex];

  if (
    language === "english" ||
    !existing ||
    normalizeTextValue(existing.speaker) !== normalizedSpeaker
  ) {
    panel.speechBubbles.push(
      makeSpeechBubble(
        normalizedSpeaker,
        language === "english" ? text : "",
        language === "hatam" ? text : "",
        reference,
        language === "english" ? assignment : undefined,
        language === "hatam" ? assignment : undefined
      )
    );
  } else {
    existing.hatamText = text;
    existing.scriptureReference = existing.scriptureReference ?? reference;
    existing.hatamSourceAssignment = assignment;
  }

  if (!panel.scriptureReferences.bubble) {
    panel.scriptureReferences.bubble = reference;
  }
  panel.scriptureReferences.sourceDoc = sourceDoc;
  panel.speaker = panel.speaker === "Narrator" ? normalizedSpeaker : panel.speaker;
  if (!panel.characters.includes(normalizedSpeaker)) {
    panel.characters.push(normalizedSpeaker);
  }
  if (language === "english") {
    panel.englishSourceAssignment = assignment;
  } else {
    panel.hatamSourceAssignment = assignment;
  }
};

const finalizePanel = (panel: Panel) => {
  if (!panel.sceneDescription) {
    panel.sceneDescription =
      "Review master storyboard visual intent and replace this placeholder description.";
  }

  const inferredCharacters = inferCharacterNamesFromText(
    [
      panel.sceneDescription,
      panel.englishPanelTitle,
      panel.hatamPanelTitle,
      panel.speaker,
      ...panel.speechBubbles.map((bubble) => bubble.speaker)
    ]
      .filter(Boolean)
      .join(" ")
  );

  if (inferredCharacters.length > 0) {
    panel.characters = uniqueCharacters([...panel.characters, ...inferredCharacters]);
  }

  if (panel.speechBubbles.length === 0) {
    panel.speaker = "Narrator";
    if (panel.characters.length === 0) {
      panel.characters = ["Crowd", "Disciples"];
    }
  } else if (panel.characters.length === 0) {
    panel.characters = Array.from(
      new Set(panel.speechBubbles.map((bubble) => bubble.speaker).filter(Boolean))
    );
  }

  const speakerNames = panel.speechBubbles.map((bubble) => normalizeTextValue(bubble.speaker));
  const publicPreachingText = [
    panel.sceneDescription,
    panel.englishPanelTitle,
    panel.hatamPanelTitle,
    panel.speaker,
    ...speakerNames
  ]
    .filter(Boolean)
    .join(" ");
  const isPublicCrowdScene =
    /\b(crowd|multitude|people|public|jerusalem|men of judea|men of israel|repentance|preaches|preaching|addresses|council|synagogue|cut to the heart)\b/i.test(
      publicPreachingText
    );
  const hasVisibleJesusSpeaker =
    normalizeTextValue(panel.speaker) === "Jesus" ||
    speakerNames.some((name) => name === "Jesus");
  const referencesJesusAsMessageOnly =
    /\b(risen jesus|message of jesus|jesus of nazareth|jesus christ|jesus' death|lordship|poured out the promised spirit)\b/i.test(
      publicPreachingText
    );

  if (isPublicCrowdScene && !hasVisibleJesusSpeaker && referencesJesusAsMessageOnly) {
    panel.characters = panel.characters.filter(
      (name) => normalizeTextValue(name) !== "Jesus"
    );
  }

  if (
    isPublicCrowdScene &&
    !panel.characters.some((name) => normalizeTextValue(name) === "Crowd")
  ) {
    panel.characters.push("Crowd");
  }

  if (
    /\b(apostle|apostles|the eleven)\b/i.test(publicPreachingText) &&
    !panel.characters.some((name) => normalizeTextValue(name) === "Apostles")
  ) {
    panel.characters.push("Apostles");
  }

  panel.characters = expandGenericDiscipleMentions(panel.characters);

  return syncPanelLegacyFields(panel);
};

const uniqueCharacters = (characters: string[]) => Array.from(new Set(characters.filter(Boolean)));

export const buildProjectFromMasterStoryboard = (
  sourceDoc: SourceDocument,
  existing?: Partial<ProjectState>
): ProjectState => {
  const createdAt = nowIso();
  const titlePage = buildFrontMatterPage(
    0,
    "Hatam Book of Acts Comic",
    "title",
    `Title page concept derived from ${sourceDoc.fileName}.`
  );

  const blocks: Block[] = [];
  let currentBlock: Block | null = null;
  let currentPage: Page | null = null;
  let currentPanel: Panel | null = null;
  let currentLanguage: TargetLanguage | null = null;
  let currentSpeechIndex = 0;
  let currentNarrationIndex = 0;

  sourceDoc.paragraphs.forEach((paragraph) => {
    const text = paragraph.trim();
    if (!text) {
      return;
    }

    const blockMatch = text.match(blockHeadingPattern);
    if (blockMatch) {
      currentBlock = {
        blockId: makeId("block"),
        blockNumber: Number(blockMatch[1]),
        englishTitle: blockMatch[2].trim(),
        hatamTitle: "",
        scriptureRange: "",
        overview: `Derived from ${sourceDoc.fileName}.`,
        goal: "",
        layoutStrategy: "",
        pages: [],
        status: "drafted"
      };
      blocks.push(currentBlock);
      currentPage = null;
      currentPanel = null;
      currentLanguage = null;
      currentSpeechIndex = 0;
      currentNarrationIndex = 0;
      return;
    }

    const pageMatch = text.match(pageHeadingPattern);
    if (pageMatch && currentBlock) {
      currentPage = {
        pageId: makeId("page"),
        pageNumber: Number(pageMatch[1]),
        blockId: currentBlock.blockId,
        pageType: "comic",
        title: pageMatch[2].trim(),
        panels: [],
        images: {},
        approvalStatus: "drafted",
        reviewerNotes: "",
        revisionHistory: [],
        promptPatch: "",
        createdAt,
        updatedAt: createdAt
      };
      currentBlock.pages.push(currentPage);
      currentPanel = null;
      currentLanguage = null;
      currentSpeechIndex = 0;
      currentNarrationIndex = 0;
      return;
    }

    const panelMatch = text.match(panelHeadingPattern);
    if (panelMatch && currentPage) {
      currentPanel = ensurePanel(currentPage, `Panel ${panelMatch[1]}.${panelMatch[2]}`, sourceDoc.fileName);
      currentLanguage = null;
      currentSpeechIndex = 0;
      currentNarrationIndex = 0;
      return;
    }

    const languageMatch = text.match(languageHeadingPattern);
    if (languageMatch) {
      currentLanguage = languageMatch[1].toLowerCase() as TargetLanguage;
      currentSpeechIndex = 0;
      currentNarrationIndex = 0;
      return;
    }

    if (!currentPanel) {
      return;
    }

    const visualMatch = text.match(visualPattern);
    if (visualMatch) {
      currentPanel.sceneDescription = visualMatch[1].trim();
      return;
    }

    const panelTitleMatch = text.match(panelTitlePattern);
    if (panelTitleMatch && currentLanguage) {
      if (currentLanguage === "english") {
        currentPanel.englishPanelTitle = panelTitleMatch[1].trim();
      } else {
        currentPanel.hatamPanelTitle = panelTitleMatch[1].trim();
      }
      return;
    }

    const narrationMatch = text.match(narrationPattern);
    if (narrationMatch && currentLanguage) {
      addNarrationLine(
        currentPanel,
        currentLanguage,
        narrationMatch[1].trim(),
        narrationMatch[2].trim(),
        sourceDoc.fileName,
        currentNarrationIndex
      );
      currentNarrationIndex += 1;
      return;
    }

    const narrationNoteMatch = text.match(narrationNotePattern);
    if (narrationNoteMatch && currentLanguage) {
      addNarrationLine(
        currentPanel,
        currentLanguage,
        undefined,
        narrationNoteMatch[1].trim(),
        sourceDoc.fileName,
        currentNarrationIndex
      );
      currentNarrationIndex += 1;
      return;
    }

    const speechMatch = text.match(speechBubblePattern);
    if (speechMatch && currentLanguage) {
      addSpeechLine(
        currentPanel,
        currentLanguage,
        speechMatch[1].trim(),
        speechMatch[2].trim(),
        speechMatch[3].trim(),
        sourceDoc.fileName,
        currentSpeechIndex
      );
      currentSpeechIndex += 1;
    }
  });

  blocks.forEach((block) => {
    const references = block.pages.flatMap((page) =>
      page.panels.flatMap((panel) => [
        panel.scriptureReferences.narration,
        panel.scriptureReferences.bubble,
        ...panel.narrationBoxes.map((item) => item.scriptureReference),
        ...panel.speechBubbles.map((item) => item.scriptureReference)
      ])
    );

    block.pages = block.pages.map((page) => ({
      ...page,
      panels: page.panels.map(finalizePanel)
    }));
    block.scriptureRange = formatBlockScriptureRange(
      references.filter((value): value is string => Boolean(value))
    );
    block.goal = `${block.englishTitle} in comic-ready page form.`;
    block.layoutStrategy = `${block.pages.length} page(s), ${block.pages.reduce(
      (count, page) => count + page.panels.length,
      0
    )} panel(s), drawn from ${sourceDoc.fileName}.`;
  });

  const highestPageNumber = blocks.flatMap((block) => block.pages).reduce(
    (max, page) => Math.max(max, page.pageNumber),
    0
  );
  const backCoverPage = buildFrontMatterPage(
    highestPageNumber + 1,
    "Back Cover",
    "back_cover",
    "Back cover purpose statement and closing visual summary."
  );

  return {
    projectTitle: existing?.projectTitle ?? "Hatam Acts Comic Production",
    introduction:
      existing?.introduction ??
      `Workspace built from ${sourceDoc.fileName}, which now serves as the master script for page structure and bilingual panel text.`,
    globalImageDirection: existing?.globalImageDirection ?? defaultGlobalImageDirection,
    masterScriptFileName: sourceDoc.fileName || DEFAULT_MASTER_SCRIPT_FILE,
    masterScriptRevision: MASTER_SCRIPT_REVISION,
    masterScriptImportedAt: nowIso(),
    blocks,
    titlePage,
    backCoverPage,
    englishSourceDocs: existing?.englishSourceDocs ?? [],
    hatamSourceDocs: existing?.hatamSourceDocs ?? [],
    generationLog: existing?.generationLog ?? [],
    approvalLog: existing?.approvalLog ?? [],
    scriptureIntegrityLog: existing?.scriptureIntegrityLog ?? [],
    scriptUpdateLog: existing?.scriptUpdateLog ?? [],
    fileImportLog: existing?.fileImportLog ?? [],
    errors: existing?.errors ?? []
  };
};
