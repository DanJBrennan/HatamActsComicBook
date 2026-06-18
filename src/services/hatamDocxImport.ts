import { ProjectState, SourceDocument } from "../types/models";
import { applySourceDocsToProject } from "./sourceDocMapping";
import { buildSourceDocFromFile } from "./sourceDocBuild";

export const importHatamDocxFiles = async (
  files: File[],
  project: ProjectState
) => {
  const sourceDocs = await Promise.all(files.map(buildSourceDocFromFile));
  return applySourceDocsToProject(project, sourceDocs, "hatam");
};

export const importHatamSourceDocs = (
  sourceDocs: SourceDocument[],
  project: ProjectState
) => applySourceDocsToProject(project, sourceDocs, "hatam");
