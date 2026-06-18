import { Block, Page, ProjectState } from "../types/models";

const pageMarkup = (page: Page) => `
  <section class="page-card">
    <header>
      <span class="badge">${page.approvalStatus.replaceAll("_", " ")}</span>
      <h3>Page ${page.pageNumber}: ${page.title}</h3>
    </header>
    ${page.panels
      .map(
        (panel) => `
      <article class="panel-card">
        <h4>${panel.panelNumber}</h4>
        <div class="intent-block">
          <strong>Director's Visual Intent</strong>
          <p>${panel.sceneDescription}</p>
        </div>
        <p><strong>Characters:</strong> ${panel.characters.join(", ")}</p>
        <p><strong>Speaker:</strong> ${panel.speaker}</p>
        <p><strong>Speech bubbles:</strong> ${
          panel.speechBubbles.length === 0
            ? "None"
            : panel.speechBubbles
                .map(
                  (bubble, index) =>
                    `#${index + 1} ${bubble.speaker}: EN ${bubble.englishText || "None"} | HT ${bubble.hatamText || "None"}`
                )
                .join(" || ")
        }</p>
        <p><strong>Narration boxes:</strong> ${
          panel.narrationBoxes.length === 0
            ? "None"
            : panel.narrationBoxes
                .map(
                  (item, index) =>
                    `#${index + 1}: EN ${item.englishText || "None"} | HT ${item.hatamText || "None"}`
                )
                .join(" || ")
        }</p>
        <p><strong>References:</strong> bubble ${panel.scriptureReferences.bubble || "n/a"}, narration ${panel.scriptureReferences.narration || "n/a"}</p>
        <p><strong>English mapping:</strong> ${panel.englishSourceAssignment?.strategy || "n/a"} (${panel.englishSourceAssignment?.confidence || "n/a"})${panel.englishSourceAssignment?.referenceRange ? ` - ${panel.englishSourceAssignment.referenceRange}` : ""}</p>
        <p><strong>Hatam mapping:</strong> ${panel.hatamSourceAssignment?.strategy || "n/a"} (${panel.hatamSourceAssignment?.confidence || "n/a"})${panel.hatamSourceAssignment?.referenceRange ? ` - ${panel.hatamSourceAssignment.referenceRange}` : ""}</p>
        <p><strong>Verified:</strong> extracted ${panel.verification.hatamExtractedVerified ? "yes" : "no"}, speaker ${panel.verification.speakerVerified ? "yes" : "no"}, bubble ${panel.verification.textBubbleVerified ? "yes" : "no"}</p>
        <p><strong>Lock:</strong> ${panel.verification.scriptureIntegrityLocked ? "locked" : "unlocked"}</p>
      </article>
    `
      )
      .join("")}
  </section>
`;

const blockMarkup = (block: Block) => `
  <section id="${block.blockId}" class="block-section">
    <h2>Block ${block.blockNumber}: ${block.englishTitle}</h2>
    <p class="hatam">${block.hatamTitle}</p>
    <p><strong>Scripture range:</strong> ${block.scriptureRange}</p>
    <p><strong>Goal:</strong> ${block.goal}</p>
    <p><strong>Overview:</strong> ${block.overview}</p>
    <p><strong>Layout strategy:</strong> ${block.layoutStrategy}</p>
    ${block.pages.map(pageMarkup).join("")}
  </section>
`;

export const buildReviewerHtml = (project: ProjectState) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Hatam Acts Reviewer</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #0b1020;
      --panel: rgba(12, 18, 36, 0.92);
      --panel-2: rgba(26, 35, 61, 0.92);
      --text: #edf2ff;
      --muted: #9fb2d8;
      --accent: #ffb347;
      --accent-2: #5dd3c2;
      --line: rgba(255,255,255,0.08);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Segoe UI", sans-serif;
      background:
        radial-gradient(circle at top, rgba(93, 211, 194, 0.18), transparent 32%),
        linear-gradient(160deg, #09101d, #111a31 56%, #0d1325);
      color: var(--text);
      display: grid;
      grid-template-columns: 280px 1fr;
      min-height: 100vh;
    }
    nav {
      border-right: 1px solid var(--line);
      padding: 24px;
      position: sticky;
      top: 0;
      height: 100vh;
      background: rgba(6, 10, 22, 0.82);
      backdrop-filter: blur(18px);
    }
    nav a {
      display: block;
      color: var(--muted);
      text-decoration: none;
      margin-bottom: 10px;
      padding: 10px 12px;
      border-radius: 12px;
      background: rgba(255,255,255,0.02);
    }
    main { padding: 28px; }
    .hero, .block-section, .page-card, .panel-card {
      border: 1px solid var(--line);
      border-radius: 20px;
      background: var(--panel);
      box-shadow: 0 22px 60px rgba(0,0,0,0.26);
    }
    .hero, .block-section { padding: 24px; margin-bottom: 24px; }
    .page-card { padding: 18px; margin-top: 18px; background: var(--panel-2); }
    .panel-card { padding: 16px; margin-top: 14px; }
    .intent-block {
      margin: 12px 0;
      padding: 12px 14px;
      border-radius: 14px;
      background: rgba(255, 179, 71, 0.1);
      border: 1px solid rgba(255, 179, 71, 0.16);
    }
    .intent-block p { margin: 8px 0 0; }
    .badge {
      display: inline-block;
      padding: 6px 10px;
      border-radius: 999px;
      background: rgba(255, 179, 71, 0.16);
      color: var(--accent);
      text-transform: capitalize;
      font-size: 12px;
      letter-spacing: 0.08em;
    }
    .hatam { color: var(--accent-2); font-weight: 700; }
  </style>
</head>
<body>
  <nav>
    <h1>${project.projectTitle}</h1>
    ${project.blocks
      .map(
        (block) =>
          `<a href="#${block.blockId}">Block ${block.blockNumber}: ${block.englishTitle}</a>`
      )
      .join("")}
  </nav>
  <main>
    <section class="hero">
      <h2>Reviewer Dashboard</h2>
      <p>${project.introduction}</p>
      <p>Use this file to inspect block goals, panel text, verification status, and scripture locks before image generation and script updates.</p>
    </section>
    ${project.blocks.map(blockMarkup).join("")}
  </main>
</body>
</html>`;
