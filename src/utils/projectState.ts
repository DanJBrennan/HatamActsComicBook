import { ProjectState } from "../types/models";
import { getStoryPanelDescription, getStoryPanelSpeaker } from "../data/storyBlocks";
import {
  defaultGlobalImageDirection,
  legacyGlobalImageDirection
} from "../constants/imageDirection";
import {
  makeNarrationBox,
  makeSpeechBubble,
  syncPanelLegacyFields
} from "./panelState";

const genericSceneDescriptions = new Set([
  "Establishing panel with bold comic framing, readable space for text, and clear character placement.",
  "Closer emotional beat that supports speech bubble clarity and direct scripture narration."
]);

const uniqueTextJoin = (values: string[]) =>
  Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter(Boolean)
    )
  ).join("\n\n");

const normalizeGlobalImageDirection = (state: ProjectState) => {
  const candidate = state.globalImageDirection?.trim();

  if (!candidate || candidate === legacyGlobalImageDirection) {
    return defaultGlobalImageDirection;
  }

  const panelSceneDescriptions = (state.blocks ?? []).flatMap((block) =>
    (block.pages ?? []).flatMap((page) =>
      (page.panels ?? []).map((panel) => panel.sceneDescription?.trim()).filter(Boolean)
    )
  );

  return panelSceneDescriptions.includes(candidate) ? defaultGlobalImageDirection : candidate;
};

const withPlannedSpeaker = (
  panel: ProjectState["blocks"][number]["pages"][number]["panels"][number],
  plannedSpeaker: string
) => {
  if (!plannedSpeaker) {
    return panel;
  }

  if (plannedSpeaker !== "Narrator") {
    return {
      ...panel,
      speaker: plannedSpeaker,
      characters:
        panel.characters?.length && panel.characters[0] !== "Supporting cast"
          ? [plannedSpeaker, ...panel.characters.filter((item) => item !== plannedSpeaker)]
          : [plannedSpeaker, "Supporting cast"],
      speechBubbles: panel.speechBubbles.map((bubble) => ({
        ...bubble,
        speaker: plannedSpeaker
      }))
    };
  }

  const englishNarration = uniqueTextJoin([
    ...panel.narrationBoxes.map((item) => item.englishText),
    ...panel.speechBubbles.map((item) => item.englishText)
  ]);
  const hatamNarration = uniqueTextJoin([
    ...panel.narrationBoxes.map((item) => item.hatamText),
    ...panel.speechBubbles.map((item) => item.hatamText)
  ]);
  const narrationReference =
    panel.scriptureReferences?.narration ??
    panel.narrationBoxes[0]?.scriptureReference ??
    panel.scriptureReferences?.bubble ??
    panel.speechBubbles[0]?.scriptureReference;
  const englishAssignment =
    panel.narrationBoxes[0]?.englishSourceAssignment ??
    panel.speechBubbles[0]?.englishSourceAssignment ??
    panel.englishSourceAssignment;
  const hatamAssignment =
    panel.narrationBoxes[0]?.hatamSourceAssignment ??
    panel.speechBubbles[0]?.hatamSourceAssignment ??
    panel.hatamSourceAssignment;

  return {
    ...panel,
    speaker: "Narrator",
    characters:
      panel.characters?.length && panel.characters[0] !== "Supporting cast"
        ? panel.characters
        : ["Crowd", "Disciples"],
    speechBubbles: [],
    narrationBoxes:
      englishNarration || hatamNarration || narrationReference
        ? [
            makeNarrationBox(
              englishNarration,
              hatamNarration,
              narrationReference,
              englishAssignment,
              hatamAssignment
            )
          ]
        : [],
    scriptureReferences: {
      ...panel.scriptureReferences,
      bubble: undefined,
      narration: narrationReference
    }
  };
};

export const normalizeProjectState = (state: ProjectState): ProjectState => ({
  ...state,
  globalImageDirection: normalizeGlobalImageDirection(state),
  masterScriptFileName: state.masterScriptFileName,
  masterScriptRevision: state.masterScriptRevision,
  masterScriptImportedAt: state.masterScriptImportedAt,
  englishSourceDocs: state.englishSourceDocs ?? [],
  hatamSourceDocs: state.hatamSourceDocs ?? [],
  generationLog: state.generationLog ?? [],
  approvalLog: state.approvalLog ?? [],
  scriptureIntegrityLog: state.scriptureIntegrityLog ?? [],
  scriptUpdateLog: state.scriptUpdateLog ?? [],
  fileImportLog: state.fileImportLog ?? [],
  errors: state.errors ?? [],
  blocks: (state.blocks ?? []).map((block) => ({
    ...block,
    pages: (block.pages ?? []).map((page, pageIndex) => ({
      ...page,
      imageAnnotations: {
        english: page.imageAnnotations?.english ?? [],
        hatam: page.imageAnnotations?.hatam ?? []
      },
      approvedImages: page.approvedImages ?? {},
      approvedImageFiles: page.approvedImageFiles ?? {},
      revisionHistory: page.revisionHistory ?? [],
      panels: (page.panels ?? []).map((panel, panelIndex) => {
        const usesMasterScript = Boolean(state.masterScriptFileName);
        const hatamSourceAssignment =
          panel.hatamSourceAssignment ??
          (
            panel as {
              sourceAssignment?: ProjectState["blocks"][number]["pages"][number]["panels"][number]["hatamSourceAssignment"];
            }
          ).sourceAssignment;
        const normalizedPanel = {
          ...panel,
          englishPanelTitle: panel.englishPanelTitle ?? "",
          hatamPanelTitle: panel.hatamPanelTitle ?? "",
          sceneDescription:
            usesMasterScript || (panel.sceneDescription && !genericSceneDescriptions.has(panel.sceneDescription))
              ? panel.sceneDescription
              : getStoryPanelDescription(block.blockNumber, pageIndex, panelIndex) ||
                panel.sceneDescription,
          speechBubbles:
            panel.speechBubbles ??
            (panel.englishBubbleText || panel.hatamBubbleText
              ? [
                  makeSpeechBubble(
                    panel.speaker,
                    panel.englishBubbleText ?? "",
                    panel.hatamBubbleText ?? "",
                    panel.scriptureReferences?.bubble,
                    panel.englishSourceAssignment,
                    hatamSourceAssignment
                  )
                ]
              : []),
          narrationBoxes:
            panel.narrationBoxes ??
            (panel.englishNarratorText || panel.hatamNarratorText
              ? [
                  makeNarrationBox(
                    panel.englishNarratorText ?? "",
                    panel.hatamNarratorText ?? "",
                    panel.scriptureReferences?.narration,
                    panel.englishSourceAssignment,
                    hatamSourceAssignment
                  )
                ]
              : []),
          englishSourceAssignment: panel.englishSourceAssignment,
          hatamSourceAssignment
        };

        return syncPanelLegacyFields(
          usesMasterScript
            ? normalizedPanel
            : withPlannedSpeaker(
                normalizedPanel,
                getStoryPanelSpeaker(block.blockNumber, pageIndex, panelIndex)
              )
        );
      })
    }))
  }))
});
