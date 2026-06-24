import { useMemo, useState } from "react";
import {
  HATAM_TEXT_SAFETY_RULE,
  PROMPT_CONTINUITY_REMINDER,
  VISUAL_PROMPT_REQUIREMENTS,
  characterCatalog,
  flattenedCatalogEntries,
  getCanonSheetById,
  type CanonEntryKind,
  type CanonScope,
  type FlattenedCanonEntry
} from "../data/characterCatalog";

type BrowserFilter = "All" | CanonScope | "Groups";
type PromptMode = "character_sheet" | "group_sheet" | "comic_scene" | "comic_page";

const browserFilters: BrowserFilter[] = [
  "All",
  "Global",
  "Acts",
  "Genesis",
  "Mark",
  "Matthew",
  "Hebrews",
  "Luke",
  "John",
  "Revelation",
  "Groups"
];

const promptModeLabels: Record<PromptMode, string> = {
  character_sheet: "New Character Sheet",
  group_sheet: "New Group Sheet",
  comic_scene: "Comic Scene",
  comic_page: "Full Comic Page"
};

const searchableText = (entry: FlattenedCanonEntry) =>
  [
    entry.name,
    entry.roleNotes,
    entry.sheetTitle,
    entry.sheetFilename,
    entry.sheetScope,
    entry.relatedReferences?.join(" ")
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

const kindLabel: Record<CanonEntryKind, string> = {
  individual: "Individual",
  group: "Group archetype"
};

function CharacterReferenceTools() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [browserFilter, setBrowserFilter] = useState<BrowserFilter>("All");
  const [browserQuery, setBrowserQuery] = useState("");
  const [promptMode, setPromptMode] = useState<PromptMode>("comic_scene");
  const [subject, setSubject] = useState("");
  const [chapterContext, setChapterContext] = useState("");
  const [promptNotes, setPromptNotes] = useState("");
  const [promptSearch, setPromptSearch] = useState("");
  const [selectedEntryIds, setSelectedEntryIds] = useState<string[]>([]);
  const [copyState, setCopyState] = useState<"idle" | "copied">("idle");

  const filteredSheets = useMemo(() => {
    const query = browserQuery.trim().toLowerCase();

    return characterCatalog.filter((sheet) => {
      const filterMatch =
        browserFilter === "All"
          ? true
          : browserFilter === "Groups"
            ? sheet.entries.some((entry) => entry.kind === "group")
            : sheet.scope === browserFilter;

      if (!filterMatch) {
        return false;
      }

      if (!query) {
        return true;
      }

      const haystack = [
        sheet.title,
        sheet.filename,
        sheet.usageNotes,
        ...sheet.entries.flatMap((entry) => [
          entry.name,
          entry.roleNotes,
          entry.relatedReferences?.join(" ") ?? ""
        ])
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [browserFilter, browserQuery]);

  const selectedEntries = useMemo(
    () =>
      selectedEntryIds
        .map((id) => flattenedCatalogEntries.find((entry) => entry.id === id))
        .filter((entry): entry is FlattenedCanonEntry => Boolean(entry)),
    [selectedEntryIds]
  );

  const promptSearchMatches = useMemo(() => {
    const query = promptSearch.trim().toLowerCase();
    const matches = flattenedCatalogEntries.filter((entry) =>
      !query ? true : searchableText(entry).includes(query)
    );
    return matches.slice(0, 24);
  }, [promptSearch]);

  const generatedPrompt = useMemo(() => {
    const subjectLine = subject.trim() || "[Describe the subject, scene, or page needed]";
    const recurringCharacters = selectedEntries.filter((entry) => entry.kind === "individual");
    const groupArchetypes = selectedEntries.filter((entry) => entry.kind === "group");
    const sheetReferences = Array.from(
      new Set(
        selectedEntries.map((entry) => {
          const sheet = getCanonSheetById(entry.sheetId);
          const fileName = sheet?.workingFilename ?? entry.sheetFilename;
          return `${entry.sheetTitle} (${fileName})`;
        })
      )
    );

    const lines: string[] = [];

    if (promptMode === "character_sheet") {
      lines.push(
        `Create a new Hatam Bible Comics character reference sheet for ${subjectLine}.`
      );
      lines.push(
        "Match the established reference-sheet format: full-body figures standing in one row on a plain light cream background with simple black serif labels beneath each figure."
      );
      lines.push(
        "Use biblical-era robes blended with Hatam/Papuan woven textile trim, patterned sashes, sandals, and simple period props where appropriate."
      );
    }

    if (promptMode === "group_sheet") {
      lines.push(`Create a new Hatam Bible Comics group reference sheet for ${subjectLine}.`);
      lines.push(
        "Match the established reference-sheet format: full-body figures standing in one row on a plain light cream background with simple black serif labels beneath each figure."
      );
      lines.push(
        "Design reusable crowd and role archetypes that fit the existing Hatam visual universe without duplicating an already-established group sheet."
      );
    }

    if (promptMode === "comic_scene") {
      lines.push(`Create a Hatam Bible Comics scene showing ${subjectLine}.`);
      lines.push(
        "Keep the composition bright, readable, and faithful to the established character library while allowing appropriate environmental background detail."
      );
    }

    if (promptMode === "comic_page") {
      lines.push(`Create a full Hatam Bible Comics page showing ${subjectLine}.`);
      lines.push(
        "Keep the page clean and readable, with comic-panel storytelling that matches the established Hatam Bible Comics visual universe."
      );
    }

    lines.push(PROMPT_CONTINUITY_REMINDER);

    if (sheetReferences.length > 0) {
      lines.push(`Use these canonical reference sheets: ${sheetReferences.join("; ")}.`);
    }

    if (recurringCharacters.length > 0) {
      lines.push(
        `Recurring characters to preserve exactly: ${recurringCharacters
          .map((entry) => entry.name)
          .join(", ")}.`
      );
    }

    if (groupArchetypes.length > 0) {
      lines.push(
        `Relevant group or crowd archetypes: ${groupArchetypes
          .map((entry) => entry.name)
          .join(", ")}.`
      );
    }

    if (chapterContext.trim()) {
      lines.push(`Related chapter or scene context: ${chapterContext.trim()}.`);
    }

    if (promptNotes.trim()) {
      lines.push(`Additional notes: ${promptNotes.trim()}.`);
    }

    lines.push(`Visual requirements: ${VISUAL_PROMPT_REQUIREMENTS.join(", ")}.`);

    if (promptMode === "comic_scene" || promptMode === "comic_page") {
      lines.push(HATAM_TEXT_SAFETY_RULE);
    }

    return lines.join("\n\n");
  }, [chapterContext, promptMode, promptNotes, selectedEntries, subject]);

  const toggleEntry = (entryId: string) => {
    setSelectedEntryIds((current) =>
      current.includes(entryId)
        ? current.filter((id) => id !== entryId)
        : [...current, entryId]
    );
    setCopyState("idle");
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopyState("copied");
    } catch {
      setCopyState("idle");
    }
  };

  return (
    <section className="source-docs-card">
      <div className="card-header">
        <div>
          <p className="eyebrow">Canon Tools</p>
          <h3>Character Browser and Prompt Builder</h3>
        </div>
        <button
          className="tiny-button"
          onClick={() => setIsExpanded((current) => !current)}
          type="button"
        >
          {isExpanded ? "Collapse" : "Expand"}
        </button>
      </div>
      {isExpanded && (
        <>
          <p className="global-direction-summary">
            Browse the canonical Hatam reference library and build prompts that preserve continuity,
            established costume language, and scripture safety rules.
          </p>

          <div className="reference-tools-grid">
            <div className="reference-browser-panel">
              <div className="card-header">
                <h4>Reference Sheets</h4>
                <span className="catalog-count">
                  {filteredSheets.length} sheet{filteredSheets.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="catalog-controls">
                <input
                  value={browserQuery}
                  onChange={(event) => setBrowserQuery(event.target.value)}
                  placeholder="Search by character name, role, or scene"
                />
                <div className="filter-row">
                  {browserFilters.map((filter) => (
                    <button
                      key={filter}
                      className={`tiny-button ${browserFilter === filter ? "active-filter" : ""}`}
                      onClick={() => setBrowserFilter(filter)}
                      type="button"
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="catalog-grid">
                {filteredSheets.map((sheet) => (
                  <article key={sheet.id} className="catalog-card">
                    <img src={sheet.assetSrc} alt={sheet.title} />
                    <div className="catalog-card-body">
                      <div className="catalog-badges">
                        <span className="status-pill scope-pill">{sheet.scope}</span>
                        {sheet.entries.some((entry) => entry.kind === "group") && (
                          <span className="status-pill group-pill">Groups</span>
                        )}
                        {sheet.workingReplacement && (
                          <span className="status-pill approved-pill">Working Replacement</span>
                        )}
                      </div>
                      <h4>{sheet.title}</h4>
                      <p className="catalog-file">{sheet.filename}</p>
                      {sheet.workingReplacement && (
                        <p className="catalog-related">
                          Preferred working file: {sheet.workingFilename}
                        </p>
                      )}
                      {sheet.refinementStatus && (
                        <p className="catalog-related">{sheet.refinementStatus}</p>
                      )}
                      <p>{sheet.usageNotes}</p>
                      <div className="catalog-entry-list">
                        {sheet.entries.map((entry) => (
                          <div key={entry.id} className="catalog-entry">
                            <div className="catalog-entry-header">
                              <strong>{entry.name}</strong>
                              <span className={`entry-kind-pill ${entry.kind}`}>
                                {kindLabel[entry.kind]}
                              </span>
                            </div>
                            <p>{entry.roleNotes}</p>
                            {entry.relatedReferences && entry.relatedReferences.length > 0 && (
                              <p className="catalog-related">
                                Related scenes: {entry.relatedReferences.join(", ")}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="reference-browser-panel">
              <div className="card-header">
                <h4>Prompt Builder</h4>
                <button className="tiny-button" onClick={handleCopyPrompt} type="button">
                  {copyState === "copied" ? "Copied" : "Copy Prompt"}
                </button>
              </div>

              <div className="filter-row">
                {Object.entries(promptModeLabels).map(([mode, label]) => (
                  <button
                    key={mode}
                    className={`tiny-button ${promptMode === mode ? "active-filter" : ""}`}
                    onClick={() => {
                      setPromptMode(mode as PromptMode);
                      setCopyState("idle");
                    }}
                    type="button"
                  >
                    {label}
                  </button>
                ))}
              </div>

              <label>
                Subject
                <textarea
                  value={subject}
                  onChange={(event) => {
                    setSubject(event.target.value);
                    setCopyState("idle");
                  }}
                  placeholder="Example: Jesus teaching beside the sea with Peter and Andrew in the crowd"
                />
              </label>

              <label>
                Related Chapter or Scene
                <input
                  value={chapterContext}
                  onChange={(event) => {
                    setChapterContext(event.target.value);
                    setCopyState("idle");
                  }}
                  placeholder="Example: Mark 1, Acts 16, temple trial scene"
                />
              </label>

              <label>
                Additional Notes
                <textarea
                  value={promptNotes}
                  onChange={(event) => {
                    setPromptNotes(event.target.value);
                    setCopyState("idle");
                  }}
                  placeholder="Add costume, setting, crowd, or staging notes that do not conflict with the canon."
                />
              </label>

              <div className="warning-card safety-warning">
                <strong>Text Safety Rule</strong>
                <p>{HATAM_TEXT_SAFETY_RULE}</p>
              </div>

              <div className="prompt-picker-card">
                <div className="card-header">
                  <strong>Canonical Reference Picker</strong>
                  <span className="catalog-count">
                    {selectedEntries.length} selected
                  </span>
                </div>
                <input
                  value={promptSearch}
                  onChange={(event) => setPromptSearch(event.target.value)}
                  placeholder="Find recurring characters or group archetypes"
                />

                {selectedEntries.length > 0 && (
                  <div className="selected-reference-list">
                    {selectedEntries.map((entry) => (
                      <button
                        key={`selected-${entry.id}`}
                        className="selected-reference-pill"
                        onClick={() => toggleEntry(entry.id)}
                        type="button"
                      >
                        {entry.name}
                      </button>
                    ))}
                  </div>
                )}

                <div className="picker-results">
                  {promptSearchMatches.map((entry) => (
                    <button
                      key={entry.id}
                      className={`picker-result ${selectedEntryIds.includes(entry.id) ? "selected" : ""}`}
                      onClick={() => toggleEntry(entry.id)}
                      type="button"
                    >
                      <strong>{entry.name}</strong>
                      <span>
                        {kindLabel[entry.kind]} - {entry.sheetTitle}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <label>
                Generated Prompt
                <textarea readOnly value={generatedPrompt} className="generated-prompt" />
              </label>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default CharacterReferenceTools;
