import { SourceDocument } from "../types/models";
import { makeId } from "../utils/ids";

interface HatamDocxResponse {
  directory: string;
  count: number;
  docs: Array<
    Omit<SourceDocument, "id"> & {
      absolutePath: string;
    }
  >;
}

interface MasterStoryboardResponse {
  doc: Omit<SourceDocument, "id"> & {
    absolutePath: string;
  };
}

const importDocsFromLocalFolder = async (
  endpoint: "/api/source-docx" | "/api/hatam-docx",
  directory?: string
) => {
  const params = new URLSearchParams();
  if (directory?.trim()) {
    params.set("dir", directory.trim());
  }

  const response = await fetch(`${endpoint}${params.size ? `?${params}` : ""}`);
  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(errorPayload?.error ?? "Failed to import local DOCX files.");
  }

  const payload = (await response.json()) as HatamDocxResponse;
  return {
    directory: payload.directory,
    docs: payload.docs.map((doc) => ({
      ...doc,
      id: makeId("source")
    }))
  };
};

export const importHatamDocsFromLocalFolder = (directory?: string) =>
  importDocsFromLocalFolder("/api/hatam-docx", directory);

export const importEnglishDocsFromLocalFolder = (directory?: string) =>
  importDocsFromLocalFolder("/api/source-docx", directory);

export const loadMasterStoryboardDoc = async () => {
  const response = await fetch("/api/master-script");
  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(errorPayload?.error ?? "Failed to load the master storyboard.");
  }

  const payload = (await response.json()) as MasterStoryboardResponse;
  return {
    ...payload.doc,
    id: makeId("source")
  };
};
