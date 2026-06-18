import { SourceDocument } from "../types/models";
import { makeId } from "../utils/ids";
import { nowIso } from "../utils/time";
import {
  extractDocxParagraphs,
  extractDocxParagraphTitles,
  extractDocxVerses
} from "./docxText";

export const inferBlockNumberFromFileName = (fileName: string) => {
  const match =
    fileName.match(/(?:acts?|block|buku|kisah)[^\d]{0,6}(\d{1,2})/i) ??
    fileName.match(/(\d{1,2})/);
  if (!match) {
    return undefined;
  }
  const value = Number(match[1]);
  return Number.isInteger(value) && value >= 1 && value <= 10 ? value : undefined;
};

export const buildSourceDocFromFile = async (file: File): Promise<SourceDocument> => {
  const paragraphs = await extractDocxParagraphs(file);
  const paragraphTitles = extractDocxParagraphTitles(paragraphs, file.name);
  const verses = extractDocxVerses(paragraphs, file.name);
  return {
    id: makeId("source"),
    fileName: file.name,
    inferredBlockNumber: inferBlockNumberFromFileName(file.name),
    paragraphCount: paragraphs.length,
    extractedText: paragraphs.join("\n"),
    paragraphs,
    paragraphTitles,
    verses,
    importedAt: nowIso()
  };
};
