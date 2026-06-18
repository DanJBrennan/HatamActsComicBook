import { ProjectState } from "../types/models";

const STORAGE_KEY = "hatam-acts-comic-project";
const STORAGE_VERSION = 4;

const isTransientPreviewUrl = (value: string | undefined) =>
  typeof value === "string" &&
  (value.startsWith("blob:") || value.startsWith("data:"));

const sanitizeImageSet = <T extends { englishImagePath?: string; hatamImagePath?: string }>(
  imageSet: T
): T => ({
  ...imageSet,
  englishImagePath: isTransientPreviewUrl(imageSet.englishImagePath)
    ? undefined
    : imageSet.englishImagePath,
  hatamImagePath: isTransientPreviewUrl(imageSet.hatamImagePath)
    ? undefined
    : imageSet.hatamImagePath
});

const stripTransientPreviewImageSet = <
  T extends {
    englishImagePath?: string;
    hatamImagePath?: string;
    englishImageDataUrl?: string;
    hatamImageDataUrl?: string;
  }
>(
  imageSet: T
): T => ({
  ...imageSet,
  englishImagePath: undefined,
  hatamImagePath: undefined,
  englishImageDataUrl: undefined,
  hatamImageDataUrl: undefined
});

const sanitizeOptionalImageSet = <
  T extends { englishImagePath?: string; hatamImagePath?: string }
>(
  imageSet: T | undefined
) => (imageSet ? sanitizeImageSet(imageSet) : undefined);

const sanitizeProjectState = (project: ProjectState): ProjectState => ({
  ...project,
  titlePage: {
    ...project.titlePage,
    images: sanitizeImageSet(project.titlePage.images),
    approvedImages: sanitizeOptionalImageSet(project.titlePage.approvedImages),
    approvedImageFiles: sanitizeOptionalImageSet(project.titlePage.approvedImageFiles)
  },
  backCoverPage: {
    ...project.backCoverPage,
    images: sanitizeImageSet(project.backCoverPage.images),
    approvedImages: sanitizeOptionalImageSet(project.backCoverPage.approvedImages),
    approvedImageFiles: sanitizeOptionalImageSet(project.backCoverPage.approvedImageFiles)
  },
  blocks: project.blocks.map((block) => ({
    ...block,
    pages: block.pages.map((page) => ({
      ...page,
      images: sanitizeImageSet(page.images),
      approvedImages: sanitizeOptionalImageSet(page.approvedImages),
      approvedImageFiles: sanitizeOptionalImageSet(page.approvedImageFiles)
    }))
  }))
});

const prepareProjectStateForStorage = (project: ProjectState): ProjectState => ({
  ...project,
  titlePage: {
    ...project.titlePage,
    images: stripTransientPreviewImageSet(project.titlePage.images),
    approvedImages: sanitizeOptionalImageSet(project.titlePage.approvedImages),
    approvedImageFiles: sanitizeOptionalImageSet(project.titlePage.approvedImageFiles)
  },
  backCoverPage: {
    ...project.backCoverPage,
    images: stripTransientPreviewImageSet(project.backCoverPage.images),
    approvedImages: sanitizeOptionalImageSet(project.backCoverPage.approvedImages),
    approvedImageFiles: sanitizeOptionalImageSet(project.backCoverPage.approvedImageFiles)
  },
  blocks: project.blocks.map((block) => ({
    ...block,
    pages: block.pages.map((page) => ({
      ...page,
      images: stripTransientPreviewImageSet(page.images),
      approvedImages: sanitizeOptionalImageSet(page.approvedImages),
      approvedImageFiles: sanitizeOptionalImageSet(page.approvedImageFiles)
    }))
  }))
});

interface StoredProjectState {
  version: number;
  project: ProjectState;
}

export const loadProjectState = () => {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as ProjectState | StoredProjectState;

    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "version" in parsed &&
      "project" in parsed
    ) {
      if (parsed.version !== STORAGE_VERSION) {
        window.localStorage.removeItem(STORAGE_KEY);
        return null;
      }

      return sanitizeProjectState(parsed.project);
    }

    // Legacy unversioned saved state is intentionally invalidated so the app
    // can rebuild from the current master storyboard source.
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
};

export const saveProjectState = (state: ProjectState) => {
  const payload: StoredProjectState = {
    version: STORAGE_VERSION,
    project: prepareProjectStateForStorage(state)
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (error) {
    console.warn("Failed to save project state to localStorage.", error);
  }
};
