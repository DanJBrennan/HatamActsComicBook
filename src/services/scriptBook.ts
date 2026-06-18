import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun
} from "docx";
import { Block, Page, Panel, ProjectState } from "../types/models";

const bubbleParagraphs = (panel: Panel) =>
  panel.speechBubbles.flatMap((bubble, index) => [
    new Paragraph(`Speech bubble ${index + 1} speaker: ${bubble.speaker}`),
    new Paragraph(`Speech bubble ${index + 1} reference: ${bubble.scriptureReference || "n/a"}`),
    new Paragraph(`Speech bubble ${index + 1} English: ${bubble.englishText || "None"}`),
    new Paragraph(`Speech bubble ${index + 1} Hatam: ${bubble.hatamText || "None"}`)
  ]);

const narrationParagraphs = (panel: Panel) =>
  panel.narrationBoxes.flatMap((item, index) => [
    new Paragraph(`Narration box ${index + 1} reference: ${item.scriptureReference || "n/a"}`),
    new Paragraph(`Narration box ${index + 1} English: ${item.englishText || "None"}`),
    new Paragraph(`Narration box ${index + 1} Hatam: ${item.hatamText || "None"}`)
  ]);

const panelParagraphs = (panel: Panel) => [
  new Paragraph({
    text: `${panel.panelNumber} | Page ${panel.pageNumber}`,
    heading: HeadingLevel.HEADING_3
  }),
  new Paragraph({
    children: [new TextRun({ text: "Director's Visual Intent", bold: true })]
  }),
  new Paragraph(panel.sceneDescription || "No visual intent notes yet."),
  new Paragraph(`Characters: ${panel.characters.join(", ")}`),
  new Paragraph(`Speaker: ${panel.speaker}`),
  ...bubbleParagraphs(panel),
  ...narrationParagraphs(panel),
  new Paragraph(
    `References: bubble ${panel.scriptureReferences.bubble || "n/a"}, narration ${panel.scriptureReferences.narration || "n/a"}`
  ),
  new Paragraph(
    `English mapping: ${panel.englishSourceAssignment?.strategy || "n/a"} | confidence ${panel.englishSourceAssignment?.confidence || "n/a"} | range ${panel.englishSourceAssignment?.referenceRange || "n/a"} | matched verses ${panel.englishSourceAssignment?.matchedVerseCount ?? 0}`
  ),
  new Paragraph(
    `Hatam mapping: ${panel.hatamSourceAssignment?.strategy || "n/a"} | confidence ${panel.hatamSourceAssignment?.confidence || "n/a"} | range ${panel.hatamSourceAssignment?.referenceRange || "n/a"} | matched verses ${panel.hatamSourceAssignment?.matchedVerseCount ?? 0}`
  ),
  new Paragraph(
    `Verification: extracted ${panel.verification.hatamExtractedVerified ? "yes" : "no"} | speaker ${panel.verification.speakerVerified ? "yes" : "no"} | bubble ${panel.verification.textBubbleVerified ? "yes" : "no"} | lock ${panel.verification.scriptureIntegrityLocked ? "enabled" : "disabled"}`
  ),
  new Paragraph(`Notes: ${panel.notes || "-"}`)
];

const pageParagraphs = (page: Page) => [
  new Paragraph({
    children: [new TextRun({ text: `Page ${page.pageNumber}: ${page.title}`, bold: true })],
    heading: HeadingLevel.HEADING_2
  }),
  new Paragraph(`Page type: ${page.pageType}`),
  ...page.panels.flatMap(panelParagraphs)
];

const blockSection = (block: Block) => ({
  properties: {},
  children: [
    new Paragraph({
      text: `Block ${block.blockNumber}: ${block.hatamTitle}`,
      heading: HeadingLevel.HEADING_1
    }),
    new Paragraph(`English title: ${block.englishTitle}`),
    new Paragraph(`Scripture range: ${block.scriptureRange}`),
    new Paragraph(`Overview: ${block.overview}`),
    new Paragraph(`Goal: ${block.goal}`),
    new Paragraph(`Layout strategy: ${block.layoutStrategy}`),
    ...block.pages.flatMap(pageParagraphs)
  ]
});

export const buildScriptBookBlob = async (project: ProjectState) => {
  const document = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: project.projectTitle,
            heading: HeadingLevel.TITLE
          }),
          new Paragraph(project.introduction),
          ...pageParagraphs(project.titlePage)
        ]
      },
      ...project.blocks.map(blockSection),
      {
        properties: {},
        children: pageParagraphs(project.backCoverPage)
      }
    ]
  });

  return Packer.toBlob(document);
};
