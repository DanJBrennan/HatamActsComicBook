import { LogEntry, ProjectState } from "../types/models";
import { makeId } from "../utils/ids";
import { syncPanelLegacyFields } from "../utils/panelState";
import { nowIso } from "../utils/time";

export const importMockHatamText = (project: ProjectState): ProjectState => {
  const timestamp = nowIso();
  const blocks = project.blocks.map((block) => ({
    ...block,
    pages: block.pages.map((page) => ({
      ...page,
      updatedAt: timestamp,
      panels: page.panels.map((panel) =>
        syncPanelLegacyFields({
          ...panel,
          speechBubbles: panel.speechBubbles.map((item) => ({
            ...item,
            hatamText:
              panel.speaker === "Narrator"
                ? ""
                : `Hatam extracted text for ${panel.panelNumber}`,
            hatamSourceAssignment: panel.hatamSourceAssignment
          })),
          narrationBoxes: panel.narrationBoxes.map((item) => ({
            ...item,
            hatamText: `Hatam narration extracted from ${panel.scriptureReferences.narration ?? "source text"}`,
            hatamSourceAssignment: panel.hatamSourceAssignment
          })),
          scriptureReferences: {
            ...panel.scriptureReferences,
            sourceDoc: panel.scriptureReferences.sourceDoc ?? "Local Acts DOCX"
          }
        })
      )
    }))
  }));

  const logEntry: LogEntry = {
    id: makeId("log"),
    timestamp,
    userAction: "import_hatam_docx_mock",
    notes: "Mock Hatam extraction loaded into page panels from local DOCX placeholders."
  };

  return {
    ...project,
    blocks,
    fileImportLog: [logEntry, ...project.fileImportLog]
  };
};
