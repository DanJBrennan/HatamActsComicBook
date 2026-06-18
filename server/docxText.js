import JSZip from "jszip";

const normalizeWhitespace = (value) => value.replace(/\s+/g, " ").trim();

const stripXml = (value) =>
  normalizeWhitespace(
    value
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
  );

const extractParagraphsFromXml = (xml) => {
  const paragraphMatches = xml.match(/<w:p[\s\S]*?<\/w:p>/g) ?? [];
  return paragraphMatches
    .map((paragraphXml) => {
      const textRuns = Array.from(paragraphXml.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g));
      return normalizeWhitespace(textRuns.map((match) => stripXml(match[1] ?? "")).join(" "));
    })
    .filter(Boolean);
};

const chapterHeadingPattern =
  /^(?:(?:acts?|kisah|chapter|pasal)\s+(\d{1,3})\b[:.-]?\s*)/i;

const verseStartPattern =
  /(^|\s)(\d{1,3})(?=(?:\s{1,3}|["'\u201c\u201d]?)[A-Za-z\u00C0-\u024F])/g;

const paragraphTitlePattern = /^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F\s-]{1,120}$/;

const parseChapterFromText = (paragraph, previousChapter) => {
  const chapterMatch =
    paragraph.match(/(?:chapter|pasal|kisah|acts?)\s+(\d{1,3})/i) ??
    paragraph.match(/^(\d{1,3})[:.]\d{1,3}\b/);
  return chapterMatch ? Number(chapterMatch[1]) : previousChapter;
};

const isLikelyParagraphTitle = (paragraph) => {
  const normalized = normalizeWhitespace(paragraph);
  const wordCount = normalized.split(/\s+/).filter(Boolean).length;

  return (
    wordCount >= 2 &&
    wordCount <= 14 &&
    paragraphTitlePattern.test(normalized)
  );
};

export const extractDocxDataFromBuffer = async (buffer, fileName) => {
  const zip = await JSZip.loadAsync(buffer);
  const documentFile = zip.file("word/document.xml");
  if (!documentFile) {
    throw new Error(`Could not find word/document.xml in ${fileName}`);
  }

  const xml = await documentFile.async("string");
  const paragraphs = extractParagraphsFromXml(xml);
  let currentChapter = 1;
  const verses = [];
  const paragraphTitles = [];
  let pendingTitle = null;

  paragraphs.forEach((paragraph, paragraphIndex) => {
    currentChapter = parseChapterFromText(paragraph, currentChapter);
    const verseParagraph = normalizeWhitespace(paragraph.replace(chapterHeadingPattern, ""));
    const starts = Array.from(verseParagraph.matchAll(verseStartPattern)).map((match) => ({
      verse: Number(match[2]),
      startIndex: match.index + match[1].length
    }));
    if (starts.length === 0) {
      if (!chapterHeadingPattern.test(paragraph) && isLikelyParagraphTitle(paragraph)) {
        pendingTitle = paragraph;
      }
      return;
    }

    if (pendingTitle) {
      paragraphTitles.push({
        id: `${fileName}-title-${paragraphIndex}-${starts[0].verse}`,
        reference: `Acts ${currentChapter}:${starts[0].verse}`,
        chapter: currentChapter,
        verse: starts[0].verse,
        text: pendingTitle,
        sourceDoc: fileName
      });
      pendingTitle = null;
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
        id: `${fileName}-${paragraphIndex}-${start.verse}`,
        reference: `Acts ${currentChapter}:${start.verse}`,
        chapter: currentChapter,
        verse: start.verse,
        text,
        sourceDoc: fileName
      });
    });
  });

  return {
    paragraphs,
    paragraphTitles,
    verses,
    extractedText: paragraphs.join("\n"),
    paragraphCount: paragraphs.length
  };
};
