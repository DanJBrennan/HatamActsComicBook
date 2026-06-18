import JSZip from "jszip";
import { SourceParagraphTitle, SourceVerse } from "../types/models";
import { makeId } from "../utils/ids";

const normalizeWhitespace = (value: string) => value.replace(/\s+/g, " ").trim();

const extractXmlText = (node: ParentNode) => {
  const textNodes = Array.from(node.querySelectorAll("w\\:t, t"));
  return normalizeWhitespace(textNodes.map((item) => item.textContent ?? "").join(""));
};

export const extractDocxParagraphs = async (file: File) => {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const documentXml = await zip.file("word/document.xml")?.async("string");

  if (!documentXml) {
    throw new Error(`Could not find word/document.xml in ${file.name}`);
  }

  const parser = new DOMParser();
  const xml = parser.parseFromString(documentXml, "application/xml");
  const paragraphs = Array.from(xml.querySelectorAll("w\\:p, p"))
    .map(extractXmlText)
    .map(normalizeWhitespace)
    .filter(Boolean);

  return paragraphs;
};

const chapterHeadingPattern =
  /^(?:(?:acts?|kisah|chapter|pasal)\s+(\d{1,3})\b[:.-]?\s*)/i;

const verseStartPattern =
  /(^|\s)(\d{1,3})(?=(?:\s{1,3}|["'\u201c\u201d]?)[A-Za-z\u00C0-\u024F])/g;

const paragraphTitlePattern = /^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F\s-]{1,120}$/;

const parseChapterFromText = (paragraph: string, previousChapter: number) => {
  const chapterMatch =
    paragraph.match(/(?:chapter|pasal|kisah|acts?)\s+(\d{1,3})/i) ??
    paragraph.match(/^(\d{1,3})[:.]\d{1,3}\b/);
  return chapterMatch ? Number(chapterMatch[1]) : previousChapter;
};

const isLikelyParagraphTitle = (paragraph: string) => {
  const normalized = normalizeWhitespace(paragraph);
  const wordCount = normalized.split(/\s+/).filter(Boolean).length;

  return (
    wordCount >= 2 &&
    wordCount <= 14 &&
    paragraphTitlePattern.test(normalized)
  );
};

export const extractDocxVerses = (paragraphs: string[], fileName: string) => {
  const verses: SourceVerse[] = [];
  let currentChapter = 1;

  paragraphs.forEach((paragraph, paragraphIndex) => {
    currentChapter = parseChapterFromText(paragraph, currentChapter);
    const verseParagraph = normalizeWhitespace(paragraph.replace(chapterHeadingPattern, ""));
    const starts = Array.from(verseParagraph.matchAll(verseStartPattern)).map((match) => ({
      verse: Number(match[2]),
      startIndex: match.index === undefined ? -1 : match.index + match[1].length
    }));

    if (starts.length === 0) {
      return;
    }

    starts.forEach((start, index) => {
      const endIndex =
        index + 1 < starts.length ? starts[index + 1].startIndex : verseParagraph.length;
      const text = normalizeWhitespace(
        verseParagraph.slice(start.startIndex + String(start.verse).length, endIndex)
      );
      if (!text) {
        return;
      }

      verses.push({
        id: makeId("verse"),
        reference: `Acts ${currentChapter}:${start.verse}`,
        chapter: currentChapter,
        verse: start.verse,
        text,
        sourceDoc: fileName
      });
    });
  });

  return verses;
};

export const extractDocxParagraphTitles = (
  paragraphs: string[],
  fileName: string
) => {
  const titles: SourceParagraphTitle[] = [];
  let currentChapter = 1;
  let pendingTitle: string | null = null;

  paragraphs.forEach((paragraph) => {
    currentChapter = parseChapterFromText(paragraph, currentChapter);
    const verseParagraph = normalizeWhitespace(paragraph.replace(chapterHeadingPattern, ""));
    const starts = Array.from(verseParagraph.matchAll(verseStartPattern)).map((match) => ({
      verse: Number(match[2])
    }));

    if (starts.length === 0) {
      const looksLikeChapterHeading = chapterHeadingPattern.test(paragraph);
      pendingTitle =
        looksLikeChapterHeading || !isLikelyParagraphTitle(paragraph)
          ? pendingTitle
          : paragraph;
      return;
    }

    if (!pendingTitle) {
      return;
    }

    titles.push({
      id: makeId("title"),
      reference: `Acts ${currentChapter}:${starts[0].verse}`,
      chapter: currentChapter,
      verse: starts[0].verse,
      text: pendingTitle,
      sourceDoc: fileName
    });
    pendingTitle = null;
  });

  return titles;
};
