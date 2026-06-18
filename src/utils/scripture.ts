import { VerseRange, VerseReference } from "../types/models";

const normalizeBook = (book: string) => book.trim() || "Acts";

export const formatVerseReference = (reference: VerseReference) =>
  `${reference.book} ${reference.chapter}:${reference.verse}`;

export const formatVerseRange = (range: VerseRange) => {
  const { start, end } = range;
  if (start.chapter === end.chapter) {
    return `${start.book} ${start.chapter}:${start.verse}-${end.verse}`;
  }
  return `${start.book} ${start.chapter}:${start.verse}-${end.chapter}:${end.verse}`;
};

export const parseVerseRange = (value: string): VerseRange | null => {
  const compact = value.replace(/\s+/g, " ").trim();
  const match = compact.match(/^([1-3]?\s?[A-Za-z]+)\s+(\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/i);
  if (!match) {
    return null;
  }

  const [, rawBook, startChapter, startVerse, maybeEndChapter, maybeEndVerse] = match;
  const book = normalizeBook(rawBook);
  const start: VerseReference = {
    book,
    chapter: Number(startChapter),
    verse: Number(startVerse)
  };
  const end: VerseReference = {
    book,
    chapter: maybeEndChapter ? Number(maybeEndChapter) : Number(startChapter),
    verse: maybeEndVerse ? Number(maybeEndVerse) : Number(startVerse)
  };

  return { start, end };
};

export const compareVerseReferences = (left: VerseReference, right: VerseReference) => {
  if (left.chapter !== right.chapter) {
    return left.chapter - right.chapter;
  }
  return left.verse - right.verse;
};

export const isReferenceInRange = (reference: VerseReference, range: VerseRange) =>
  compareVerseReferences(reference, range.start) >= 0 &&
  compareVerseReferences(reference, range.end) <= 0;

export const expandVerseRange = (range: VerseRange) => {
  const results: VerseReference[] = [];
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

export const chunkVerseRange = (range: VerseRange, parts: number) => {
  const verses = expandVerseRange(range);
  if (verses.length === 0 || parts <= 0) {
    return [];
  }

  const size = Math.ceil(verses.length / parts);
  const chunks: VerseRange[] = [];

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
