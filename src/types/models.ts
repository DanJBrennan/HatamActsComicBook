export type ApprovalStatus =
  | "not_started"
  | "drafted"
  | "generated"
  | "needs_changes"
  | "approved"
  | "rejected"
  | "locked";

export type PageType = "title" | "comic" | "back_cover";

export type ImageVariant = "english" | "hatam";

export interface CharacterAnnotation {
  id: string;
  panelId?: string;
  panelNumber?: string;
  name: string;
  role?: string;
  x: number;
  y: number;
}

export interface PageImageAnnotations {
  english: CharacterAnnotation[];
  hatam: CharacterAnnotation[];
}

export interface ScriptureReferences {
  bubble?: string;
  narration?: string;
  sourceDoc?: string;
}

export interface VerseReference {
  book: string;
  chapter: number;
  verse: number;
}

export interface VerseRange {
  start: VerseReference;
  end: VerseReference;
}

export interface SourceVerse {
  id: string;
  reference: string;
  chapter: number;
  verse: number;
  text: string;
  sourceDoc: string;
}

export interface SourceParagraphTitle {
  id: string;
  reference: string;
  chapter: number;
  verse: number;
  text: string;
  sourceDoc: string;
}

export interface SourceAssignment {
  strategy: "verse_range" | "paragraph_fallback" | "unmatched";
  confidence: "high" | "medium" | "low";
  referenceRange?: string;
  matchedVerseCount: number;
  sourceDoc?: string;
  notes?: string;
}

export interface RevisionEntry {
  id: string;
  timestamp: string;
  action: string;
  notes?: string;
  promptPatch?: string;
}

export interface VerificationChecklist {
  hatamExtractedVerified: boolean;
  speakerVerified: boolean;
  textBubbleVerified: boolean;
  scriptureIntegrityLocked: boolean;
}

export interface SpeechBubble {
  id: string;
  order: number;
  speaker: string;
  englishText: string;
  hatamText: string;
  scriptureReference?: string;
  englishSourceAssignment?: SourceAssignment;
  hatamSourceAssignment?: SourceAssignment;
}

export interface NarrationBox {
  id: string;
  order: number;
  englishText: string;
  hatamText: string;
  scriptureReference?: string;
  englishSourceAssignment?: SourceAssignment;
  hatamSourceAssignment?: SourceAssignment;
}

export interface Panel {
  panelId: string;
  panelNumber: string;
  pageNumber: number;
  sceneDescription: string;
  englishPanelTitle: string;
  hatamPanelTitle: string;
  characters: string[];
  speaker: string;
  speechBubbles: SpeechBubble[];
  narrationBoxes: NarrationBox[];
  englishBubbleText: string;
  englishNarratorText: string;
  hatamBubbleText: string;
  hatamNarratorText: string;
  scriptureReferences: ScriptureReferences;
  englishSourceAssignment?: SourceAssignment;
  hatamSourceAssignment?: SourceAssignment;
  verification: VerificationChecklist;
  notes: string;
}

export interface PageImageSet {
  englishImagePath?: string;
  hatamImagePath?: string;
  englishImageDataUrl?: string;
  hatamImageDataUrl?: string;
}

export interface ImagePromptContext {
  continuityReminder: string;
  visualRequirements: string[];
  referenceSheets: string[];
  referenceImagePaths: string[];
  characterNotes: string[];
  sceneDirectives: string[];
  panelDirectives?: Record<string, string[]>;
}

export interface Page {
  pageId: string;
  pageNumber: number;
  blockId: string;
  pageType: PageType;
  title: string;
  panels: Panel[];
  images: PageImageSet;
  imageAnnotations?: PageImageAnnotations;
  approvedImages?: PageImageSet;
  approvedImageFiles?: PageImageSet;
  approvalStatus: ApprovalStatus;
  reviewerNotes: string;
  revisionHistory: RevisionEntry[];
  promptPatch: string;
  createdAt: string;
  updatedAt: string;
}

export interface Block {
  blockId: string;
  blockNumber: number;
  englishTitle: string;
  hatamTitle: string;
  scriptureRange: string;
  overview: string;
  goal: string;
  layoutStrategy: string;
  pages: Page[];
  status: ApprovalStatus;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  userAction: string;
  pageId?: string;
  blockId?: string;
  before?: unknown;
  after?: unknown;
  notes?: string;
}

export interface SourceDocument {
  id: string;
  fileName: string;
  inferredBlockNumber?: number;
  paragraphCount: number;
  extractedText: string;
  paragraphs: string[];
  paragraphTitles: SourceParagraphTitle[];
  verses: SourceVerse[];
  importedAt: string;
}

export interface ProjectState {
  projectTitle: string;
  introduction: string;
  globalImageDirection: string;
  masterScriptFileName?: string;
  masterScriptRevision?: string;
  masterScriptImportedAt?: string;
  blocks: Block[];
  titlePage: Page;
  backCoverPage: Page;
  englishSourceDocs: SourceDocument[];
  hatamSourceDocs: SourceDocument[];
  generationLog: LogEntry[];
  approvalLog: LogEntry[];
  scriptureIntegrityLog: LogEntry[];
  scriptUpdateLog: LogEntry[];
  fileImportLog: LogEntry[];
  errors: LogEntry[];
}
