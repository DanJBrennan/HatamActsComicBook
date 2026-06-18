import { Panel } from "../types/models";

export const formatVerseDisplayText = (
  verses: Array<{ verse: number; text: string }>
) => verses.map((item) => `${item.verse} ${item.text}`.trim()).join(" ");

const normalizeTextSpacing = (value: string) =>
  value
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();

const quotedSpeechPattern = /["\u201c]([\s\S]*?)["\u201d]/g;

export const stripVerseNumbers = (value: string) =>
  value
    .replace(/(^|\s)\d{1,3}(?=\s|[A-Za-z\u00C0-\u024F\u201c\u201d"'])/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const extractQuotedSpeechSegments = (value: string) =>
  Array.from(value.matchAll(quotedSpeechPattern))
    .map((match) => normalizeTextSpacing(match[1] ?? ""))
    .filter(Boolean)
    .map((text) => `“${text}”`);

export const extractNarrationRemainderText = (value: string) =>
  normalizeTextSpacing(value.replace(quotedSpeechPattern, " "));

export const getPanelImageText = (panel: Panel, variant: "english" | "hatam") => {
  if (variant === "english") {
    return {
      bubble: stripVerseNumbers(panel.englishBubbleText || "No speech bubble"),
      narration: stripVerseNumbers(panel.englishNarratorText)
    };
  }

  return {
    bubble: stripVerseNumbers(panel.hatamBubbleText || "No speech bubble"),
    narration: stripVerseNumbers(panel.hatamNarratorText)
  };
};
