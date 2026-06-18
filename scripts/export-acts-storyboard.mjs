import fs from "node:fs/promises";
import path from "node:path";
import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun
} from "docx";

const workspaceRoot = process.cwd();
const storyBlocksPath = path.join(workspaceRoot, "src", "data", "storyBlocks.ts");
const outputPath = path.join(
  workspaceRoot,
  "Hatam_Acts_Storyboard_Review.docx"
);

const globalImageDirection =
  "All generated images must reflect Hatam culture. All people, including Jesus, should look like the Hatam, including Hatam hair and Hatam facial features. Rivers, valleys, mountains, clothing, and buildings should reflect a Hatam scene. Apply this cultural focus to every image.";

const extractStoryBlocks = async () => {
  const source = await fs.readFile(storyBlocksPath, "utf8");
  const startToken = "export const storyBlocks: StoryBlockPlan[] = ";
  const endToken = "\n];\n\nexport const getStoryPanelDescription";
  const startIndex = source.indexOf(startToken);
  const endIndex = source.indexOf(endToken);

  if (startIndex === -1 || endIndex === -1) {
    throw new Error("Could not locate storyBlocks in src/data/storyBlocks.ts");
  }

  const arrayLiteral = source
    .slice(startIndex + startToken.length, endIndex + 2)
    .trim();

  return Function(`"use strict"; return (${arrayLiteral});`)();
};

const paragraph = (text) => new Paragraph(text);

const speakerGuidance = (speaker) =>
  speaker === "Narrator"
    ? "Narration-led panel. Keep speech bubbles blank unless a direct quotation is clearly spoken inside the scene."
    : `Primary speaker: ${speaker}. Use speech bubbles only for the directly spoken quotation, not the full verse narration.`;

const panelSection = (pageNumber, panelNumber, panelDescription, speaker) => [
  new Paragraph({
    text: `Panel ${pageNumber}.${panelNumber}`,
    heading: HeadingLevel.HEADING_3
  }),
  paragraph(`Planned speaker: ${speaker}`),
  paragraph(`Speaker guidance: ${speakerGuidance(speaker)}`),
  paragraph(`Storyboard instruction: ${panelDescription}`),
  paragraph(
    "Review focus: confirm the speaker attribution, quoted speech boundaries, action clarity, and whether the scene best communicates the scripture for Hatam teenagers and young adults."
  )
];

const pageSection = (pageNumber, block, pagePlan, pageIndex) => {
  const pageTitle = `${block.englishTitle} ${pagePlan.titleSuffix}`;
  return [
    new Paragraph({
      text: `Page ${pageNumber}: ${pageTitle}`,
      heading: HeadingLevel.HEADING_2
    }),
    paragraph(`Block: ${block.englishTitle}`),
    paragraph(`Scripture range: ${block.scriptureRange}`),
    paragraph(
      "Panel title note: apply the English and Hatam paragraph titles from the source Acts text when they exist for the panel's verse span."
    ),
    ...pagePlan.panelDescriptions.flatMap((description, panelIndex) =>
      panelSection(
        pageNumber,
        panelIndex + 1,
        description,
        pagePlan.panelSpeakers[panelIndex]
      )
    ),
    paragraph(
      `Page review note: this is page ${pageIndex + 1} within Block ${blockIndexLabel(block)}. Confirm pacing against the surrounding pages in the block.`
    )
  ];
};

const blockIndexLabel = (block) => storyBlocks.indexOf(block) + 1;

const buildDocument = (storyBlocks) => {
  let pageNumber = 1;

  const sections = [
    {
      properties: {},
      children: [
        new Paragraph({
          text: "Hatam Acts Storyboard Review",
          heading: HeadingLevel.TITLE
        }),
        paragraph(
          "This review document lists the current storyboard instructions for every comic panel in the Book of Acts adaptation."
        ),
        paragraph(`Global image direction: ${globalImageDirection}`),
        paragraph(
          "Review goal: identify inaccurate speaker assignments, weak scene choices, missing action emphasis, or places where the scripture message is not coming through clearly."
        )
      ]
    },
    ...storyBlocks.map((block, blockArrayIndex) => ({
      properties: {},
      children: [
        new Paragraph({
          text: `Block ${blockArrayIndex + 1}: ${block.englishTitle}`,
          heading: HeadingLevel.HEADING_1
        }),
        paragraph(`Hatam block title: ${block.hatamTitle}`),
        paragraph(`Scripture range: ${block.scriptureRange}`),
        paragraph(`Overview: ${block.overview}`),
        paragraph(`Goal: ${block.goal}`),
        paragraph(`Layout strategy: ${block.layoutStrategy}`),
        ...block.pages.flatMap((pagePlan, pageIndex) =>
          pageSection(pageNumber++, block, pagePlan, pageIndex)
        )
      ]
    }))
  ];

  return new Document({ sections });
};

const storyBlocks = await extractStoryBlocks();
const document = buildDocument(storyBlocks);
const buffer = await Packer.toBuffer(document);
await fs.writeFile(outputPath, buffer);

console.log(outputPath);
