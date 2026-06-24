import { StoryPagePlan, storyBlocks } from "../data/storyBlocks";
import { defaultGlobalImageDirection } from "../constants/imageDirection";
import { Block, Page, Panel, ProjectState } from "../types/models";
import { makeId } from "../utils/ids";
import { makeNarrationBox, makeSpeechBubble, syncPanelLegacyFields } from "../utils/panelState";
import { nowIso } from "../utils/time";
import {
  expandGenericDiscipleMentions,
  inferCharacterNamesFromText
} from "../utils/canonPrompting";

const FRONT_COVER_SCENE_DESCRIPTION =
  "Match the approved front cover composition with an absolute cast limit: exactly five human figures total may appear in the entire image, and they must be Jesus, Peter, Paul, James son of Zebedee, and John son of Zebedee. Jesus is centered in the foreground with a radiant golden sky behind him, Peter is at upper left, James son of Zebedee is at upper right, Paul is at lower left holding scrolls, and John son of Zebedee is at lower right. Keep the bold ACTS title across the top, the dove at upper right, the ship at left, and the Jerusalem city backdrop so the layout stays aligned with the approved cover. The ship must contain no sailors or passengers. The city must contain no pedestrians, guards, crowds, silhouettes, or distant human figures. Background areas must stay architecture, sky, light, dove, ship, and landscape only. If any extra person would appear anywhere in the frame, omit that person entirely.";

const FRONT_COVER_CHARACTERS = [
  "Jesus",
  "Peter",
  "Paul",
  "James son of Zebedee",
  "John son of Zebedee"
];

const makePanel = (
  pageNumber: number,
  pagePanelIndex: number,
  speaker: string,
  range: string,
  sourceDoc: string,
  sceneDescription: string
): Panel =>
  syncPanelLegacyFields({
    panelId: makeId("panel"),
    panelNumber: `Panel ${pageNumber}.${pagePanelIndex}`,
    pageNumber,
    sceneDescription,
    englishPanelTitle: "",
    hatamPanelTitle: "",
    characters: (() => {
      const inferredCharacters = inferCharacterNamesFromText(`${sceneDescription} ${speaker}`);
      if (speaker === "Narrator") {
        return expandGenericDiscipleMentions(
          inferredCharacters.length > 0
            ? Array.from(new Set([...inferredCharacters, "Disciples"]))
            : ["Crowd", "Disciples"]
        );
      }

      return expandGenericDiscipleMentions(
        Array.from(new Set([speaker, ...inferredCharacters, "Supporting cast"]))
      );
    })(),
    speaker,
    speechBubbles:
      speaker === "Narrator"
        ? []
        : [
            makeSpeechBubble(
              speaker,
              "[Import English source text for this speech bubble]",
              "[Hatam source text placeholder]",
              range,
              {
                strategy: "unmatched",
                confidence: "low",
                referenceRange: range,
                matchedVerseCount: 0,
                notes: "English source has not been imported yet."
              },
              {
                strategy: "paragraph_fallback",
                confidence: "low",
                referenceRange: range,
                matchedVerseCount: 0,
                sourceDoc,
                notes: "Initial mock panel before source DOCX import."
              }
            )
          ],
    narrationBoxes: [
      makeNarrationBox(
        "[Import English source text for this narration box]",
        "[Hatam source text placeholder]",
        range,
        {
          strategy: "unmatched",
          confidence: "low",
          referenceRange: range,
          matchedVerseCount: 0,
          notes: "English source has not been imported yet."
        },
        {
          strategy: "paragraph_fallback",
          confidence: "low",
          referenceRange: range,
          matchedVerseCount: 0,
          sourceDoc,
          notes: "Initial mock panel before source DOCX import."
        }
      )
    ],
    englishBubbleText: "",
    englishNarratorText: "",
    hatamBubbleText: "",
    hatamNarratorText: "",
    scriptureReferences: {
      bubble: speaker === "Narrator" ? undefined : range,
      narration: range,
      sourceDoc
    },
    englishSourceAssignment: {
      strategy: "unmatched",
      confidence: "low",
      referenceRange: range,
      matchedVerseCount: 0,
      notes: "English source has not been imported yet."
    },
    hatamSourceAssignment: {
      strategy: "paragraph_fallback",
      confidence: "low",
      referenceRange: range,
      matchedVerseCount: 0,
      sourceDoc,
      notes: "Initial mock panel before source DOCX import."
    },
    verification: {
      hatamExtractedVerified: false,
      speakerVerified: false,
      textBubbleVerified: false,
      scriptureIntegrityLocked: false
    },
    notes: ""
  });

const makeComicPage = (
  blockId: string,
  pageNumber: number,
  title: string,
  range: string,
  sourceDoc: string,
  panelDescriptions: [string, string],
  panelSpeakers: [string, string]
): Page => {
  const createdAt = nowIso();
  return {
    pageId: makeId("page"),
    pageNumber,
    blockId,
    pageType: "comic",
    title,
    panels: [
      makePanel(pageNumber, 1, panelSpeakers[0], range, sourceDoc, panelDescriptions[0]),
      makePanel(pageNumber, 2, panelSpeakers[1], range, sourceDoc, panelDescriptions[1])
    ],
    images: {},
    imageAnnotations: { english: [], hatam: [] },
    approvalStatus: "drafted",
    reviewerNotes: "",
    revisionHistory: [],
    promptPatch: "",
    createdAt,
    updatedAt: createdAt
  };
};

const makeComicPagesForBlock = (
  blockId: string,
  blockTitle: string,
  scriptureRange: string,
  sourceDoc: string,
  pagePlans: StoryPagePlan[],
  startingPageNumber: number
) => {
  let nextPageNumber = startingPageNumber;

  const pages = pagePlans.map((pagePlan) =>
    makeComicPage(
      blockId,
      nextPageNumber++,
      `${blockTitle} ${pagePlan.titleSuffix}`,
      scriptureRange,
      sourceDoc,
      [pagePlan.panelDescriptions[0], pagePlan.panelDescriptions[1]],
      [pagePlan.panelSpeakers[0], pagePlan.panelSpeakers[1]]
    )
  );

  return {
    pages,
    nextPageNumber
  };
};

const makeFrontMatterPage = (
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
        sceneDescription:
          pageType === "title"
            ? FRONT_COVER_SCENE_DESCRIPTION
            : `${title} single-panel layout with space for design notes and reviewer guidance.`,
        englishPanelTitle: "",
        hatamPanelTitle: "",
        characters:
          pageType === "title"
            ? FRONT_COVER_CHARACTERS
            : pageType === "back_cover"
              ? ["Symbolic scene"]
              : ["Acts ensemble"],
        speaker: "Narrator",
        speechBubbles: [],
        narrationBoxes:
          pageType === "title"
            ? []
            : [
                makeNarrationBox(
                  narratorText,
                  "[Insert verified Hatam title or approved back-cover text]"
                )
              ],
        englishBubbleText: "",
        englishNarratorText: "",
        hatamBubbleText: "",
        hatamNarratorText: "",
        scriptureReferences: {},
        englishSourceAssignment: {
          strategy: "unmatched",
          confidence: "low",
          matchedVerseCount: 0,
          notes: "Front-matter page does not map to imported English scripture."
        },
        hatamSourceAssignment: {
          strategy: "unmatched",
          confidence: "low",
          matchedVerseCount: 0,
          notes: "Front-matter page does not map to Hatam scripture extraction."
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
    imageAnnotations: { english: [], hatam: [] },
    approvalStatus: "drafted",
    reviewerNotes: "",
    revisionHistory: [],
    promptPatch: "",
    createdAt,
    updatedAt: createdAt
  };
};

export const createMockProject = (): ProjectState => {
  let pageNumber = 1;
  const titlePage = makeFrontMatterPage(
    0,
    "Front Cover",
    "title",
    "Front cover concept for the Hatam Book of Acts comic adaptation."
  );

  const blocks: Block[] = storyBlocks.map((blockPlan, index) => {
    const blockId = makeId("block");
    const built = makeComicPagesForBlock(
      blockId,
      blockPlan.englishTitle,
      blockPlan.scriptureRange,
      `Acts_Block_${index + 1}.docx`,
      blockPlan.pages,
      pageNumber
    );
    pageNumber = built.nextPageNumber;
    const pages = built.pages;

    return {
      blockId,
      blockNumber: index + 1,
      englishTitle: blockPlan.englishTitle,
      hatamTitle: blockPlan.hatamTitle,
      scriptureRange: blockPlan.scriptureRange,
      overview: blockPlan.overview,
      goal: blockPlan.goal,
      layoutStrategy: blockPlan.layoutStrategy,
      pages,
      status: "drafted"
    };
  });

  const backCoverPage = makeFrontMatterPage(
    pageNumber++,
    "Back Cover",
    "back_cover",
    "Back cover purpose statement and closing visual summary."
  );

  return {
    projectTitle: "Hatam Acts Comic Production",
    introduction:
      "Local-first Milestone 1 workspace for building, reviewing, and exporting a Book of Acts comic script pipeline.",
    globalImageDirection: defaultGlobalImageDirection,
    blocks,
    titlePage,
    backCoverPage,
    englishSourceDocs: [],
    hatamSourceDocs: [],
    generationLog: [],
    approvalLog: [],
    scriptureIntegrityLog: [],
    scriptUpdateLog: [],
    fileImportLog: [],
    errors: []
  };
};
