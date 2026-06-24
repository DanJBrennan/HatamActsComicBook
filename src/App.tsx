import { useEffect, useMemo, useState } from "react";
import { createMockProject } from "./services/mockProject";
import CharacterReferenceTools from "./components/CharacterReferenceTools";
import { importEnglishDocxFiles, importEnglishSourceDocs } from "./services/englishDocxImport";
import { importMockHatamText } from "./services/mockHatamImport";
import { importHatamDocxFiles, importHatamSourceDocs } from "./services/hatamDocxImport";
import { HATAM_TEXT_SAFETY_RULE } from "./data/characterCatalog";
import { buildReviewerHtml } from "./services/reviewerHtml";
import { buildScriptBookBlob } from "./services/scriptBook";
import { buildProjectFromMasterStoryboard } from "./services/masterStoryboardProject";
import { MASTER_SCRIPT_REVISION } from "./services/masterStoryboardProject";
import { generatePageImage } from "./services/imageGeneration";
import {
  importEnglishDocsFromLocalFolder,
  importHatamDocsFromLocalFolder,
  loadMasterStoryboardDoc
} from "./services/localBackend";
import {
  applyPanelTitlesFromProjectSourceDocs,
  remapProjectSourceDocs
} from "./services/sourceDocMapping";
import {
  Page,
  Panel,
  ProjectState,
  ApprovalStatus,
  LogEntry,
  SpeechBubble,
  NarrationBox,
  ImageVariant,
  CharacterAnnotation
} from "./types/models";
import { downloadBlob } from "./utils/download";
import { makeId } from "./utils/ids";
import {
  makeNarrationBox,
  makeSpeechBubble,
  syncPanelLegacyFields
} from "./utils/panelState";
import { stripVerseNumbers } from "./utils/panelText";
import { expandVerseRange, parseVerseRange } from "./utils/scripture";
import { normalizeProjectState } from "./utils/projectState";
import { loadProjectState, saveProjectState } from "./utils/storage";
import { fileTimestamp, formatLongDate, nowIso } from "./utils/time";
import { buildPageImagePromptContext } from "./utils/canonPrompting";

type Selection =
  | { kind: "title" }
  | { kind: "back_cover" }
  | { kind: "comic"; blockId: string; pageId: string };

interface ImageGenerationProgress {
  completed: number;
  total: number;
  currentStep: string;
}

interface GeneratedPageImages {
  englishAnnotations: CharacterAnnotation[];
  englishBlob: Blob;
  hatamAnnotations: CharacterAnnotation[];
  hatamBlob: Blob;
  englishImageDataUrl: string;
  hatamImageDataUrl: string;
}

interface SavedApprovedImagesPayload {
  directory: string;
  englishFileName: string;
  englishFilePath: string;
  hatamFileName: string;
  hatamFilePath: string;
  saved: boolean;
}

interface ApprovedImageRecord {
  approvalStamp: string;
  fileName: string;
  relativePath: string;
  url: string;
}

interface ApprovedImageIndexPayload {
  pages: Record<
    number,
    {
      english: ApprovedImageRecord | null;
      hatam: ApprovedImageRecord | null;
    }
  >;
}

interface ExpandedImageState {
  pageId: string;
  src: string;
  title: string;
  variant: ImageVariant;
}

type LightboxViewMode = "fit-width" | "actual-size";

interface AnnotationSearchResult {
  pageId: string;
  pageNumber: number;
  pageTitle: string;
  imageSrc?: string;
  imageVariant: ImageVariant;
  matches: Array<CharacterAnnotation & { variant: ImageVariant }>;
}

const statusPalette: Record<ApprovalStatus, string> = {
  not_started: "#94a3b8",
  drafted: "#f59e0b",
  generated: "#38bdf8",
  needs_changes: "#fb7185",
  approved: "#4ade80",
  rejected: "#ef4444",
  locked: "#a78bfa"
};

const parseVisibleVerseNumbers = (value: string) => {
  const matches = Array.from(
    value.matchAll(/(^|\s)(\d{1,3})(?=\s|[A-Za-z\u00C0-\u024F\u201c\u201d"'])/g)
  );
  const verseNumbers = matches.map((match) => Number(match[2])).filter((value) => Number.isInteger(value));
  return Array.from(new Set(verseNumbers));
};

const getVerseCoverage = (reference: string | undefined, text: string) => {
  const parsedRange = reference ? parseVerseRange(reference) : null;
  const visibleVerses = parseVisibleVerseNumbers(text);

  if (!parsedRange) {
    return {
      valid: true,
      expectedVerses: [] as number[],
      visibleVerses,
      missingVerses: [] as number[],
      unexpectedVerses: [] as number[]
    };
  }

  const expanded = expandVerseRange(parsedRange);
  const sameChapter =
    expanded.length > 0 &&
    expanded.every((item) => item.chapter === expanded[0].chapter);

  if (!sameChapter) {
    return {
      valid: true,
      expectedVerses: expanded.map((item) => item.verse),
      visibleVerses,
      missingVerses: [] as number[],
      unexpectedVerses: [] as number[]
    };
  }

  const expectedVerses = expanded.map((item) => item.verse);
  if (text.trim() && visibleVerses.length === 0) {
    return {
      valid: true,
      expectedVerses,
      visibleVerses,
      missingVerses: [] as number[],
      unexpectedVerses: [] as number[]
    };
  }

  const missingVerses = expectedVerses.filter((verse) => !visibleVerses.includes(verse));
  const unexpectedVerses = visibleVerses.filter((verse) => !expectedVerses.includes(verse));

  return {
    valid: missingVerses.length === 0 && unexpectedVerses.length === 0,
    expectedVerses,
    visibleVerses,
    missingVerses,
    unexpectedVerses
  };
};

const allPages = (project: ProjectState) => [
  project.titlePage,
  ...project.blocks.flatMap((block) => block.pages),
  project.backCoverPage
];

const FRONT_COVER_SCENE_DESCRIPTION =
  "Match the approved front cover composition with an absolute cast limit: exactly five human figures total may appear in the entire image, and they must be Jesus, Peter, Paul, James son of Zebedee, and John son of Zebedee. Jesus is centered in the foreground with a radiant golden sky behind him, Peter is at upper left, James son of Zebedee is at upper right, Paul is at lower left holding scrolls, and John son of Zebedee is at lower right. Keep the bold ACTS title across the top, the dove at upper right, the ship at left, and the Jerusalem city backdrop so the layout stays aligned with the approved cover. The ship must contain no sailors or passengers. The city must contain no pedestrians, guards, crowds, silhouettes, or distant human figures. Background areas must stay architecture, sky, light, dove, ship, and landscape only. If any extra person would appear anywhere in the frame, omit that person entirely.";

const FRONT_COVER_CHARACTERS = [
  "Jesus",
  "Peter",
  "Paul",
  "James son of Zebedee",
  "John son of Zebedee"
];

const normalizeFrontMatterPage = (page: Page, kind: "front_cover" | "back_cover"): Page => {
  if (kind === "front_cover") {
    const normalizedPageNumber = 0;
    const normalizedTitle = "Front Cover";
    const nextPanels = page.panels.map((panel, index) =>
      syncPanelLegacyFields({
        ...panel,
        pageNumber: normalizedPageNumber,
        panelNumber: `Panel ${normalizedPageNumber}.${index + 1}`,
        sceneDescription: FRONT_COVER_SCENE_DESCRIPTION,
        characters: FRONT_COVER_CHARACTERS,
        speechBubbles: [],
        narrationBoxes: [],
        englishBubbleText: "",
        englishNarratorText: "",
        hatamBubbleText: "",
        hatamNarratorText: "",
        scriptureReferences: {},
        speaker: "Narrator",
        notes: ""
      })
    );

    if (
      page.pageNumber === normalizedPageNumber &&
      page.title === normalizedTitle &&
      nextPanels.every(
        (panel, index) =>
          panel.pageNumber === page.panels[index]?.pageNumber &&
          panel.panelNumber === page.panels[index]?.panelNumber &&
          panel.sceneDescription === page.panels[index]?.sceneDescription &&
          panel.characters.join("|") === page.panels[index]?.characters.join("|") &&
          panel.narrationBoxes.length === page.panels[index]?.narrationBoxes.length
      )
    ) {
      return page;
    }

    return {
      ...page,
      pageNumber: normalizedPageNumber,
      title: normalizedTitle,
      panels: nextPanels
    };
  }

  return page.title === "Back Cover" ? page : { ...page, title: "Back Cover" };
};

const hasNarrationNoteOnly = (panel: Panel) =>
  panel.narrationBoxes.some((item) =>
    [item.englishText, item.hatamText].some((text) =>
      text.trim().toLowerCase().startsWith("(no narration needed")
    )
  );

const hasKnownStoryboardMismatch = (project: ProjectState) => {
  const pageFive = allPages(project).find(
    (page) => page.pageType === "comic" && page.pageNumber === 5
  );
  const panelFiveTwo = pageFive?.panels.find((panel) => panel.panelNumber === "Panel 5.2");

  if (!panelFiveTwo) {
    return false;
  }

  const crowdBubble = panelFiveTwo.speechBubbles.find(
    (bubble) => bubble.scriptureReference === "Acts 2:7-12"
  );
  const hasUnexpectedThirdBubble = panelFiveTwo.speechBubbles.length > 2;
  const crowdBubbleMissingHatam = Boolean(
    crowdBubble && !crowdBubble.hatamText.trim()
  );

  return hasUnexpectedThirdBubble || crowdBubbleMissingHatam;
};

const blobToBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Failed to read image blob."));
        return;
      }
      const [, base64 = ""] = result.split(",", 2);
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Failed to convert image blob to base64."));
    reader.readAsDataURL(blob);
  });

const blobToDataUrl = (blob: Blob) =>
  blobToBase64(blob).then((base64) => `data:${blob.type || "image/png"};base64,${base64}`);

const getImageSrc = (
  imageSet: { englishImagePath?: string; hatamImagePath?: string; englishImageDataUrl?: string; hatamImageDataUrl?: string },
  variant: "english" | "hatam"
) =>
  variant === "english"
    ? imageSet.englishImageDataUrl ?? imageSet.englishImagePath
    : imageSet.hatamImageDataUrl ?? imageSet.hatamImagePath;

const getPageImageSrc = (page: Page, variant: ImageVariant) =>
  getImageSrc(page.approvedImages ?? {}, variant) ?? getImageSrc(page.images, variant);

const getAnnotationsForVariant = (page: Page, variant: ImageVariant) =>
  variant === "english"
    ? page.imageAnnotations?.english ?? []
    : page.imageAnnotations?.hatam ?? [];

const getAnnotationLabel = (annotation: CharacterAnnotation) =>
  annotation.name.trim() || annotation.role?.trim() || "Unlabeled";

const getAnnotationDetails = (annotation: CharacterAnnotation) =>
  annotation.role?.trim() && annotation.role?.trim() !== annotation.name.trim()
    ? annotation.role.trim()
    : annotation.panelNumber?.trim() || "";

const normalizeAnnotationSearchQuery = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/^which\s+panels?\s+(is|are)\s+/i, "")
    .replace(/^show\s+me\s+/i, "")
    .replace(/^where\s+is\s+/i, "")
    .replace(/\s+in\??$/i, "")
    .replace(/\?/g, "")
    .trim();

const getAnnotationSearchText = (annotation: CharacterAnnotation) =>
  [
    annotation.name,
    annotation.role,
    annotation.panelNumber,
    annotation.panelId
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

const MASTER_SCRIPT_FILE = "Master Storyboard v5.docx";

const mergeApprovedImagesIntoProject = (
  project: ProjectState,
  approvedPages: ApprovedImageIndexPayload["pages"]
) => {
  let changed = false;

  const mergePage = (page: Page): Page => {
    const approvedEntry = approvedPages[page.pageNumber];
    if (!approvedEntry) {
      return page;
    }

    const nextApprovedImages = {
      englishImagePath:
        approvedEntry.english?.url ?? page.approvedImages?.englishImagePath,
      hatamImagePath: approvedEntry.hatam?.url ?? page.approvedImages?.hatamImagePath
    };
    const nextApprovedFiles = {
      englishImagePath:
        approvedEntry.english?.relativePath ?? page.approvedImageFiles?.englishImagePath,
      hatamImagePath:
        approvedEntry.hatam?.relativePath ?? page.approvedImageFiles?.hatamImagePath
    };
    const nextImages = {
      englishImagePath:
        page.images.englishImagePath ?? approvedEntry.english?.url,
      hatamImagePath: page.images.hatamImagePath ?? approvedEntry.hatam?.url,
      englishImageDataUrl: page.images.englishImageDataUrl,
      hatamImageDataUrl: page.images.hatamImageDataUrl
    };

    if (
      nextApprovedImages.englishImagePath === page.approvedImages?.englishImagePath &&
      nextApprovedImages.hatamImagePath === page.approvedImages?.hatamImagePath &&
      nextApprovedFiles.englishImagePath === page.approvedImageFiles?.englishImagePath &&
      nextApprovedFiles.hatamImagePath === page.approvedImageFiles?.hatamImagePath &&
      nextImages.englishImagePath === page.images.englishImagePath &&
      nextImages.hatamImagePath === page.images.hatamImagePath
    ) {
      return page;
    }

    changed = true;
    return {
      ...page,
      images: nextImages,
      approvedImages: nextApprovedImages,
      approvedImageFiles: nextApprovedFiles
    };
  };

  const nextProject = {
    ...project,
    titlePage: mergePage(project.titlePage),
    backCoverPage: mergePage(project.backCoverPage),
    blocks: project.blocks.map((block) => ({
      ...block,
      pages: block.pages.map(mergePage)
    }))
  };

  return changed ? nextProject : project;
};

const hydrateProjectState = (project: ProjectState) =>
  (() => {
    const normalizedProject = normalizeProjectState(project);
    const withFrontMatterLabels = {
      ...normalizedProject,
      titlePage: normalizeFrontMatterPage(normalizedProject.titlePage, "front_cover"),
      backCoverPage: normalizeFrontMatterPage(normalizedProject.backCoverPage, "back_cover")
    };

    return project.masterScriptFileName
      ? withFrontMatterLabels
      : applyPanelTitlesFromProjectSourceDocs(remapProjectSourceDocs(withFrontMatterLabels));
  })();

const getPageTypeLabel = (page: Page) =>
  page.pageType === "title"
    ? "front cover"
    : page.pageType === "back_cover"
      ? "back cover"
      : "comic";

const findSelectedPage = (project: ProjectState, selection: Selection): Page => {
  if (selection.kind === "title") return project.titlePage;
  if (selection.kind === "back_cover") return project.backCoverPage;

  const block = project.blocks.find((item) => item.blockId === selection.blockId);
  const page = block?.pages.find((item) => item.pageId === selection.pageId);
  if (!page) {
    throw new Error("Selected page was not found.");
  }
  return page;
};

const findPageById = (project: ProjectState, pageId: string) => {
  if (project.titlePage.pageId === pageId) {
    return project.titlePage;
  }
  if (project.backCoverPage.pageId === pageId) {
    return project.backCoverPage;
  }

  for (const block of project.blocks) {
    const page = block.pages.find((item) => item.pageId === pageId);
    if (page) {
      return page;
    }
  }

  return null;
};

const updatePageById = (
  project: ProjectState,
  pageId: string,
  updater: (page: Page) => Page
) => {
  if (project.titlePage.pageId === pageId) {
    return { ...project, titlePage: updater(project.titlePage) };
  }
  if (project.backCoverPage.pageId === pageId) {
    return { ...project, backCoverPage: updater(project.backCoverPage) };
  }

  return {
    ...project,
    blocks: project.blocks.map((block) => ({
      ...block,
      pages: block.pages.map((page) => (page.pageId === pageId ? updater(page) : page))
    }))
  };
};

const updateSelectedPage = (
  project: ProjectState,
  selection: Selection,
  updater: (page: Page) => Page
) => {
  if (selection.kind === "title") {
    return { ...project, titlePage: updater(project.titlePage) };
  }
  if (selection.kind === "back_cover") {
    return { ...project, backCoverPage: updater(project.backCoverPage) };
  }

  return {
    ...project,
    blocks: project.blocks.map((block) =>
      block.blockId !== selection.blockId
        ? block
        : {
            ...block,
            pages: block.pages.map((page) =>
              page.pageId === selection.pageId ? updater(page) : page
            )
          }
    )
  };
};

const appendLog = (
  project: ProjectState,
  key:
    | "generationLog"
    | "approvalLog"
    | "scriptureIntegrityLog"
    | "scriptUpdateLog"
    | "fileImportLog"
    | "errors",
  entry: LogEntry
) => ({
  ...project,
  [key]: [entry, ...project[key]]
});

const blockingIssuesForPage = (page: Page) =>
  page.pageType !== "comic"
    ? []
    : page.panels.flatMap((panel) => {
        const issues: string[] = [];
        if (!panel.hatamNarratorText && !panel.hatamBubbleText) {
          issues.push(`${panel.panelNumber}: missing Hatam text`);
        }
        if (!panel.scriptureReferences.narration && !hasNarrationNoteOnly(panel)) {
          issues.push(`${panel.panelNumber}: missing narration reference`);
        }
        if (!panel.scriptureReferences.sourceDoc) {
          issues.push(`${panel.panelNumber}: missing local DOCX source record`);
        }
        if (!panel.speaker) {
          issues.push(`${panel.panelNumber}: missing speaker`);
        }
        panel.speechBubbles.forEach((bubble, index) => {
          const englishCoverage = getVerseCoverage(
            bubble.scriptureReference,
            bubble.englishText
          );
          const hatamCoverage = getVerseCoverage(
            bubble.scriptureReference,
            bubble.hatamText
          );
          if (!englishCoverage.valid) {
            issues.push(
              `${panel.panelNumber} bubble ${index + 1}: English verse mismatch (missing ${englishCoverage.missingVerses.join(", ") || "none"}; unexpected ${englishCoverage.unexpectedVerses.join(", ") || "none"})`
            );
          }
          if (!hatamCoverage.valid) {
            issues.push(
              `${panel.panelNumber} bubble ${index + 1}: Hatam verse mismatch (missing ${hatamCoverage.missingVerses.join(", ") || "none"}; unexpected ${hatamCoverage.unexpectedVerses.join(", ") || "none"})`
            );
          }
        });
        panel.narrationBoxes.forEach((item, index) => {
          const englishCoverage = getVerseCoverage(
            item.scriptureReference,
            item.englishText
          );
          const hatamCoverage = getVerseCoverage(
            item.scriptureReference,
            item.hatamText
          );
          if (!englishCoverage.valid) {
            issues.push(
              `${panel.panelNumber} narration ${index + 1}: English verse mismatch (missing ${englishCoverage.missingVerses.join(", ") || "none"}; unexpected ${englishCoverage.unexpectedVerses.join(", ") || "none"})`
            );
          }
          if (!hatamCoverage.valid) {
            issues.push(
              `${panel.panelNumber} narration ${index + 1}: Hatam verse mismatch (missing ${hatamCoverage.missingVerses.join(", ") || "none"}; unexpected ${hatamCoverage.unexpectedVerses.join(", ") || "none"})`
            );
          }
        });
        return issues;
      });

const reviewWarningsForPage = (page: Page) =>
  page.pageType !== "comic"
    ? []
    : page.panels.flatMap((panel) => {
        const warnings: string[] = [];
        if (!panel.verification.hatamExtractedVerified) {
          warnings.push(`${panel.panelNumber}: Hatam extraction not verified`);
        }
        if (!panel.verification.speakerVerified) {
          warnings.push(`${panel.panelNumber}: speaker attribution not verified`);
        }
        if (!panel.verification.textBubbleVerified) {
          warnings.push(`${panel.panelNumber}: text bubble assignment not verified`);
        }
        if (
          panel.verification.scriptureIntegrityLocked &&
          !panel.verification.hatamExtractedVerified
        ) {
          warnings.push(`${panel.panelNumber}: scripture text is locked before Hatam verification`);
        }
        return warnings;
      });

function App() {
  const [savedProject] = useState<ProjectState | null>(() => loadProjectState());
  const [loadedFromSavedState] = useState(() => Boolean(savedProject));
  const [project, setProject] = useState<ProjectState>(() =>
    hydrateProjectState(savedProject ?? createMockProject())
  );
  const [needsStartupRebuild, setNeedsStartupRebuild] = useState(() => {
    if (!savedProject) {
      return false;
    }

    return !(
      savedProject.masterScriptFileName === MASTER_SCRIPT_FILE &&
      savedProject.masterScriptRevision === MASTER_SCRIPT_REVISION &&
      !hasKnownStoryboardMismatch(savedProject)
    );
  });
  const [selection, setSelection] = useState<Selection>({ kind: "comic", blockId: project.blocks[0].blockId, pageId: project.blocks[0].pages[0].pageId });
  const [busyMessage, setBusyMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);
  const [imageGenerationProgress, setImageGenerationProgress] =
    useState<ImageGenerationProgress | null>(null);
  const [batchSelectionPageIds, setBatchSelectionPageIds] = useState<string[]>([]);
  const [activeGenerationPageIds, setActiveGenerationPageIds] = useState<string[]>([]);
  const [batchConcurrency, setBatchConcurrency] = useState(2);
  const [expandedImage, setExpandedImage] = useState<ExpandedImageState | null>(null);
  const [lightboxViewMode, setLightboxViewMode] = useState<LightboxViewMode>("fit-width");
  const [lightboxZoomScale, setLightboxZoomScale] = useState(1);
  const [expandedImageNaturalSize, setExpandedImageNaturalSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [annotationOverlayEnabled, setAnnotationOverlayEnabled] = useState(true);
  const [annotationSearchQuery, setAnnotationSearchQuery] = useState("");
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [localEnglishDir, setLocalEnglishDir] = useState("C:\\Users\\danbr\\Downloads\\English\\Acts\\");
  const [localHatamDir, setLocalHatamDir] = useState("C:\\Users\\danbr\\Downloads\\Hatam\\Acts\\");

  useEffect(() => {
    saveProjectState(project);
  }, [project]);

  useEffect(() => {
    setExpandedImageNaturalSize(null);
    setLightboxViewMode("fit-width");
    setLightboxZoomScale(1);
  }, [expandedImage?.src]);

  useEffect(() => {
    const validPageIds = new Set(allPages(project).map((page) => page.pageId));
    setBatchSelectionPageIds((current) => {
      const filtered = current.filter((pageId) => validPageIds.has(pageId));
      return filtered.length === current.length ? current : filtered;
    });
    setActiveGenerationPageIds((current) => {
      const filtered = current.filter((pageId) => validPageIds.has(pageId));
      return filtered.length === current.length ? current : filtered;
    });
  }, [project]);

  useEffect(() => {
    let cancelled = false;

    const loadApprovedImages = async () => {
      try {
        const response = await fetch("/api/approved-images");
        if (!response.ok) {
          return;
        }

        const payload = (await response.json()) as ApprovedImageIndexPayload;
        if (cancelled) {
          return;
        }

        setProject((current) => mergeApprovedImagesIntoProject(current, payload.pages ?? {}));
      } catch (caught) {
        console.warn("Failed to load approved images from disk.", caught);
      }
    };

    loadApprovedImages();

    return () => {
      cancelled = true;
    };
  }, [project.masterScriptFileName, project.blocks.length]);

  useEffect(() => {
    if (loadedFromSavedState) {
      return;
    }

    let cancelled = false;

    const bootstrapFromMasterScript = async () => {
      try {
        const sourceDoc = await loadMasterStoryboardDoc();
        if (cancelled) {
          return;
        }

        const nextProject = hydrateProjectState(
          buildProjectFromMasterStoryboard(sourceDoc)
        );
        setProject(nextProject);
        setSelection({
          kind: "comic",
          blockId: nextProject.blocks[0].blockId,
          pageId: nextProject.blocks[0].pages[0].pageId
        });
        setError(null);
      } catch (caught) {
        if (!cancelled) {
          const message =
            caught instanceof Error ? caught.message : "Unknown master script load error";
          setError(message);
        }
      }
    };

    bootstrapFromMasterScript();

    return () => {
      cancelled = true;
    };
  }, [loadedFromSavedState]);

  useEffect(() => {
    if (!loadedFromSavedState || !needsStartupRebuild) {
      return;
    }

    let cancelled = false;

    const rebuildFromCurrentMaster = async () => {
      setBusyMessage(`Loading ${MASTER_SCRIPT_FILE}...`);
      try {
        const sourceDoc = await loadMasterStoryboardDoc();
        if (cancelled) {
          return;
        }

        const rebuiltProject = hydrateProjectState(
          buildProjectFromMasterStoryboard(sourceDoc, {
            projectTitle: project.projectTitle,
            globalImageDirection: project.globalImageDirection,
            englishSourceDocs: project.englishSourceDocs,
            hatamSourceDocs: project.hatamSourceDocs,
            generationLog: project.generationLog,
            approvalLog: project.approvalLog,
            scriptureIntegrityLog: project.scriptureIntegrityLog,
            scriptUpdateLog: project.scriptUpdateLog,
            fileImportLog: project.fileImportLog,
            errors: project.errors
          })
        );

        setProject(rebuiltProject);
        setSelection({
          kind: "comic",
          blockId: rebuiltProject.blocks[0].blockId,
          pageId: rebuiltProject.blocks[0].pages[0].pageId
        });
        setNeedsStartupRebuild(false);
        setError(null);
      } catch (caught) {
        if (!cancelled) {
          const message =
            caught instanceof Error ? caught.message : "Unknown master script rebuild error";
          setError(message);
          logAndSetProject("errors", "master_script_rebuild_error", message);
        }
      } finally {
        if (!cancelled) {
          setBusyMessage("");
        }
      }
    };

    rebuildFromCurrentMaster();

    return () => {
      cancelled = true;
    };
  }, [loadedFromSavedState, needsStartupRebuild, project]);

  const selectedPage = useMemo(() => findSelectedPage(project, selection), [project, selection]);
  const comicPages = useMemo(
    () => project.blocks.flatMap((block) => block.pages),
    [project]
  );
  const pageBlockingIssues = blockingIssuesForPage(selectedPage);
  const pageReviewWarnings = reviewWarningsForPage(selectedPage);
  const pageCount = allPages(project).length;
  const printPadding = pageCount % 4 === 0 ? 0 : 4 - (pageCount % 4);
  const structureIsCurrent = useMemo(
    () =>
      project.masterScriptFileName === MASTER_SCRIPT_FILE &&
      project.masterScriptRevision === MASTER_SCRIPT_REVISION,
    [project]
  );
  const selectedBlock =
    selection.kind === "comic"
      ? project.blocks.find((block) => block.blockId === selection.blockId) ?? null
      : null;
  const selectedBatchPages = useMemo(
    () =>
      batchSelectionPageIds
        .map((pageId) => findPageById(project, pageId))
        .filter((page): page is Page => page !== null && page.pageType === "comic"),
    [batchSelectionPageIds, project]
  );
  const expandedPage = useMemo(
    () => (expandedImage ? findPageById(project, expandedImage.pageId) : null),
    [expandedImage, project]
  );
  const expandedAnnotations = useMemo(
    () =>
      expandedImage && expandedPage
        ? getAnnotationsForVariant(expandedPage, expandedImage.variant)
        : [],
    [expandedImage, expandedPage]
  );
  const selectedExpandedAnnotation = useMemo(
    () =>
      selectedAnnotationId
        ? expandedAnnotations.find((annotation) => annotation.id === selectedAnnotationId) ?? null
        : null,
    [expandedAnnotations, selectedAnnotationId]
  );
  const annotationSearchResults = useMemo(() => {
    const normalizedQuery = normalizeAnnotationSearchQuery(annotationSearchQuery);
    if (!normalizedQuery) {
      return [] as AnnotationSearchResult[];
    }

    return allPages(project).flatMap((page) => {
      const variantMatches = (["english", "hatam"] as ImageVariant[]).flatMap((variant) =>
        getAnnotationsForVariant(page, variant)
          .filter((annotation) => getAnnotationSearchText(annotation).includes(normalizedQuery))
          .map((annotation) => ({ ...annotation, variant }))
      );

      if (variantMatches.length === 0) {
        return [];
      }

      const preferredVariant: ImageVariant =
        getPageImageSrc(page, "english") ? "english" : "hatam";

      return [
        {
          pageId: page.pageId,
          pageNumber: page.pageNumber,
          pageTitle: page.title,
          imageSrc: getPageImageSrc(page, preferredVariant),
          imageVariant: preferredVariant,
          matches: variantMatches
        }
      ];
    });
  }, [annotationSearchQuery, project]);
  const batchBlockingIssues = useMemo(
    () =>
      selectedBatchPages.flatMap((page) =>
        blockingIssuesForPage(page).map((issue) => `Page ${page.pageNumber}: ${issue}`)
      ),
    [selectedBatchPages]
  );
  const imageGenerationPercent = imageGenerationProgress
    ? Math.round((imageGenerationProgress.completed / imageGenerationProgress.total) * 100)
    : 0;

  const patchSelectedPage = (updater: (page: Page) => Page) =>
    setProject((current) => updateSelectedPage(current, selection, updater));

  const patchPageById = (pageId: string, updater: (page: Page) => Page) =>
    setProject((current) => updatePageById(current, pageId, updater));

  const openExpandedImage = (
    page: Page,
    variant: ImageVariant,
    title: string,
    src: string
  ) => {
    setSelectedAnnotationId(null);
    setExpandedImage({
      pageId: page.pageId,
      variant,
      title,
      src
    });
  };

  const closeExpandedImage = () => {
    setExpandedImage(null);
    setExpandedImageNaturalSize(null);
    setLightboxViewMode("fit-width");
    setLightboxZoomScale(1);
    setSelectedAnnotationId(null);
  };

  const updatePanel = (panelId: string, updater: (panel: Panel) => Panel) => {
    patchSelectedPage((page) => ({
      ...page,
      updatedAt: nowIso(),
      panels: page.panels.map((panel) =>
        panel.panelId === panelId ? syncPanelLegacyFields(updater(panel)) : panel
      )
    }));
  };

  const updateSpeechBubble = (
    panelId: string,
    bubbleId: string,
    updater: (bubble: SpeechBubble) => SpeechBubble
  ) => {
    updatePanel(panelId, (panel) => ({
      ...panel,
      speechBubbles: panel.speechBubbles.map((bubble) =>
        bubble.id === bubbleId ? updater(bubble) : bubble
      )
    }));
  };

  const updateNarrationBox = (
    panelId: string,
    narrationId: string,
    updater: (item: NarrationBox) => NarrationBox
  ) => {
    updatePanel(panelId, (panel) => ({
      ...panel,
      narrationBoxes: panel.narrationBoxes.map((item) =>
        item.id === narrationId ? updater(item) : item
      )
    }));
  };

  const logAndSetProject = (
    key:
      | "generationLog"
      | "approvalLog"
      | "scriptureIntegrityLog"
      | "scriptUpdateLog"
      | "fileImportLog"
      | "errors",
    userAction: string,
    notes?: string,
    updater?: (current: ProjectState) => ProjectState
  ) => {
    setProject((current) => {
      const next = updater ? updater(current) : current;
      return appendLog(next, key, {
        id: makeId("log"),
        timestamp: nowIso(),
        userAction,
        pageId: selectedPage.pageId,
        blockId: selectedPage.blockId,
        notes
      });
    });
  };

  const appendPageLog = (
    page: Page,
    key:
      | "generationLog"
      | "approvalLog"
      | "scriptureIntegrityLog"
      | "scriptUpdateLog"
      | "fileImportLog"
      | "errors",
    userAction: string,
    notes?: string
  ) => {
    setProject((current) =>
      appendLog(current, key, {
        id: makeId("log"),
        timestamp: nowIso(),
        userAction,
        pageId: page.pageId,
        blockId: page.blockId,
        notes
      })
    );
  };

  const generateImagesForPage = async (
    page: Page,
    onProgress?: (step: "english_complete" | "hatam_complete") => void
  ): Promise<GeneratedPageImages> => {
    const promptContext = buildPageImagePromptContext(page);
    const englishRequest = generatePageImage(
      page,
      "english",
      project.globalImageDirection,
      promptContext
    ).then((result) => {
      onProgress?.("english_complete");
      return result;
    });

    const hatamRequest = generatePageImage(
      page,
      "hatam",
      project.globalImageDirection,
      promptContext
    ).then((result) => {
      onProgress?.("hatam_complete");
      return result;
    });

    const [englishResult, hatamResult] = await Promise.all([englishRequest, hatamRequest]);
    const englishBlob = englishResult.blob;
    const hatamBlob = hatamResult.blob;
    const [englishImageDataUrl, hatamImageDataUrl] = await Promise.all([
      blobToDataUrl(englishBlob),
      blobToDataUrl(hatamBlob)
    ]);

    return {
      englishAnnotations: englishResult.annotations,
      englishBlob,
      hatamAnnotations: hatamResult.annotations,
      hatamBlob,
      englishImageDataUrl,
      hatamImageDataUrl
    };
  };

  const handleImportMock = () => {
    setProject((current) => importMockHatamText(current));
  };

  const handleImportEnglishFromLocalFolder = async () => {
    setError(null);
    setBusyMessage(`Importing English DOCX files from ${localEnglishDir}...`);
    try {
      const result = await importEnglishDocsFromLocalFolder(localEnglishDir);
      setProject((current) => importEnglishSourceDocs(result.docs, current));
      logAndSetProject(
        "fileImportLog",
        "import_english_docx_from_local_folder",
        `Imported ${result.docs.length} English DOCX file(s) from ${result.directory}.`
      );
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unknown English local folder import error";
      setError(message);
      logAndSetProject("errors", "english_local_folder_import_error", message);
    } finally {
      setBusyMessage("");
    }
  };

  const handleImportFromLocalFolder = async () => {
    setError(null);
    setBusyMessage(`Importing Hatam DOCX files from ${localHatamDir}...`);
    try {
      const result = await importHatamDocsFromLocalFolder(localHatamDir);
      setProject((current) => importHatamSourceDocs(result.docs, current));
      logAndSetProject(
        "fileImportLog",
        "import_hatam_docx_from_local_folder",
        `Imported ${result.docs.length} DOCX file(s) from ${result.directory}.`
      );
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unknown local folder import error";
      setError(message);
      logAndSetProject("errors", "hatam_local_folder_import_error", message);
    } finally {
      setBusyMessage("");
    }
  };

  const handleImportDocxFiles = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) {
      return;
    }

    setError(null);
    setBusyMessage(`Importing ${files.length} Hatam DOCX file(s)...`);
    try {
      const next = await importHatamDocxFiles(files, project);
      setProject(next);
      logAndSetProject(
        "fileImportLog",
        "import_hatam_docx_files",
        `Imported ${files.length} DOCX file(s): ${files.map((file) => file.name).join(", ")}.`
      );
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unknown DOCX import error";
      setError(message);
      logAndSetProject("errors", "hatam_docx_import_error", message);
    } finally {
      setBusyMessage("");
      event.target.value = "";
    }
  };

  const handleImportEnglishDocxFiles = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) {
      return;
    }

    setError(null);
    setBusyMessage(`Importing ${files.length} English DOCX file(s)...`);
    try {
      const next = await importEnglishDocxFiles(files, project);
      setProject(next);
      logAndSetProject(
        "fileImportLog",
        "import_english_docx_files",
        `Imported ${files.length} English DOCX file(s): ${files.map((file) => file.name).join(", ")}.`
      );
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unknown English DOCX import error";
      setError(message);
      logAndSetProject("errors", "english_docx_import_error", message);
    } finally {
      setBusyMessage("");
      event.target.value = "";
    }
  };

  const handleGenerateReviewerHtml = () => {
    const blob = new Blob([buildReviewerHtml(project)], { type: "text/html;charset=utf-8" });
    downloadBlob(blob, "hatam_acts_reviewer.html");
  };

  const handleGenerateScriptBook = async () => {
    const summary = [
      `Project: ${project.projectTitle}`,
      `Blocks: ${project.blocks.length}`,
      `Pages: ${allPages(project).length}`,
      `Approved pages: ${allPages(project).filter((page) => page.approvalStatus === "approved").length}`,
      `Locked panels: ${allPages(project).flatMap((page) => page.panels).filter((panel) => panel.verification.scriptureIntegrityLocked).length}`
    ].join("\n");

    const confirmed = window.confirm(
      `Update Word Script Book with the current project state?\n\n${summary}\n\nA timestamped backup download will be created first.`
    );
    if (!confirmed) {
      return;
    }

    setBusyMessage("Building DOCX script book...");
    try {
      const blob = await buildScriptBookBlob(project);
      downloadBlob(
        blob,
        `Hatam_Acts_Comic_Script_backup_${fileTimestamp()}.docx`
      );
      downloadBlob(blob, "Hatam_Acts_Comic_Script.docx");
      logAndSetProject(
        "scriptUpdateLog",
        "update_word_script_book",
        "Downloaded a timestamped backup and fresh script book export from current project state."
      );
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unknown DOCX export error";
      setError(message);
      logAndSetProject("errors", "script_book_error", message);
    } finally {
      setBusyMessage("");
    }
  };

  const handleRebuildProjectStructure = async () => {
    const confirmed = window.confirm(
      `Rebuild the project from ${MASTER_SCRIPT_FILE}?\n\nThis keeps imported source document records, logs, and Hatam image direction, but resets page and panel layout to match the master storyboard.`
    );
    if (!confirmed) {
      return;
    }

    setBusyMessage(`Loading ${MASTER_SCRIPT_FILE}...`);
    try {
      const sourceDoc = await loadMasterStoryboardDoc();
      const rebuiltProject = hydrateProjectState(
        buildProjectFromMasterStoryboard(sourceDoc, {
          projectTitle: project.projectTitle,
          globalImageDirection: project.globalImageDirection,
          englishSourceDocs: project.englishSourceDocs,
          hatamSourceDocs: project.hatamSourceDocs,
          generationLog: project.generationLog,
          approvalLog: project.approvalLog,
          scriptureIntegrityLog: project.scriptureIntegrityLog,
          scriptUpdateLog: project.scriptUpdateLog,
          fileImportLog: project.fileImportLog,
          errors: project.errors
        })
      );

      setProject(rebuiltProject);
      setSelection({
        kind: "comic",
        blockId: rebuiltProject.blocks[0].blockId,
        pageId: rebuiltProject.blocks[0].pages[0].pageId
      });
      setError(null);
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Unknown master script rebuild error";
      setError(message);
      logAndSetProject("errors", "master_script_rebuild_error", message);
    } finally {
      setBusyMessage("");
    }
  };

  const handleGeneratePageImages = async () => {
    setError(null);
    const issues = blockingIssuesForPage(selectedPage);
    if (issues.length > 0) {
      setError(`Generation blocked:\n${issues.join("\n")}`);
      return;
    }

    setIsGeneratingImages(true);
    setImageGenerationProgress({
      completed: 0,
      total: 2,
      currentStep: "Starting English verification image..."
    });
    setBusyMessage(`Generating AI page images for page ${selectedPage.pageNumber}...`);
    try {
      const {
        englishAnnotations,
        englishBlob,
        hatamAnnotations,
        hatamBlob,
        englishImageDataUrl,
        hatamImageDataUrl
      } =
        await generateImagesForPage(selectedPage, (step) => {
          if (step === "english_complete") {
            setImageGenerationProgress({
              completed: 1,
              total: 2,
              currentStep:
                "English verification image complete. Generating Hatam final-language image..."
            });
            return;
          }

          setImageGenerationProgress({
            completed: 2,
            total: 2,
            currentStep: "Hatam final-language image complete."
          });
        });

      patchSelectedPage((page) => ({
        ...page,
        images: {
          englishImagePath: englishImageDataUrl,
          hatamImagePath: hatamImageDataUrl,
          englishImageDataUrl,
          hatamImageDataUrl
        },
        imageAnnotations: {
          english: englishAnnotations,
          hatam: hatamAnnotations
        },
        approvalStatus: "generated",
        updatedAt: nowIso(),
        revisionHistory: [
          {
            id: makeId("rev"),
            timestamp: nowIso(),
            action: "generate_mock_images",
            promptPatch: page.promptPatch
          },
          ...page.revisionHistory
        ]
      }));

      logAndSetProject(
        "generationLog",
        "generate_page_images",
        `Generated English and Hatam placeholder PNGs for page ${selectedPage.pageNumber}.`
      );

      downloadBlob(
        englishBlob,
        `page_${String(selectedPage.pageNumber).padStart(3, "0")}_${selectedPage.pageType}_english.png`
      );
      downloadBlob(
        hatamBlob,
        `page_${String(selectedPage.pageNumber).padStart(3, "0")}_${selectedPage.pageType}_hatam.png`
      );
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unknown image generation error";
      setError(message);
      logAndSetProject("errors", "image_generation_error", message);
    } finally {
      setIsGeneratingImages(false);
      setImageGenerationProgress(null);
      setBusyMessage("");
    }
  };

  const toggleBatchPageSelection = (pageId: string) => {
    setBatchSelectionPageIds((current) =>
      current.includes(pageId)
        ? current.filter((item) => item !== pageId)
        : [...current, pageId]
    );
  };

  const handleSelectCurrentPageForBatch = () => {
    if (selectedPage.pageType !== "comic") {
      return;
    }

    setBatchSelectionPageIds((current) =>
      current.includes(selectedPage.pageId) ? current : [...current, selectedPage.pageId]
    );
  };

  const handleSelectCurrentBlockForBatch = () => {
    if (!selectedBlock) {
      return;
    }

    setBatchSelectionPageIds((current) => {
      const next = new Set(current);
      selectedBlock.pages.forEach((page) => next.add(page.pageId));
      return Array.from(next);
    });
  };

  const handleClearBatchSelection = () => {
    setBatchSelectionPageIds([]);
  };

  const handleGenerateSelectedPages = async () => {
    setError(null);
    if (selectedBatchPages.length === 0) {
      setError("Select at least one comic page for batch generation.");
      return;
    }
    if (batchBlockingIssues.length > 0) {
      setError(`Batch generation blocked:\n${batchBlockingIssues.join("\n")}`);
      return;
    }

    const totalSteps = selectedBatchPages.length * 2;
    let completedSteps = 0;
    const concurrency = Math.max(1, Math.min(batchConcurrency, selectedBatchPages.length));
    setIsGeneratingImages(true);
    setActiveGenerationPageIds([]);
    setImageGenerationProgress({
      completed: 0,
      total: totalSteps,
      currentStep: `Queued ${selectedBatchPages.length} page(s). Running up to ${concurrency} page(s) at once.`
    });
    setBusyMessage(
      `Generating AI page images for ${selectedBatchPages.length} page(s) with concurrency ${concurrency}...`
    );

    try {
      const processPage = async (page: Page) => {
        setActiveGenerationPageIds((current) => [...current, page.pageId]);
        const generatedImages = await generateImagesForPage(page, (step) => {
          completedSteps += 1;
          const phaseLabel =
            step === "english_complete"
              ? `Page ${page.pageNumber} English verification image complete.`
              : `Page ${page.pageNumber} Hatam final-language image complete.`;
          setImageGenerationProgress({
            completed: completedSteps,
            total: totalSteps,
            currentStep: phaseLabel
          });
        });

        patchPageById(page.pageId, (currentPage) => ({
          ...currentPage,
          images: {
            englishImagePath: generatedImages.englishImageDataUrl,
            hatamImagePath: generatedImages.hatamImageDataUrl,
            englishImageDataUrl: generatedImages.englishImageDataUrl,
            hatamImageDataUrl: generatedImages.hatamImageDataUrl
          },
          imageAnnotations: {
            english: generatedImages.englishAnnotations,
            hatam: generatedImages.hatamAnnotations
          },
          approvalStatus: "generated",
          updatedAt: nowIso(),
          revisionHistory: [
            {
              id: makeId("rev"),
              timestamp: nowIso(),
              action: "generate_mock_images",
              promptPatch: currentPage.promptPatch
            },
            ...currentPage.revisionHistory
          ]
        }));

        appendPageLog(
          page,
          "generationLog",
          "generate_page_images",
          `Generated English and Hatam placeholder PNGs for page ${page.pageNumber}.`
        );
        setActiveGenerationPageIds((current) => current.filter((pageId) => pageId !== page.pageId));

        downloadBlob(
          generatedImages.englishBlob,
          `page_${String(page.pageNumber).padStart(3, "0")}_${page.pageType}_english.png`
        );
        downloadBlob(
          generatedImages.hatamBlob,
          `page_${String(page.pageNumber).padStart(3, "0")}_${page.pageType}_hatam.png`
        );
      };

      let nextPageIndex = 0;
      const workers = Array.from({ length: concurrency }, async () => {
        while (nextPageIndex < selectedBatchPages.length) {
          const page = selectedBatchPages[nextPageIndex];
          nextPageIndex += 1;
          await processPage(page);
        }
      });

      await Promise.all(workers);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unknown image generation error";
      setError(message);
      appendPageLog(
        selectedBatchPages[0],
        "errors",
        "image_generation_error",
        message
      );
    } finally {
      setIsGeneratingImages(false);
      setActiveGenerationPageIds([]);
      setImageGenerationProgress(null);
      setBusyMessage("");
    }
  };

  const saveApprovedImagePair = async (page: Page) => {
    if (!page.images.englishImagePath || !page.images.hatamImagePath) {
      throw new Error("Generate both English and Hatam page images before approval.");
    }

    const [englishBlob, hatamBlob] = await Promise.all([
      fetch(page.images.englishImagePath).then((response) => response.blob()),
      fetch(page.images.hatamImagePath).then((response) => response.blob())
    ]);
    const [englishImageBase64, hatamImageBase64] = await Promise.all([
      blobToBase64(englishBlob),
      blobToBase64(hatamBlob)
    ]);
    const approvedAt = nowIso();

    const response = await fetch("/api/save-approved-images", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        pageNumber: page.pageNumber,
        pageTitle: page.title,
        approvedAt,
        englishImageBase64,
        hatamImageBase64
      })
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      throw new Error(payload?.error ?? "Failed to save approved images.");
    }

    const payload = (await response.json()) as SavedApprovedImagesPayload;
    return {
      approvedAt,
      payload
    };
  };

  const handleSaveCandidatePage = async () => {
    setError(null);
    setBusyMessage(`Saving candidate image pair for page ${selectedPage.pageNumber}...`);

    try {
      const { approvedAt, payload } = await saveApprovedImagePair(selectedPage);
      patchSelectedPage((page) => ({
        ...page,
        approvedImages: {
          englishImagePath: page.images.englishImagePath,
          hatamImagePath: page.images.hatamImagePath
        },
        approvedImageFiles: {
          englishImagePath: payload.englishFilePath,
          hatamImagePath: payload.hatamFilePath
        },
        approvalStatus: "generated",
        updatedAt: approvedAt,
        revisionHistory: [
          {
            id: makeId("rev"),
            timestamp: approvedAt,
            action: "candidate_images_saved",
            notes: `Saved candidate images to ${payload.directory}`
          },
          ...page.revisionHistory
        ]
      }));

      logAndSetProject(
        "approvalLog",
        "candidate_images_saved",
        `Saved candidate English/Hatam PNGs for page ${selectedPage.pageNumber} to ${payload.directory}. Final approval happens only after workflow verification passes.`
      );
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unknown candidate image save error";
      setError(message);
      logAndSetProject("errors", "candidate_image_save_error", message);
    } finally {
      setBusyMessage("");
    }
  };

  const setApprovalStatus = (status: ApprovalStatus) => {
    patchSelectedPage((page) => ({
      ...page,
      approvalStatus: status,
      updatedAt: nowIso(),
      revisionHistory: [
        {
          id: makeId("rev"),
          timestamp: nowIso(),
          action: `status_${status}`
        },
        ...page.revisionHistory
      ]
    }));

    logAndSetProject(
      "approvalLog",
      `page_${status}`,
      `Set page ${selectedPage.pageNumber} status to ${status}.`
    );
  };

  const approvedEnglishGalleryImagePath =
    getImageSrc(selectedPage.approvedImages ?? {}, "english") ??
    getImageSrc(selectedPage.images, "english");
  const approvedHatamGalleryImagePath =
    getImageSrc(selectedPage.approvedImages ?? {}, "hatam") ??
    getImageSrc(selectedPage.images, "hatam");

  const englishPreviewSrc = getImageSrc(selectedPage.images, "english");
  const hatamPreviewSrc = getImageSrc(selectedPage.images, "hatam");
  const lightboxCanvasStyle =
    lightboxViewMode === "actual-size"
      ? {
          width: expandedImageNaturalSize ? `${expandedImageNaturalSize.width}px` : "100%"
        }
      : {
          width: `${Math.round(lightboxZoomScale * 100)}%`
        };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand-card">
          <p className="eyebrow">Hatam Acts Pipeline</p>
          <h1>{project.projectTitle}</h1>
          <p>{project.introduction}</p>
        </div>

        <div className="nav-card">
          <button className="nav-button" onClick={() => setSelection({ kind: "title" })}>
            Front Cover
          </button>
          {project.blocks.map((block) => (
            <div key={block.blockId} className="block-nav">
              <div className="block-heading">
                <span>Block {block.blockNumber}</span>
                <strong>{block.englishTitle}</strong>
              </div>
              {block.pages.map((page) => (
                <div key={page.pageId} className="nav-page-row">
                  <button
                    className={`nav-button ${selection.kind === "comic" && selection.pageId === page.pageId ? "active" : ""}`}
                    onClick={() =>
                      setSelection({
                        kind: "comic",
                        blockId: block.blockId,
                        pageId: page.pageId
                      })
                    }
                  >
                    Page {page.pageNumber}
                    {activeGenerationPageIds.includes(page.pageId) ? " • Generating" : ""}
                  </button>
                  <button
                    className={`tiny-button batch-toggle ${batchSelectionPageIds.includes(page.pageId) ? "selected" : ""}`}
                    onClick={() => toggleBatchPageSelection(page.pageId)}
                    type="button"
                    aria-label={
                      batchSelectionPageIds.includes(page.pageId)
                        ? `Remove page ${page.pageNumber} from batch selection`
                        : `Add page ${page.pageNumber} to batch selection`
                    }
                  >
                    {batchSelectionPageIds.includes(page.pageId) ? "Selected" : "Batch"}
                  </button>
                </div>
              ))}
            </div>
          ))}
          <button className="nav-button" onClick={() => setSelection({ kind: "back_cover" })}>
            Back Cover
          </button>
        </div>

        <div className="nav-card compact">
          <h2>Batch Generation</h2>
          <p className="batch-summary">
            Selected pages: {selectedBatchPages.length}
          </p>
          <label className="batch-config">
            Batch Concurrency
            <select
              value={batchConcurrency}
              onChange={(event) => setBatchConcurrency(Number(event.target.value))}
              disabled={isGeneratingImages}
            >
              <option value={1}>1 page at a time</option>
              <option value={2}>2 pages at a time</option>
              <option value={3}>3 pages at a time</option>
            </select>
          </label>
          <button className="action-button" onClick={handleSelectCurrentPageForBatch}>
            Add Current Page
          </button>
          <button className="action-button" onClick={handleSelectCurrentBlockForBatch}>
            Add Current Block
          </button>
          <button className="action-button" onClick={handleClearBatchSelection}>
            Clear Batch Selection
          </button>
          <button
            className="action-button primary"
            onClick={handleGenerateSelectedPages}
            disabled={isGeneratingImages || selectedBatchPages.length === 0}
          >
            {isGeneratingImages
              ? "Generating Batch..."
              : `Generate ${selectedBatchPages.length || 0} Selected Page${selectedBatchPages.length === 1 ? "" : "s"}`}
          </button>
        </div>

        <div className="nav-card compact">
          <h2>Exports</h2>
          <label>
            Local English Folder
            <input
              value={localEnglishDir}
              onChange={(event) => setLocalEnglishDir(event.target.value)}
              placeholder="C:\\Users\\danbr\\Downloads\\English\\Acts\\"
            />
          </label>
          <button className="action-button primary" onClick={handleImportEnglishFromLocalFolder}>
            Import From Local English Folder
          </button>
          <label className="upload-button">
            Import English DOCX Files
            <input
              type="file"
              accept=".docx"
              multiple
              onChange={handleImportEnglishDocxFiles}
            />
          </label>
          <label>
            Local Hatam Folder
            <input
              value={localHatamDir}
              onChange={(event) => setLocalHatamDir(event.target.value)}
              placeholder="C:\\Users\\danbr\\Downloads\\Hatam\\Acts\\"
            />
          </label>
          <button className="action-button primary" onClick={handleImportFromLocalFolder}>
            Import From Local Hatam Folder
          </button>
          <label className="upload-button">
            Import Hatam DOCX Files
            <input
              type="file"
              accept=".docx"
              multiple
              onChange={handleImportDocxFiles}
            />
          </label>
          <button className="action-button" onClick={handleImportMock}>
            Import Mock Hatam DOCX
          </button>
          <button className="action-button" onClick={handleGenerateReviewerHtml}>
            Generate Reviewer HTML
          </button>
          <button className="action-button warm" onClick={handleGenerateScriptBook}>
            Update Word Script Book
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <section className="hero-panel">
          <div>
            <p className="eyebrow">Milestone 1 Workspace</p>
            <h2>{selectedPage.title}</h2>
            <p>
              Page {selectedPage.pageNumber} - {getPageTypeLabel(selectedPage)} - status{" "}
              <span className="status-pill" style={{ backgroundColor: `${statusPalette[selectedPage.approvalStatus]}22`, color: statusPalette[selectedPage.approvalStatus] }}>
                {selectedPage.approvalStatus.replaceAll("_", " ")}
              </span>
            </p>
          </div>
          <div className="summary-grid">
            <div>
              <span>Total pages</span>
              <strong>{pageCount}</strong>
            </div>
            <div>
              <span>Print padding needed</span>
              <strong>{printPadding}</strong>
            </div>
            <div>
              <span>Last updated</span>
              <strong>{formatLongDate(selectedPage.updatedAt)}</strong>
            </div>
          </div>
        </section>

        <section className="global-direction-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Saved Candidate Gallery</p>
              <h3>Saved Candidate Page Images</h3>
            </div>
          </div>
          <p className="global-direction-summary">
            This card shows the saved English and Hatam candidate pair for the current page. Final approval happens in the external verification workflow.
          </p>
          <div className="approved-gallery-grid">
            <div className="approved-gallery-card">
              <div className="approved-gallery-label">English Page</div>
              {approvedEnglishGalleryImagePath ? (
                <button
                  className="approved-gallery-preview"
                  onClick={() =>
                    openExpandedImage(
                      selectedPage,
                      "english",
                      "Saved English Candidate Page",
                      approvedEnglishGalleryImagePath
                    )
                  }
                >
                  <img src={approvedEnglishGalleryImagePath} alt="Saved English candidate page" />
                </button>
              ) : (
                <div className="approved-gallery-placeholder" aria-label="English page not saved yet">
                  No English candidate saved yet
                </div>
              )}
            </div>
            <div className="approved-gallery-card">
              <div className="approved-gallery-label">Hatam Page</div>
              {approvedHatamGalleryImagePath ? (
                <button
                  className="approved-gallery-preview"
                  onClick={() =>
                    openExpandedImage(
                      selectedPage,
                      "hatam",
                      "Saved Hatam Candidate Page",
                      approvedHatamGalleryImagePath
                    )
                  }
                >
                  <img src={approvedHatamGalleryImagePath} alt="Saved Hatam candidate page" />
                </button>
              ) : (
                <div className="approved-gallery-placeholder" aria-label="Hatam page not saved yet">
                  No Hatam candidate saved yet
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="global-direction-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Global Image Direction</p>
              <h3>Hatam Cultural Focus</h3>
            </div>
          </div>
          <p className="global-direction-summary">
            This instruction is applied to every generated image and is shown here for review.
          </p>
          <textarea
            className="global-direction-textarea"
            value={project.globalImageDirection}
            onChange={(event) =>
              setProject((current) => ({
                ...current,
                globalImageDirection: event.target.value
              }))
            }
          />
        </section>

        {!structureIsCurrent && (
          <section className="alert-card">
            <strong>Master Script Needs Refresh</strong>
            <p>
              This saved project is not yet using <strong>{MASTER_SCRIPT_FILE}</strong> as the
              authoritative page and panel script.
            </p>
            <button className="action-button primary" onClick={handleRebuildProjectStructure}>
              Rebuild From Master Storyboard
            </button>
          </section>
        )}

        <CharacterReferenceTools />

        <section className="content-grid">
          <div className="editor-card">
            <div className="card-header">
              <h3>Panel Script</h3>
              <div className="button-row">
                <button
                  className="action-button"
                  onClick={handleSelectCurrentPageForBatch}
                  disabled={selectedPage.pageType !== "comic"}
                >
                  Add To Batch
                </button>
                <button
                  className="action-button primary"
                  onClick={handleGeneratePageImages}
                  disabled={isGeneratingImages}
                >
                  {isGeneratingImages
                    ? "Generating Images..."
                    : pageBlockingIssues.length > 0
                      ? `Fix ${pageBlockingIssues.length} Blocking Issue${pageBlockingIssues.length === 1 ? "" : "s"}`
                      : "Generate Current Page"}
                </button>
              </div>
            </div>

            {(isGeneratingImages || error) && (
              <div className={`status-card ${error ? "error" : ""}`}>
                <strong>{error ? "Image generation failed" : "Image generation in progress"}</strong>
                <p>{error ?? busyMessage}</p>
                {isGeneratingImages && imageGenerationProgress && (
                  <div className="progress-card">
                    <div className="progress-copy">
                      <span>{imageGenerationProgress.currentStep}</span>
                      <strong>
                        {imageGenerationProgress.completed}/{imageGenerationProgress.total} complete
                      </strong>
                    </div>
                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={imageGenerationProgress.total}
                      aria-valuenow={imageGenerationProgress.completed}
                      aria-label="Image generation progress"
                    >
                      <div
                        className="progress-fill"
                        style={{ width: `${imageGenerationPercent}%` }}
                      />
                    </div>
                    <span className="progress-percent">{imageGenerationPercent}%</span>
                  </div>
                )}
              </div>
            )}

            {pageBlockingIssues.length > 0 && (
              <div className="alert-card">
                <strong>Validation blockers</strong>
                <ul>
                  {pageBlockingIssues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}

            {pageReviewWarnings.length > 0 && (
              <div className="warning-card">
                <strong>Review items still unchecked</strong>
                <ul>
                  {pageReviewWarnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            {selectedPage.panels.map((panel) => (
              <article key={panel.panelId} className="panel-editor">
                <div className="panel-heading">
                  <div>
                    <h4>{panel.panelNumber}</h4>
                    <p className="panel-intent-summary">{panel.sceneDescription}</p>
                  </div>
                  <button
                    className={`tiny-button ${panel.verification.scriptureIntegrityLocked ? "locked" : ""}`}
                    onClick={() => {
                      const nextValue = !panel.verification.scriptureIntegrityLocked;
                      updatePanel(panel.panelId, (current) => ({
                        ...current,
                        verification: {
                          ...current.verification,
                          scriptureIntegrityLocked: nextValue
                        }
                      }));
                      logAndSetProject(
                        "scriptureIntegrityLog",
                        nextValue ? "lock_scripture_text" : "unlock_scripture_text",
                        `${panel.panelNumber} ${nextValue ? "locked" : "unlocked"}.`
                      );
                    }}
                  >
                    {panel.verification.scriptureIntegrityLocked ? "Unlock Scripture Text" : "Lock Scripture Text"}
                  </button>
                </div>

                <div className="intent-card">
                  <label>
                    Director's Visual Intent
                    <textarea
                      value={panel.sceneDescription}
                      onChange={(event) =>
                        updatePanel(panel.panelId, (current) => ({
                          ...current,
                          sceneDescription: event.target.value
                        }))
                      }
                      placeholder="Describe what this panel should show so generated art can be checked against the script intent."
                    />
                  </label>
                  <p className="intent-help">
                    Use this field to describe composition, action, emotion, and what must be visible in the panel.
                  </p>
                </div>

                <div className="form-grid">
                  <label>
                    English Panel Title
                    <input
                      value={panel.englishPanelTitle}
                      onChange={(event) =>
                        updatePanel(panel.panelId, (current) => ({
                          ...current,
                          englishPanelTitle: event.target.value
                        }))
                      }
                      placeholder="Use imported paragraph title when available."
                    />
                  </label>
                  <label>
                    Hatam Panel Title
                    <input
                      value={panel.hatamPanelTitle}
                      onChange={(event) =>
                        updatePanel(panel.panelId, (current) => ({
                          ...current,
                          hatamPanelTitle: event.target.value
                        }))
                      }
                      placeholder="Use imported paragraph title when available."
                    />
                  </label>
                  <label>
                    Primary Speaker
                    <input
                      value={panel.speaker}
                      onChange={(event) =>
                        updatePanel(panel.panelId, (current) => ({
                          ...current,
                          speaker: event.target.value
                        }))
                      }
                    />
                  </label>
                  <label>
                    Characters
                    <input
                      value={panel.characters.join(", ")}
                      onChange={(event) =>
                        updatePanel(panel.panelId, (current) => ({
                          ...current,
                          characters: event.target.value.split(",").map((item) => item.trim()).filter(Boolean)
                        }))
                      }
                    />
                  </label>
                </div>

                <div className="text-items-card">
                  <div className="warning-card safety-warning">
                    <strong>Text Safety Rule</strong>
                    <p>{HATAM_TEXT_SAFETY_RULE}</p>
                  </div>
                  <div className="card-header">
                    <h5>Speech Bubbles</h5>
                    <button
                      className="tiny-button"
                      onClick={() =>
                        updatePanel(panel.panelId, (current) => ({
                          ...current,
                          speechBubbles: [
                            ...current.speechBubbles,
                            makeSpeechBubble(current.speaker || "Speaker")
                          ]
                        }))
                      }
                    >
                      Add Speech Bubble
                    </button>
                  </div>

                  {panel.speechBubbles.length === 0 ? (
                    <p className="empty-text">No speech bubbles in this panel.</p>
                  ) : (
                    panel.speechBubbles.map((bubble, bubbleIndex) => (
                      <div key={bubble.id} className="text-item-editor">
                        <div className="item-toolbar">
                          <strong>Bubble {bubbleIndex + 1}</strong>
                          <button
                            className="tiny-button"
                            onClick={() =>
                              updatePanel(panel.panelId, (current) => ({
                                ...current,
                                speechBubbles: current.speechBubbles.filter(
                                  (item) => item.id !== bubble.id
                                )
                              }))
                            }
                          >
                            Remove
                          </button>
                        </div>
                        <label>
                          Bubble Speaker
                          <input
                            value={bubble.speaker}
                            onChange={(event) =>
                              updateSpeechBubble(panel.panelId, bubble.id, (current) => ({
                                ...current,
                                speaker: event.target.value
                              }))
                            }
                          />
                        </label>
                        <label>
                          Scripture Reference
                          <input
                            value={bubble.scriptureReference ?? ""}
                            onChange={(event) =>
                              updateSpeechBubble(panel.panelId, bubble.id, (current) => ({
                                ...current,
                                scriptureReference: event.target.value
                              }))
                            }
                          />
                        </label>
                        <label>
                          English Bubble Review Text (with verse numbers)
                          <textarea
                            value={bubble.englishText}
                            onChange={(event) =>
                              updateSpeechBubble(panel.panelId, bubble.id, (current) => ({
                                ...current,
                                englishText: event.target.value
                              }))
                            }
                          />
                        </label>
                        <label>
                          Hatam Bubble Review Text (with verse numbers)
                          <textarea
                            value={bubble.hatamText}
                            onChange={(event) =>
                              updateSpeechBubble(panel.panelId, bubble.id, (current) => ({
                                ...current,
                                hatamText: event.target.value
                              }))
                            }
                            disabled={panel.verification.scriptureIntegrityLocked}
                          />
                        </label>
                      </div>
                    ))
                  )}
                </div>

                <div className="text-items-card">
                  <div className="card-header">
                    <h5>Narration Boxes</h5>
                    <button
                      className="tiny-button"
                      onClick={() =>
                        updatePanel(panel.panelId, (current) => ({
                          ...current,
                          narrationBoxes: [...current.narrationBoxes, makeNarrationBox()]
                        }))
                      }
                    >
                      Add Narration Box
                    </button>
                  </div>

                  {panel.narrationBoxes.length === 0 ? (
                    <p className="empty-text">No narration boxes in this panel.</p>
                  ) : (
                    panel.narrationBoxes.map((item, narrationIndex) => (
                      <div key={item.id} className="text-item-editor">
                        <div className="item-toolbar">
                          <strong>Narration {narrationIndex + 1}</strong>
                          <button
                            className="tiny-button"
                            onClick={() =>
                              updatePanel(panel.panelId, (current) => ({
                                ...current,
                                narrationBoxes: current.narrationBoxes.filter(
                                  (box) => box.id !== item.id
                                )
                              }))
                            }
                          >
                            Remove
                          </button>
                        </div>
                        <label>
                          Scripture Reference
                          <input
                            value={item.scriptureReference ?? ""}
                            onChange={(event) =>
                              updateNarrationBox(panel.panelId, item.id, (current) => ({
                                ...current,
                                scriptureReference: event.target.value
                              }))
                            }
                          />
                        </label>
                        <label>
                          English Narration Review Text (with verse numbers)
                          <textarea
                            value={item.englishText}
                            onChange={(event) =>
                              updateNarrationBox(panel.panelId, item.id, (current) => ({
                                ...current,
                                englishText: event.target.value
                              }))
                            }
                          />
                        </label>
                        <label>
                          Hatam Narration Review Text (with verse numbers)
                          <textarea
                            value={item.hatamText}
                            onChange={(event) =>
                              updateNarrationBox(panel.panelId, item.id, (current) => ({
                                ...current,
                                hatamText: event.target.value
                              }))
                            }
                            disabled={panel.verification.scriptureIntegrityLocked}
                          />
                        </label>
                      </div>
                    ))
                  )}
                </div>

                <div className="checks-row">
                  {[
                    ["hatamExtractedVerified", "Hatam text extracted from official local source"],
                    ["speakerVerified", "Speaker attribution verified"],
                    ["textBubbleVerified", "Text bubble assigned to correct person"]
                  ].map(([key, label]) => (
                    <label key={key} className="checkbox-pill">
                      <input
                        type="checkbox"
                        checked={panel.verification[key as keyof Panel["verification"]]}
                        onChange={(event) =>
                          updatePanel(panel.panelId, (current) => ({
                            ...current,
                            verification: {
                              ...current.verification,
                              [key]: event.target.checked
                            }
                          }))
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>

                <div className="mapping-card">
                  <strong>English Source Mapping</strong>
                  <p>
                    {panel.englishSourceAssignment?.strategy.replaceAll("_", " ") || "n/a"} -{" "}
                    {panel.englishSourceAssignment?.confidence || "n/a"} confidence
                  </p>
                  <p>Range: {panel.englishSourceAssignment?.referenceRange || panel.scriptureReferences.narration || "n/a"}</p>
                  <p>Matched verses: {panel.englishSourceAssignment?.matchedVerseCount ?? 0}</p>
                  <p>Source doc: {panel.englishSourceAssignment?.sourceDoc || "n/a"}</p>
                  {panel.englishSourceAssignment?.notes && <p>{panel.englishSourceAssignment.notes}</p>}
                </div>

                <div className="mapping-card">
                  <strong>Hatam Source Mapping</strong>
                  <p>
                    {panel.hatamSourceAssignment?.strategy.replaceAll("_", " ") || "n/a"} -{" "}
                    {panel.hatamSourceAssignment?.confidence || "n/a"} confidence
                  </p>
                  <p>Range: {panel.hatamSourceAssignment?.referenceRange || panel.scriptureReferences.narration || "n/a"}</p>
                  <p>Matched verses: {panel.hatamSourceAssignment?.matchedVerseCount ?? 0}</p>
                  <p>Source doc: {panel.hatamSourceAssignment?.sourceDoc || panel.scriptureReferences.sourceDoc || "n/a"}</p>
                  {panel.hatamSourceAssignment?.notes && <p>{panel.hatamSourceAssignment.notes}</p>}
                </div>
              </article>
            ))}
          </div>

          <div className="review-card">
            <div className="card-header">
              <h3>Image Review</h3>
              <div className="button-row">
                <button className="tiny-button" onClick={handleSaveCandidatePage}>
                  Save Candidate Pair
                </button>
                <button className="tiny-button" onClick={() => setApprovalStatus("needs_changes")}>
                  Request Changes
                </button>
                <button className="tiny-button" onClick={() => setApprovalStatus("rejected")}>
                  Reject
                </button>
                <button className="tiny-button" onClick={() => setApprovalStatus("drafted")}>
                  Unapprove
                </button>
              </div>
            </div>

            <p className="global-direction-summary">
              Saving a candidate pair writes the current English and Hatam page images to disk for the workflow runner.
              The page should only be treated as approved after `verify-page` passes text, speaker, and canon checks.
            </p>

            <label>
              Prompt Modification Box
              <textarea
                value={selectedPage.promptPatch}
                onChange={(event) =>
                  patchSelectedPage((page) => ({
                    ...page,
                    promptPatch: event.target.value,
                    updatedAt: nowIso()
                  }))
                }
                placeholder="Keep the same text but improve panel spacing."
              />
            </label>

            <label>
              Reviewer Notes
              <textarea
                value={selectedPage.reviewerNotes}
                onChange={(event) =>
                  patchSelectedPage((page) => ({
                    ...page,
                    reviewerNotes: event.target.value,
                    updatedAt: nowIso()
                  }))
                }
              />
            </label>

            <div className="image-grid">
              <figure className="image-frame">
                <figcaption>
                  <span>English Verification Page</span>
                  {englishPreviewSrc && (
                    <span className="image-actions">
                      <button
                        className={`tiny-button ${annotationOverlayEnabled ? "locked" : ""}`}
                        onClick={() => setAnnotationOverlayEnabled((current) => !current)}
                        type="button"
                      >
                        {annotationOverlayEnabled ? "Labels On" : "Labels Off"}
                      </button>
                      <button
                        className="tiny-button"
                        onClick={() =>
                          openExpandedImage(
                            selectedPage,
                            "english",
                            "English Verification Page",
                            englishPreviewSrc
                          )
                        }
                      >
                        Enlarge
                      </button>
                      <a
                        className="tiny-button"
                        href={englishPreviewSrc}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open in New Tab
                      </a>
                    </span>
                  )}
                </figcaption>
                {englishPreviewSrc ? (
                  <button
                    className="image-preview-button"
                    onClick={() =>
                      openExpandedImage(
                        selectedPage,
                        "english",
                        "English Verification Page",
                        englishPreviewSrc
                      )
                    }
                  >
                    <img src={englishPreviewSrc} alt="English page preview" />
                  </button>
                ) : (
                  <div className="image-placeholder">No image generated yet</div>
                )}
              </figure>
              <figure className="image-frame">
                <figcaption>
                  <span>Hatam Final-Language Page</span>
                  {hatamPreviewSrc && (
                    <span className="image-actions">
                      <button
                        className={`tiny-button ${annotationOverlayEnabled ? "locked" : ""}`}
                        onClick={() => setAnnotationOverlayEnabled((current) => !current)}
                        type="button"
                      >
                        {annotationOverlayEnabled ? "Labels On" : "Labels Off"}
                      </button>
                      <button
                        className="tiny-button"
                        onClick={() =>
                          openExpandedImage(
                            selectedPage,
                            "hatam",
                            "Hatam Final-Language Page",
                            hatamPreviewSrc
                          )
                        }
                      >
                        Enlarge
                      </button>
                      <a
                        className="tiny-button"
                        href={hatamPreviewSrc}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open in New Tab
                      </a>
                    </span>
                  )}
                </figcaption>
                {hatamPreviewSrc ? (
                  <button
                    className="image-preview-button"
                    onClick={() =>
                      openExpandedImage(
                        selectedPage,
                        "hatam",
                        "Hatam Final-Language Page",
                        hatamPreviewSrc
                      )
                    }
                  >
                    <img src={hatamPreviewSrc} alt="Hatam page preview" />
                  </button>
                ) : (
                  <div className="image-placeholder">No image generated yet</div>
                )}
              </figure>
            </div>

            <div className="annotation-search-card">
              <div className="card-header">
                <div>
                  <h4>Character Label Search</h4>
                  <p className="annotation-search-help">
                    Search stored labels across the project. Example: <strong>Which panels is Peter in?</strong>
                  </p>
                </div>
              </div>
              <label>
                Search Labels
                <input
                  value={annotationSearchQuery}
                  onChange={(event) => setAnnotationSearchQuery(event.target.value)}
                  placeholder="Which panels is Peter in?"
                />
              </label>
              {annotationSearchQuery.trim() ? (
                annotationSearchResults.length > 0 ? (
                  <div className="annotation-search-grid">
                    {annotationSearchResults.map((result) => (
                      <article key={`${result.pageId}-${result.imageVariant}`} className="annotation-result-card">
                        <div className="annotation-result-copy">
                          <strong>
                            Page {result.pageNumber}: {result.pageTitle}
                          </strong>
                          <span>
                            {Array.from(
                              new Set(
                                result.matches.map(
                                  (annotation) =>
                                    `${getAnnotationLabel(annotation)}${annotation.panelNumber ? ` (${annotation.panelNumber})` : ""}`
                                )
                              )
                            ).join(" • ")}
                          </span>
                        </div>
                        {result.imageSrc ? (
                          <button
                            className="annotation-result-preview"
                            type="button"
                            onClick={() => {
                              const firstMatch = result.matches[0];
                              openExpandedImage(
                                findPageById(project, result.pageId) ?? selectedPage,
                                result.imageVariant,
                                `Search Result: Page ${result.pageNumber}`,
                                result.imageSrc!
                              );
                              setSelectedAnnotationId(firstMatch?.id ?? null);
                              setAnnotationOverlayEnabled(true);
                            }}
                          >
                            <img
                              src={result.imageSrc}
                              alt={`Page ${result.pageNumber} search result`}
                            />
                          </button>
                        ) : (
                          <div className="image-placeholder compact">No page image yet</div>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="annotation-search-help">No character labels match that search yet.</p>
                )
              ) : (
                <p className="annotation-search-help">
                  Regenerated pages will surface auto-generated labels here once overlay data is available.
                </p>
              )}
            </div>

            <div className="log-card">
              <h4>Recent Revision History</h4>
              {selectedPage.revisionHistory.length === 0 ? (
                <p>No revisions yet.</p>
              ) : (
                selectedPage.revisionHistory.slice(0, 5).map((entry) => (
                  <div key={entry.id} className="log-row">
                    <strong>{entry.action.replaceAll("_", " ")}</strong>
                    <span>{formatLongDate(entry.timestamp)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {expandedImage && (
          <div className="lightbox-backdrop" onClick={closeExpandedImage}>
            <div className="lightbox-panel" onClick={(event) => event.stopPropagation()}>
              <div className="lightbox-header">
                <div>
                  <strong>{expandedImage.title}</strong>
                  <p className="lightbox-subtitle">
                    Labels in this overlay are generated during image regeneration and are view-only here.
                  </p>
                </div>
                <div className="lightbox-actions">
                  <button
                    className={`tiny-button ${lightboxViewMode === "fit-width" ? "locked" : ""}`}
                    onClick={() => setLightboxViewMode("fit-width")}
                    type="button"
                  >
                    Fit Width
                  </button>
                  <button
                    className={`tiny-button ${lightboxViewMode === "actual-size" ? "locked" : ""}`}
                    onClick={() => setLightboxViewMode("actual-size")}
                    type="button"
                  >
                    1:1
                  </button>
                  <button
                    className={`tiny-button ${annotationOverlayEnabled ? "locked" : ""}`}
                    onClick={() => setAnnotationOverlayEnabled((current) => !current)}
                    type="button"
                  >
                    {annotationOverlayEnabled ? "Hide Labels" : "Show Labels"}
                  </button>
                  <a
                    className="tiny-button"
                    href={expandedImage.src}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open in New Tab
                  </a>
                  <button className="tiny-button" onClick={closeExpandedImage}>
                    Close
                  </button>
                </div>
              </div>

              <div className="lightbox-body">
                <div
                  className={`lightbox-image-stage ${lightboxViewMode === "actual-size" ? "actual-size" : "fit-width"}`}
                >
                  <div className="lightbox-image-canvas" style={lightboxCanvasStyle}>
                    <img
                      className="lightbox-image"
                      src={expandedImage.src}
                      alt={expandedImage.title}
                      onLoad={(event) => {
                        const { naturalWidth, naturalHeight } = event.currentTarget;
                        if (!naturalWidth || !naturalHeight) {
                          return;
                        }

                        setExpandedImageNaturalSize({
                          width: naturalWidth,
                          height: naturalHeight
                        });

                        const isDesktopViewport = window.innerWidth >= 1100;
                        const aspectRatio = naturalHeight / naturalWidth;
                        setLightboxZoomScale(isDesktopViewport && aspectRatio > 1.35 ? 1.18 : 1);
                      }}
                    />
                    {annotationOverlayEnabled && (
                      <div className="annotation-overlay">
                        {expandedAnnotations.map((annotation) => (
                          <button
                            key={annotation.id}
                            className={`annotation-marker ${selectedAnnotationId === annotation.id ? "selected" : ""}`}
                            style={{
                              left: `${annotation.x * 100}%`,
                              top: `${annotation.y * 100}%`
                            }}
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedAnnotationId(annotation.id);
                            }}
                            type="button"
                          >
                            <span className="annotation-chip">{getAnnotationLabel(annotation)}</span>
                            {getAnnotationDetails(annotation) && (
                              <span className="annotation-chip secondary">
                                {getAnnotationDetails(annotation)}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <aside className="annotation-sidebar">
                  <div className="annotation-sidebar-section">
                    <h4>Generated Labels On This Image</h4>
                    {expandedAnnotations.length > 0 ? (
                      <div className="annotation-list">
                        {expandedAnnotations.map((annotation) => (
                          <button
                            key={`${annotation.id}-list`}
                            className={`annotation-list-item ${selectedAnnotationId === annotation.id ? "selected" : ""}`}
                            onClick={() => setSelectedAnnotationId(annotation.id)}
                            type="button"
                          >
                            <strong>{getAnnotationLabel(annotation)}</strong>
                            <span>
                              {annotation.panelNumber || "Panel not set"}
                              {annotation.role?.trim() ? ` • ${annotation.role.trim()}` : ""}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="annotation-search-help">
                        No generated labels are attached to this image yet. Older approved images will stay unlabeled until they are regenerated.
                      </p>
                    )}
                  </div>

                  <div className="annotation-sidebar-section">
                    <h4>Selected Label</h4>
                    {selectedExpandedAnnotation ? (
                      <div className="annotation-editor">
                        <p><strong>Name:</strong> {selectedExpandedAnnotation.name || "Unlabeled"}</p>
                        <p><strong>Role:</strong> {selectedExpandedAnnotation.role?.trim() || "Not provided"}</p>
                        <p><strong>Panel:</strong> {selectedExpandedAnnotation.panelNumber || "Not assigned"}</p>
                        <p><strong>Position:</strong> {`${Math.round(selectedExpandedAnnotation.x * 100)}%, ${Math.round(selectedExpandedAnnotation.y * 100)}%`}</p>
                      </div>
                    ) : (
                      <p className="annotation-search-help">
                        Select a generated label to inspect its name, role, panel, and placement.
                      </p>
                    )}
                  </div>
                </aside>
              </div>
            </div>
          </div>
        )}

        <section className="bottom-grid">
          <div className="log-card">
            <h3>Activity</h3>
            {[...project.generationLog, ...project.approvalLog, ...project.scriptureIntegrityLog]
              .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
              .slice(0, 8)
              .map((entry) => (
                <div key={entry.id} className="log-row">
                  <strong>{entry.userAction.replaceAll("_", " ")}</strong>
                  <span>{formatLongDate(entry.timestamp)}</span>
                </div>
              ))}
          </div>

          <div className="log-card">
            <h3>Project Health</h3>
            <p>{busyMessage || "Ready for script review, AI image generation, and exports."}</p>
            {isGeneratingImages && imageGenerationProgress && (
              <div className="project-health-progress">
                <div
                  className="progress-track compact"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={imageGenerationProgress.total}
                  aria-valuenow={imageGenerationProgress.completed}
                  aria-label="Project health image generation progress"
                >
                  <div
                    className="progress-fill"
                    style={{ width: `${imageGenerationPercent}%` }}
                  />
                </div>
                <p className="progress-health-copy">
                  {imageGenerationProgress.currentStep} ({imageGenerationPercent}%)
                </p>
              </div>
            )}
            {error && <pre className="error-block">{error}</pre>}
            <p>Imported English source docs: {project.englishSourceDocs.length}</p>
            <p>Imported source docs: {project.hatamSourceDocs.length}</p>
            <p>Local English folder target: {localEnglishDir}</p>
            <p>Local folder target: {localHatamDir}</p>
            <p>
              Approved pages:{" "}
              {allPages(project).filter((page) => page.approvalStatus === "approved").length}
            </p>
            <p>
              Locked panels:{" "}
              {allPages(project).flatMap((page) => page.panels).filter((panel) => panel.verification.scriptureIntegrityLocked).length}
            </p>
          </div>
        </section>

        {selection.kind === "comic" && selectedBlock && (
          <section className="source-docs-card">
            <h3>Temporary Debug Panel</h3>
            <p className="debug-summary">
              Block {selectedBlock.blockNumber} • {selectedBlock.englishTitle} • expected block range{" "}
              <strong>{selectedBlock.scriptureRange}</strong>
            </p>
            {selectedPage.panels.map((panel) => (
              <article key={`${panel.panelId}-debug`} className="debug-panel-card">
                <h4>{panel.panelNumber}</h4>
                <p>Fallback risk: {panel.englishSourceAssignment?.strategy === "paragraph_fallback" || panel.hatamSourceAssignment?.strategy === "paragraph_fallback" ? "yes" : "no"}</p>

                <div className="debug-grid">
                  <div className="debug-column">
                    <strong>English Bubbles</strong>
                    {panel.speechBubbles.length === 0 ? (
                      <p>None</p>
                    ) : (
                    panel.speechBubbles.map((bubble, index) => (
                        <div key={`${bubble.id}-debug-en`} className={`debug-item ${getVerseCoverage(bubble.scriptureReference, bubble.englishText).valid ? "" : "debug-item-warning"}`}>
                          {(() => {
                            const coverage = getVerseCoverage(
                              bubble.scriptureReference,
                              bubble.englishText
                            );
                            return (
                              <>
                          <p>Bubble {index + 1}</p>
                          <p>Ref: {bubble.scriptureReference || "n/a"}</p>
                          <p>Mapping: {bubble.englishSourceAssignment?.strategy || "n/a"}</p>
                          <p>Matched verses: {bubble.englishSourceAssignment?.matchedVerseCount ?? 0}</p>
                          <p>Expected verses: {coverage.expectedVerses.join(", ") || "none"}</p>
                          <p>Visible verses: {coverage.visibleVerses.join(", ") || "none"}</p>
                          <p>Missing verses: {coverage.missingVerses.join(", ") || "none"}</p>
                          <p>Unexpected verses: {coverage.unexpectedVerses.join(", ") || "none"}</p>
                          <p>Image text preview: {stripVerseNumbers(bubble.englishText) || "none"}</p>
                              </>
                            );
                          })()}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="debug-column">
                    <strong>Hatam Bubbles</strong>
                    {panel.speechBubbles.length === 0 ? (
                      <p>None</p>
                    ) : (
                    panel.speechBubbles.map((bubble, index) => (
                        <div key={`${bubble.id}-debug-ht`} className={`debug-item ${getVerseCoverage(bubble.scriptureReference, bubble.hatamText).valid ? "" : "debug-item-warning"}`}>
                          {(() => {
                            const coverage = getVerseCoverage(
                              bubble.scriptureReference,
                              bubble.hatamText
                            );
                            return (
                              <>
                          <p>Bubble {index + 1}</p>
                          <p>Ref: {bubble.scriptureReference || "n/a"}</p>
                          <p>Mapping: {bubble.hatamSourceAssignment?.strategy || "n/a"}</p>
                          <p>Matched verses: {bubble.hatamSourceAssignment?.matchedVerseCount ?? 0}</p>
                          <p>Expected verses: {coverage.expectedVerses.join(", ") || "none"}</p>
                          <p>Visible verses: {coverage.visibleVerses.join(", ") || "none"}</p>
                          <p>Missing verses: {coverage.missingVerses.join(", ") || "none"}</p>
                          <p>Unexpected verses: {coverage.unexpectedVerses.join(", ") || "none"}</p>
                          <p>Image text preview: {stripVerseNumbers(bubble.hatamText) || "none"}</p>
                              </>
                            );
                          })()}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="debug-column">
                    <strong>English Narration</strong>
                    {panel.narrationBoxes.length === 0 ? (
                      <p>None</p>
                    ) : (
                    panel.narrationBoxes.map((item, index) => (
                        <div key={`${item.id}-debug-en-n`} className={`debug-item ${getVerseCoverage(item.scriptureReference, item.englishText).valid ? "" : "debug-item-warning"}`}>
                          {(() => {
                            const coverage = getVerseCoverage(
                              item.scriptureReference,
                              item.englishText
                            );
                            return (
                              <>
                          <p>Narration {index + 1}</p>
                          <p>Ref: {item.scriptureReference || "n/a"}</p>
                          <p>Mapping: {item.englishSourceAssignment?.strategy || "n/a"}</p>
                          <p>Matched verses: {item.englishSourceAssignment?.matchedVerseCount ?? 0}</p>
                          <p>Expected verses: {coverage.expectedVerses.join(", ") || "none"}</p>
                          <p>Visible verses: {coverage.visibleVerses.join(", ") || "none"}</p>
                          <p>Missing verses: {coverage.missingVerses.join(", ") || "none"}</p>
                          <p>Unexpected verses: {coverage.unexpectedVerses.join(", ") || "none"}</p>
                              </>
                            );
                          })()}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="debug-column">
                    <strong>Hatam Narration</strong>
                    {panel.narrationBoxes.length === 0 ? (
                      <p>None</p>
                    ) : (
                    panel.narrationBoxes.map((item, index) => (
                        <div key={`${item.id}-debug-ht-n`} className={`debug-item ${getVerseCoverage(item.scriptureReference, item.hatamText).valid ? "" : "debug-item-warning"}`}>
                          {(() => {
                            const coverage = getVerseCoverage(
                              item.scriptureReference,
                              item.hatamText
                            );
                            return (
                              <>
                          <p>Narration {index + 1}</p>
                          <p>Ref: {item.scriptureReference || "n/a"}</p>
                          <p>Mapping: {item.hatamSourceAssignment?.strategy || "n/a"}</p>
                          <p>Matched verses: {item.hatamSourceAssignment?.matchedVerseCount ?? 0}</p>
                          <p>Expected verses: {coverage.expectedVerses.join(", ") || "none"}</p>
                          <p>Visible verses: {coverage.visibleVerses.join(", ") || "none"}</p>
                          <p>Missing verses: {coverage.missingVerses.join(", ") || "none"}</p>
                          <p>Unexpected verses: {coverage.unexpectedVerses.join(", ") || "none"}</p>
                              </>
                            );
                          })()}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}

        {(project.englishSourceDocs.length > 0 || project.hatamSourceDocs.length > 0) && (
          <section className="source-docs-card">
            {project.englishSourceDocs.length > 0 && (
              <>
                <h3>Imported English Source Files</h3>
                <div className="source-doc-list">
                  {project.englishSourceDocs.map((doc) => (
                    <article key={doc.id} className="source-doc-item">
                      <strong>{doc.fileName}</strong>
                      <span>
                        {doc.paragraphCount} paragraphs
                        {doc.inferredBlockNumber ? ` - mapped to block ${doc.inferredBlockNumber}` : ""}
                      </span>
                      <span>{doc.verses.length} verse chunks extracted</span>
                    </article>
                  ))}
                </div>
              </>
            )}
            {project.hatamSourceDocs.length > 0 && (
              <>
                <h3>Imported Hatam Source Files</h3>
                <div className="source-doc-list">
                  {project.hatamSourceDocs.map((doc) => (
                    <article key={doc.id} className="source-doc-item">
                      <strong>{doc.fileName}</strong>
                      <span>
                        {doc.paragraphCount} paragraphs
                        {doc.inferredBlockNumber ? ` - mapped to block ${doc.inferredBlockNumber}` : ""}
                      </span>
                      <span>{doc.verses.length} verse chunks extracted</span>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
