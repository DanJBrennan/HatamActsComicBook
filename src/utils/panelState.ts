import {
  NarrationBox,
  Panel,
  SourceAssignment,
  SpeechBubble
} from "../types/models";
import { makeId } from "./ids";

const normalizeAssignment = (
  assignment: SourceAssignment | undefined,
  reference: string | undefined
): SourceAssignment | undefined =>
  assignment
    ? {
        ...assignment,
        referenceRange: assignment.referenceRange ?? reference
      }
    : undefined;

export const makeSpeechBubble = (
  speaker: string,
  englishText = "",
  hatamText = "",
  scriptureReference?: string,
  englishSourceAssignment?: SourceAssignment,
  hatamSourceAssignment?: SourceAssignment
): SpeechBubble => ({
  id: makeId("bubble"),
  order: 1,
  speaker,
  englishText,
  hatamText,
  scriptureReference,
  englishSourceAssignment: normalizeAssignment(
    englishSourceAssignment,
    scriptureReference
  ),
  hatamSourceAssignment: normalizeAssignment(
    hatamSourceAssignment,
    scriptureReference
  )
});

export const makeNarrationBox = (
  englishText = "",
  hatamText = "",
  scriptureReference?: string,
  englishSourceAssignment?: SourceAssignment,
  hatamSourceAssignment?: SourceAssignment
): NarrationBox => ({
  id: makeId("narration"),
  order: 1,
  englishText,
  hatamText,
  scriptureReference,
  englishSourceAssignment: normalizeAssignment(
    englishSourceAssignment,
    scriptureReference
  ),
  hatamSourceAssignment: normalizeAssignment(
    hatamSourceAssignment,
    scriptureReference
  )
});

const reindexOrders = <T extends { order: number }>(items: T[]) =>
  items.map((item, index) => ({
    ...item,
    order: index + 1
  }));

export const syncPanelLegacyFields = (panel: Panel): Panel => {
  const speechBubbles = reindexOrders(panel.speechBubbles ?? []);
  const narrationBoxes = reindexOrders(panel.narrationBoxes ?? []);

  return {
    ...panel,
    speechBubbles,
    narrationBoxes,
    englishBubbleText: speechBubbles.map((item) => item.englishText).filter(Boolean).join("\n\n"),
    hatamBubbleText: speechBubbles.map((item) => item.hatamText).filter(Boolean).join("\n\n"),
    englishNarratorText: narrationBoxes.map((item) => item.englishText).filter(Boolean).join("\n\n"),
    hatamNarratorText: narrationBoxes.map((item) => item.hatamText).filter(Boolean).join("\n\n"),
    englishSourceAssignment:
      speechBubbles[0]?.englishSourceAssignment ??
      narrationBoxes[0]?.englishSourceAssignment ??
      panel.englishSourceAssignment,
    hatamSourceAssignment:
      speechBubbles[0]?.hatamSourceAssignment ??
      narrationBoxes[0]?.hatamSourceAssignment ??
      panel.hatamSourceAssignment
  };
};
