import { ProjectState, SourceDocument } from "../types/models";
import { applySourceDocsToProject } from "./sourceDocMapping";
import { buildSourceDocFromFile } from "./sourceDocBuild";

export const importEnglishDocxFiles = async (
  files: File[],
  project: ProjectState
) => {
  const sourceDocs = await Promise.all(files.map(buildSourceDocFromFile));
  return applySourceDocsToProject(project, sourceDocs, "english");
};

export const importEnglishSourceDocs = (
  sourceDocs: SourceDocument[],
  project: ProjectState
) => applySourceDocsToProject(project, sourceDocs, "english");
