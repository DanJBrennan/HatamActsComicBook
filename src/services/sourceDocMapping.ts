import {
  NarrationBox,
  ProjectState,
  SourceAssignment,
  SourceDocument,
  SourceParagraphTitle,
  SourceVerse,
  SpeechBubble
} from "../types/models";
import { nowIso } from "../utils/time";
import {
  compareVerseReferences,
  chunkVerseRange,
  formatVerseRange,
  isReferenceInRange,
  parseVerseRange
} from "../utils/scripture";
import {
  extractNarrationRemainderText,
  extractQuotedSpeechSegments,
  formatVerseDisplayText,
  stripVerseNumbers
} from "../utils/panelText";
import { makeNarrationBox, makeSpeechBubble, syncPanelLegacyFields } from "../utils/panelState";
import { extractDocxParagraphTitles } from "./docxText";

type TargetLanguage = "english" | "hatam";

const splitExistingBubbleText = (value: string) =>
  value
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);

const buildBubbleTexts = (
  speaker: string,
  verseText: string,
  fallbackBubbleText: string,
  existingBubbleText: string,
  allowParagraphFallback: boolean,
  hasMatchingDocs: boolean
) => {
  if (speaker === "Narrator") {
    return [] as string[];
  }

  const quotedSpeech = extractQuotedSpeechSegments(verseText);
  if (quotedSpeech.length > 0) {
    return quotedSpeech;
  }

  if (verseText) {
    return [verseText];
  }

  if (allowParagraphFallback && fallbackBubbleText) {
    return [fallbackBubbleText];
  }

  return hasMatchingDocs ? [] : splitExistingBubbleText(existingBubbleText);
};

const syncEnglishSpeechBubbles = (
  panel: ProjectState["blocks"][number]["pages"][number]["panels"][number],
  bubbleTexts: string[],
  scriptureReference: string | undefined,
  assignment: SourceAssignment
) => {
  const existingBubbles = panel.speechBubbles;
  const total = Math.max(existingBubbles.length, bubbleTexts.length);

  return Array.from({ length: total }, (_, index) => {
    const existing = existingBubbles[index];
    const englishText = bubbleTexts[index] ?? existing?.englishText ?? "";
    if (existing) {
      return {
        ...existing,
        speaker: existing.speaker || panel.speaker,
        englishText,
        scriptureReference: scriptureReference ?? existing.scriptureReference,
        englishSourceAssignment: assignment
      };
    }

    return makeSpeechBubble(
      panel.speaker,
      englishText,
      "",
      scriptureReference,
      assignment
    );
  }).filter((bubble) => bubble.englishText || bubble.hatamText);
};

const syncHatamSpeechBubbles = (
  panel: ProjectState["blocks"][number]["pages"][number]["panels"][number],
  bubbleTexts: string[],
  scriptureReference: string | undefined,
  assignment: SourceAssignment
) => {
  const existingBubbles = panel.speechBubbles;
  const total = Math.max(existingBubbles.length, bubbleTexts.length);

  return Array.from({ length: total }, (_, index) => {
    const existing = existingBubbles[index];
    const hatamText = bubbleTexts[index] ?? existing?.hatamText ?? "";
    if (existing) {
      return {
        ...existing,
        speaker: existing.speaker || panel.speaker,
        hatamText,
        scriptureReference: scriptureReference ?? existing.scriptureReference,
        hatamSourceAssignment: assignment
      };
    }

    return makeSpeechBubble(
      panel.speaker,
      "",
      hatamText,
      scriptureReference,
      undefined,
      assignment
    );
  }).filter((bubble) => bubble.englishText || bubble.hatamText);
};

const collectPanelRangeText = (panel: ProjectState["blocks"][number]["pages"][number]["panels"][number]) => {
  const references = [
    panel.scriptureReferences.bubble,
    panel.scriptureReferences.narration,
    ...panel.speechBubbles.map((item) => item.scriptureReference),
    ...panel.narrationBoxes.map((item) => item.scriptureReference)
  ].filter(Boolean) as string[];

  const parsedRanges = references
    .map((reference) => parseVerseRange(reference))
    .filter((range): range is NonNullable<ReturnType<typeof parseVerseRange>> => Boolean(range));

  if (parsedRanges.length === 0) {
    return undefined;
  }

  const starts = parsedRanges.map((range) => range.start).sort(compareVerseReferences);
  const ends = parsedRanges.map((range) => range.end).sort(compareVerseReferences);
  return formatVerseRange({
    start: starts[0],
    end: ends[ends.length - 1]
  });
};

const applyPanelTitlesForLanguage = (
  project: ProjectState,
  sourceDocs: SourceDocument[],
  targetLanguage: TargetLanguage
) => {
  const byBlock = new Map<number, SourceDocument[]>();
  sourceDocs.forEach((doc) => {
    if (doc.inferredBlockNumber) {
      const current = byBlock.get(doc.inferredBlockNumber) ?? [];
      current.push(doc);
      byBlock.set(doc.inferredBlockNumber, current);
    }
  });

  return {
    ...project,
    blocks: project.blocks.map((block, blockIndex) => {
      const matchingDocs =
        byBlock.get(block.blockNumber) ??
        (sourceDocs[blockIndex] ? [sourceDocs[blockIndex]] : []);
      const sourceTitles = matchingDocs.flatMap((doc) =>
        doc.paragraphTitles?.length
          ? doc.paragraphTitles
          : extractDocxParagraphTitles(doc.paragraphs ?? [], doc.fileName)
      );
      const orderedTitles = [...sourceTitles].sort((left, right) =>
        compareVerseReferences(
          { book: "Acts", chapter: left.chapter, verse: left.verse },
          { book: "Acts", chapter: right.chapter, verse: right.verse }
        )
      );
      let titleIndex = 0;

      return {
        ...block,
        pages: block.pages.map((page) => ({
          ...page,
          panels: page.panels.map((panel) => {
            const panelRange = collectPanelRangeText(panel);
            const nextTitle =
              panelRange && titleIndex < orderedTitles.length
                ? orderedTitles[titleIndex++].text
                : "";
            return {
              ...panel,
              englishPanelTitle:
                targetLanguage === "english"
                  ? nextTitle
                  : panel.englishPanelTitle,
              hatamPanelTitle:
                targetLanguage === "hatam"
                  ? nextTitle
                  : panel.hatamPanelTitle
            };
          })
        }))
      };
    })
  };
};

export const applyPanelTitlesFromProjectSourceDocs = (project: ProjectState) => {
  const withEnglishTitles = applyPanelTitlesForLanguage(
    project,
    project.englishSourceDocs,
    "english"
  );
  return applyPanelTitlesForLanguage(
    withEnglishTitles,
    withEnglishTitles.hatamSourceDocs,
    "hatam"
  );
};

export const remapProjectSourceDocs = (project: ProjectState) => {
  const withEnglish = project.englishSourceDocs.length
    ? applySourceDocsToProject(project, project.englishSourceDocs, "english")
    : project;

  return withEnglish.hatamSourceDocs.length
    ? applySourceDocsToProject(withEnglish, withEnglish.hatamSourceDocs, "hatam")
    : withEnglish;
};

const mapPanelTextFromVerses = (
  panelCount: number,
  blockRangeText: string,
  verses: SourceVerse[]
) => {
  const blockRange = parseVerseRange(blockRangeText);
  if (!blockRange || verses.length === 0) {
    return null;
  }

  const relevantVerses = verses.filter((item) =>
    isReferenceInRange(
      { book: "Acts", chapter: item.chapter, verse: item.verse },
      blockRange
    )
  );

  if (relevantVerses.length === 0) {
    return null;
  }

  const windows = chunkVerseRange(blockRange, panelCount);
  return windows.map((windowRange) => ({
    rangeText: formatVerseRange(windowRange),
    verses: relevantVerses.filter((item) =>
      isReferenceInRange(
        { book: "Acts", chapter: item.chapter, verse: item.verse },
        windowRange
      )
    )
  }));
};

const inferSourceAssignment = (
  verseMapping:
    | {
        rangeText: string;
        verses: SourceVerse[];
      }
    | undefined,
  fallbackReference: string | undefined,
  mappedSourceDoc: string | undefined,
  hasParagraphFallback: boolean,
  hasSourceDocs: boolean
): SourceAssignment => {
  if (verseMapping?.verses.length) {
    return {
      strategy: "verse_range",
      confidence: "high",
      referenceRange: verseMapping.rangeText,
      matchedVerseCount: verseMapping.verses.length,
      sourceDoc: mappedSourceDoc,
      notes: `Mapped from ${verseMapping.verses.length} extracted verse(s).`
    };
  }

  if (hasParagraphFallback) {
    return {
      strategy: "paragraph_fallback",
      confidence: "medium",
      referenceRange: fallbackReference,
      matchedVerseCount: 0,
      sourceDoc: mappedSourceDoc,
      notes: "No verse-numbered match found, fell back to paragraph sequencing."
    };
  }

  return {
    strategy: "unmatched",
    confidence: "low",
    matchedVerseCount: 0,
    sourceDoc: mappedSourceDoc,
    notes: hasSourceDocs
      ? "No in-range verse match was found, so the field was left blank instead of using out-of-range text."
      : "No matching verse or paragraph content was available."
  };
};

export const applySourceDocsToProject = (
  project: ProjectState,
  sourceDocs: SourceDocument[],
  targetLanguage: TargetLanguage
) => {
  const byBlock = new Map<number, SourceDocument[]>();
  sourceDocs.forEach((doc) => {
    if (doc.inferredBlockNumber) {
      const current = byBlock.get(doc.inferredBlockNumber) ?? [];
      current.push(doc);
      byBlock.set(doc.inferredBlockNumber, current);
    }
  });

  const nextProject = {
    ...project,
    englishSourceDocs:
      targetLanguage === "english" ? sourceDocs : project.englishSourceDocs,
    hatamSourceDocs:
      targetLanguage === "hatam" ? sourceDocs : project.hatamSourceDocs,
    blocks: project.blocks.map((block, blockIndex) => {
      const matchingDocs =
        byBlock.get(block.blockNumber) ??
        (sourceDocs[blockIndex] ? [sourceDocs[blockIndex]] : []);

      const sourceParagraphs = matchingDocs.flatMap((doc) => doc.paragraphs);
      const sourceVerses = matchingDocs.flatMap((doc) => doc.verses);
      const hasStructuredVerses = sourceVerses.length > 0;
      const totalPanels = block.pages.flatMap((page) => page.panels).length;
      const panelVerseMappings = mapPanelTextFromVerses(
        totalPanels,
        block.scriptureRange,
        sourceVerses
      );
      let absolutePanelIndex = 0;

      return {
        ...block,
        pages: block.pages.map((page, pageIndex) => ({
          ...page,
          updatedAt: nowIso(),
          panels: page.panels.map((panel, panelIndex) => {
            const paragraphBaseIndex = pageIndex * page.panels.length * 2 + panelIndex * 2;
            const verseMapping = panelVerseMappings?.[absolutePanelIndex];
            absolutePanelIndex += 1;
            const existingNarratorText =
              targetLanguage === "english"
                ? panel.englishNarratorText
                : panel.hatamNarratorText;
            const existingBubbleText =
              targetLanguage === "english"
                ? panel.englishBubbleText
                : panel.hatamBubbleText;
            const fallbackNarratorText =
              sourceParagraphs[paragraphBaseIndex] ?? existingNarratorText;
            const fallbackBubbleText =
              panel.speaker === "Narrator"
                ? ""
                : sourceParagraphs[paragraphBaseIndex + 1] ?? existingBubbleText;
            const verseText = verseMapping?.verses.length
              ? formatVerseDisplayText(verseMapping.verses)
              : "";
            const verseContentText = verseMapping?.verses.length
              ? verseMapping.verses.map((item) => item.text).join(" ").replace(/\s+/g, " ").trim()
              : "";
            const mappedSourceDoc =
              verseMapping?.verses[0]?.sourceDoc ?? matchingDocs[0]?.fileName;
            const allowParagraphFallback = !hasStructuredVerses && sourceParagraphs.length > 0;
            const nextNarratorText = verseContentText
              ? extractNarrationRemainderText(verseContentText)
              : allowParagraphFallback
                ? fallbackNarratorText
                : matchingDocs.length === 0
                  ? existingNarratorText
                  : "";
            const nextBubbleTexts = buildBubbleTexts(
              panel.speaker,
              verseContentText,
              fallbackBubbleText,
              existingBubbleText,
              allowParagraphFallback,
              matchingDocs.length > 0
            );
            const nextBubbleText = nextBubbleTexts.join("\n\n");
            let dedupedNarratorText = nextNarratorText;
            if (
              panel.speaker !== "Narrator" &&
              stripVerseNumbers(nextBubbleText) &&
              stripVerseNumbers(nextBubbleText) === stripVerseNumbers(nextNarratorText)
            ) {
              dedupedNarratorText = "";
            }
            const nextAssignment = inferSourceAssignment(
              verseMapping,
              panel.scriptureReferences.narration,
              mappedSourceDoc,
              allowParagraphFallback,
              matchingDocs.length > 0
            );

            if (targetLanguage === "english") {
              const speechBubbles: SpeechBubble[] =
                syncEnglishSpeechBubbles(
                  panel,
                  nextBubbleTexts,
                  verseMapping?.rangeText ?? panel.scriptureReferences.bubble,
                  nextAssignment
                );
              const narrationBoxes: NarrationBox[] =
                panel.narrationBoxes.length > 0
                  ? panel.narrationBoxes.map((item, index) =>
                      index === 0
                        ? {
                            ...item,
                            englishText: dedupedNarratorText,
                            scriptureReference:
                              verseMapping?.rangeText ?? item.scriptureReference,
                            englishSourceAssignment: nextAssignment
                          }
                        : item
                    )
                  : dedupedNarratorText
                    ? [
                        makeNarrationBox(
                          dedupedNarratorText,
                          "",
                          verseMapping?.rangeText ?? panel.scriptureReferences.narration,
                          nextAssignment
                        )
                      ]
                    : [];
              return syncPanelLegacyFields({
                ...panel,
                speechBubbles,
                narrationBoxes,
                englishSourceAssignment: nextAssignment
              });
            }

            const speechBubbles: SpeechBubble[] =
              syncHatamSpeechBubbles(
                panel,
                nextBubbleTexts,
                verseMapping?.rangeText ?? panel.scriptureReferences.bubble,
                nextAssignment
              );
            const narrationBoxes: NarrationBox[] =
              panel.narrationBoxes.length > 0
                ? panel.narrationBoxes.map((item, index) =>
                    index === 0
                      ? {
                          ...item,
                          hatamText: dedupedNarratorText,
                          scriptureReference:
                            verseMapping?.rangeText ?? item.scriptureReference,
                          hatamSourceAssignment: nextAssignment
                        }
                      : item
                  )
                : dedupedNarratorText
                  ? [
                      makeNarrationBox(
                        "",
                        dedupedNarratorText,
                        verseMapping?.rangeText ?? panel.scriptureReferences.narration,
                        undefined,
                        nextAssignment
                      )
                    ]
                  : [];
            return syncPanelLegacyFields({
              ...panel,
              speechBubbles,
              narrationBoxes,
              scriptureReferences: {
                bubble:
                  panel.speaker === "Narrator"
                    ? undefined
                    : verseMapping?.rangeText ?? panel.scriptureReferences.bubble,
                narration:
                  verseMapping?.rangeText ?? panel.scriptureReferences.narration,
                sourceDoc: mappedSourceDoc ?? panel.scriptureReferences.sourceDoc
              },
              hatamSourceAssignment: nextAssignment,
              verification: {
                ...panel.verification,
                hatamExtractedVerified: false
              }
            });
          })
        }))
      };
    })
  };

  return applyPanelTitlesFromProjectSourceDocs(nextProject);
};
