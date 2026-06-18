import {
  FlattenedCanonEntry,
  PROMPT_CONTINUITY_REMINDER,
  VISUAL_PROMPT_REQUIREMENTS,
  characterCatalog,
  flattenedCatalogEntries
} from "../data/characterCatalog";
import { Page, Panel } from "../types/models";

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const unique = <T>(items: T[]) => Array.from(new Set(items));

const aliasMap: Record<string, string[]> = {
  jesus: ["jesus", "lord jesus", "risen jesus", "christ"],
  peter: ["peter", "simon peter"],
  andrew: ["andrew"],
  "james-son-of-zebedee": ["james son of zebedee"],
  "john-son-of-zebedee": ["john son of zebedee"],
  "mary-mother-of-jesus": ["mary mother of jesus"],
  matthias: ["matthias"],
  stephen: ["stephen"],
  "philip-the-evangelist": ["philip the evangelist"],
  paul: ["paul", "saul", "apostle paul"]
};

const earlyActsDiscipleSheetId = "global-sheet-01";
const earlyActsNamedDisciples = [
  "Peter",
  "Andrew",
  "James son of Zebedee",
  "John son of Zebedee"
];
const jesusCanonicalAnchor =
  "Jesus must match the canonical reference exactly: long shoulder-length curly black hair, full beard, blue outer robe over cream tunic, calm compassionate dignified expression, and the same mature facial structure as the reference sheet.";
const earlyActsNamedDiscipleAnchorMap: Record<string, string> = {
  Peter:
    "Peter must read as the older broad rugged disciple with a weathered face, visibly curly black-gray hair, thick gray-black beard, and rust-brown outer wrap. Do not make Peter look young or give him uniformly black hair.",
  Andrew:
    "Andrew must read as leaner and gentler, with a longer face, narrower beard, warm approachable expression, muted olive wrap, and tied head cloth.",
  "James son of Zebedee":
    "James son of Zebedee must read as stronger and more angular, with a fuller beard, confident bearing, and green robe with brown wrap.",
  "John son of Zebedee":
    "John son of Zebedee must read as younger and softer-faced, with a lighter beard, attentive devoted expression, and blue robe."
};
const earlyActsDiscipleLineup = [
  "Peter: broad chest, thicker waist, weathered face, curly black-gray hair, thick gray-black beard, rust-brown outer wrap.",
  "Andrew: leaner build, longer face, narrower beard, gentle expression, muted olive wrap, simple tied-back head cloth.",
  "James son of Zebedee: stronger angular face, fuller beard, confident bearing, green robe with brown wrap.",
  "John son of Zebedee: younger softer face, lighter beard, attentive expression, blue robe, more youthful silhouette."
];

const getEntryAliases = (entry: FlattenedCanonEntry) =>
  unique([entry.name, entry.id.replaceAll("-", " "), ...(aliasMap[entry.id] ?? [])]).map(normalize);

const flattenedEntriesWithAliases = flattenedCatalogEntries.map((entry) => ({
  entry,
  aliases: getEntryAliases(entry)
}));

const textIncludesAlias = (text: string, alias: string) => {
  if (!text || !alias) {
    return false;
  }

  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(text);
};

const collectPanelText = (panel: Panel) =>
  [
    panel.sceneDescription,
    panel.englishPanelTitle,
    panel.hatamPanelTitle,
    panel.speaker,
    ...(panel.characters ?? []),
    ...panel.speechBubbles.flatMap((bubble) => [bubble.speaker, bubble.englishText, bubble.hatamText]),
    ...panel.narrationBoxes.flatMap((item) => [item.englishText, item.hatamText])
  ]
    .filter(Boolean)
    .join(" ");

const collectVisibleCastText = (panel: Panel) =>
  [
    panel.sceneDescription,
    panel.englishPanelTitle,
    panel.hatamPanelTitle,
    panel.speaker,
    ...(panel.characters ?? []),
    ...panel.speechBubbles.map((bubble) => bubble.speaker)
  ]
    .filter(Boolean)
    .join(" ");

const isPostAscensionCrowdSermonPanel = (panel: Panel) => {
  const text = collectVisibleCastText(panel);
  const hasCrowdCue =
    /\b(crowd|multitude|people|jerusalem|men of judea|men of israel|public)\b/i.test(text);
  const hasPreachingCue =
    /\b(preach|preaches|preaching|addresses|addressed|explains|calling for repentance|repentance|cut to the heart)\b/i.test(
      text
    );
  const hasJesusSpeaker =
    normalize(panel.speaker) === "jesus" ||
    panel.speechBubbles.some((bubble) => normalize(bubble.speaker) === "jesus");
  const referencesJesusAsSubject =
    /\b(risen jesus|message of jesus|jesus of nazareth|jesus christ|jesus death|jesus' death|lordship|promised spirit)\b/i.test(
      text
    );

  return hasCrowdCue && hasPreachingCue && !hasJesusSpeaker && referencesJesusAsSubject;
};

const isJesusTeachingDisciplesPanel = (panel: Panel) => {
  const text = collectPanelText(panel);
  const normalized = normalize(text);
  const hasJesus = textIncludesAlias(normalized, "jesus");
  const hasDiscipleCue =
    /\b(disciple|disciples|apostle|apostles|the twelve)\b/i.test(text) ||
    panel.characters.some((name) => normalize(name) === "disciples");
  const hasTeachingCue =
    /\b(teach|teaches|teaching|speaking|speaks|said to them|kingdom of god|holy spirit)\b/i.test(
      text
    );

  return hasJesus && hasDiscipleCue && hasTeachingCue;
};

const isJesusDisciplesQuestionAnswerPanel = (panel: Panel) => {
  const speakers = panel.speechBubbles.map((bubble) => normalize(bubble.speaker));
  const hasJesusSpeech = speakers.includes("jesus");
  const hasDiscipleSpeech = speakers.includes("disciples");
  const text = collectPanelText(panel);
  const hasQuestionCue = /\b(restore the kingdom|asked him|said to them|will you at this time)\b/i.test(
    text
  );

  return hasJesusSpeech && hasDiscipleSpeech && hasQuestionCue;
};

const isAscensionPanel = (panel: Panel) => {
  const text = collectPanelText(panel);
  const hasAscensionCue =
    /\b(rises from their sight|ascension|cloud took him|looking on|open sky)\b/i.test(text) ||
    /\blifted up\b(?!\s+his\s+voice)/i.test(text);
  const hasHeavenwardSubject =
    /\b(jesus|he)\b.*\b(rises from their sight|lifted up|taken up|cloud took him)\b/i.test(text) ||
    /\b(rises from their sight|lifted up|taken up|cloud took him)\b.*\b(jesus|he)\b/i.test(text);

  return hasAscensionCue && hasHeavenwardSubject;
};

const isTwoMessengersPanel = (panel: Panel) => {
  const text = collectPanelText(panel);
  return /\b(two heavenly messengers|two men stood by them|white robes|men of galilee|looking into heaven)\b/i.test(
    text
  );
};

export const inferCharacterNamesFromText = (text: string) => {
  const normalizedText = normalize(text);
  const matchedEntries = flattenedEntriesWithAliases
    .filter(({ aliases }) => aliases.some((alias) => textIncludesAlias(normalizedText, alias)))
    .map(({ entry }) => entry);

  const matchedNames = matchedEntries.map((entry) => entry.name);
  const mentionsDisciples = /\b(disciple|disciples|apostle|apostles|the twelve)\b/i.test(text);

  if (mentionsDisciples && matchedEntries.some((entry) => entry.id === "jesus")) {
    return unique(["Jesus", ...earlyActsNamedDisciples, ...matchedNames, "Disciples"]);
  }

  return unique(matchedNames);
};

const formatSheetReference = (sheetId: string) => {
  const sheet = characterCatalog.find((item) => item.id === sheetId);
  if (!sheet) {
    return null;
  }

  return `${sheet.title} (${sheet.filename})`;
};

export const buildPageImagePromptContext = (page: Page) => {
  const matchedEntries = page.panels.flatMap((panel) => {
    const normalizedPanelText = normalize(collectVisibleCastText(panel));
    return flattenedEntriesWithAliases
      .filter(({ aliases }) => aliases.some((alias) => textIncludesAlias(normalizedPanelText, alias)))
      .map(({ entry }) => entry);
  });

  const hasJesus = matchedEntries.some((entry) => entry.id === "jesus");
  const hasDiscipleCue = page.panels.some((panel) =>
    /\b(disciple|disciples|apostle|apostles|the twelve)\b/i.test(collectVisibleCastText(panel))
  );

  const sheetIds = unique(matchedEntries.map((entry) => entry.sheetId));
  if (hasJesus || hasDiscipleCue) {
    sheetIds.unshift(earlyActsDiscipleSheetId);
  }

  const referenceSheets = unique(
    sheetIds.map(formatSheetReference).filter((value): value is string => Boolean(value))
  );
  const referenceImagePaths = unique(
    sheetIds
      .map((sheetId) => characterCatalog.find((item) => item.id === sheetId)?.relativePath)
      .filter((value): value is string => Boolean(value))
  );

  const characterNotes = unique(
    matchedEntries.map((entry) => `${entry.name}: ${entry.roleNotes}`)
  );

  const sceneDirectives: string[] = [];
  const panelDirectives: Record<string, string[]> = {};
  if (hasJesus) {
    sceneDirectives.push(
      "If Jesus appears, preserve his canonical face, blue outer robe, cream tunic, calm expression, and overall silhouette from Global Sheet 01."
    );
    sceneDirectives.push(
      "Jesus must wear the canonical blue outer robe over the cream tunic. Do not replace the blue outer robe with a red, brown, or patterned shawl-like substitute."
    );
    sceneDirectives.push(jesusCanonicalAnchor);
  }
  if (hasDiscipleCue) {
    sceneDirectives.push(
      "When early Acts disciples appear with Jesus, use the canonical first-disciples lineup as the continuity anchor instead of inventing new clothing designs."
    );
    sceneDirectives.push(
      "Do not render the disciples as near-identical copies. Make at least three visible disciples clearly distinguishable by face shape, beard pattern, age, hairstyle, body build, head-covering choice, and signature clothing colors."
    );
    sceneDirectives.push(
      `Treat these as named recurring characters when the scene shows Jesus teaching his disciples: ${earlyActsNamedDisciples.join(", ")}.`
    );
    sceneDirectives.push(
      `Use these lineup anchors when disciples are visible: ${earlyActsDiscipleLineup.join(" ")}`
    );
    sceneDirectives.push(
      "Compose the teaching scene so Jesus and at least three disciples are clearly visible from the waist or chest up, with faces readable enough to distinguish individuals."
    );
    sceneDirectives.push(
      "Do not crop the disciples down to anonymous partial heads around the frame edges. Show a readable small-group circle with identifiable listeners."
    );
    sceneDirectives.push(
      "Prefer Peter, Andrew, James son of Zebedee, and John son of Zebedee as the visible listener lineup in early Acts teaching scenes unless the script requires otherwise."
    );
    sceneDirectives.push(
      "Faces must carry the same level of specificity as the canonical sheet: visible age, hair texture, beard pattern, facial structure, and expression detail. Do not simplify them into generic low-detail comic faces."
    );
  }
  if (page.panels.some((panel) => isPostAscensionCrowdSermonPanel(panel))) {
    sceneDirectives.push(
      "These are post-ascension public preaching scenes. Do not show Jesus physically present unless the panel explicitly depicts a vision or appearance."
    );
    sceneDirectives.push(
      "Keep Peter or the active preacher facing a large public crowd, not a small private disciple huddle."
    );
    sceneDirectives.push(
      "When apostles support the speaker, they should stand nearby as a visible backing group while the crowd remains the dominant audience."
    );
    sceneDirectives.push(
      "Give the listeners varied crowd reactions: attention, conviction, amazement, concern, and emotional intensity rather than blank passive faces."
    );
  }

  page.panels.forEach((panel) => {
    const directives: string[] = [];

    if (isJesusTeachingDisciplesPanel(panel)) {
      directives.push(
        "This panel is a small-group teaching scene, not a solo portrait.",
        "Show Jesus actively addressing a visible circle of disciples.",
        "Keep at least three named disciples clearly in frame with readable faces and upper bodies.",
        "Peter, Andrew, James son of Zebedee, and John son of Zebedee are the preferred visible listeners.",
        "If four disciples are visible, use Peter, Andrew, James son of Zebedee, and John son of Zebedee specifically rather than anonymous substitutes.",
        "Do not solve the composition by pushing the disciples off-frame, reducing them to cropped heads, or turning them into anonymous crowd texture.",
        "The panel should read immediately as Jesus teaching his disciples, with response and eye-lines between speaker and listeners.",
        jesusCanonicalAnchor,
        ...earlyActsNamedDisciples.map((name) => earlyActsNamedDiscipleAnchorMap[name]),
        "Keep the four disciples visually distinct from one another by garment color, beard shape, face shape, hair color, age cues, and head-covering choice. No two visible disciples should look interchangeable.",
        "Render faces with high specificity and line detail, preserving the canon sheet's mature features instead of smoothing everyone into younger generic faces."
      );

      if (isJesusDisciplesQuestionAnswerPanel(panel)) {
        directives.push(
          "This panel is a dialogue exchange: one disciple should clearly be the speaker asking the question while the other disciples react as listeners.",
          "Stage Jesus opposite the disciples so the eye-line between questioner and teacher is clear.",
          "Keep Peter, Andrew, James son of Zebedee, and John son of Zebedee visible if space allows, with one disciple foregrounded as the questioner and the others grouped as distinct responders.",
          "Do not collapse the disciples into a flat crowd row. Give them varied poses and reactions so the panel reads like a real conversation."
        );
      }
    }

    if (isAscensionPanel(panel)) {
      directives.push(
        "This panel is the ascension moment itself: keep Jesus visibly rising upward above the disciples with strong vertical motion and open sky.",
        "Show at least four disciples clearly from the chest up or waist up, all looking upward with distinct reactions of awe, confusion, and wonder.",
        "Use Peter, Andrew, James son of Zebedee, and John son of Zebedee as the preferred visible disciple lineup around the lower part of the composition.",
        "Do not reduce the disciples to anonymous silhouettes. Their faces, garments, and head coverings should remain identifiable even while Jesus is the focal point.",
        jesusCanonicalAnchor,
        "Peter in particular must keep his older weathered look with curly black-gray hair and a thick gray-black beard while reacting in awe.",
        "Give each visible disciple a distinct upward-looking reaction without flattening them into identical surprised faces."
      );
    }

    if (isTwoMessengersPanel(panel)) {
      directives.push(
        "This panel is the two-messengers scene after the ascension, not an isolated angel portrait.",
        "Keep both white-robed heavenly messengers clearly visible and distinct from each other.",
        "Also keep several disciples in the foreground and midground reacting to the message, with readable faces rather than anonymous heads.",
        "Prefer Peter, Andrew, James son of Zebedee, and John son of Zebedee as the visible disciple listeners if space allows.",
        "The panel should read as a heavenly announcement to the disciples, with the messengers addressing them directly.",
        "Keep the named disciples on-model with canon-level face detail and age cues rather than generic simplified listener faces."
      );
    }

    if (isPostAscensionCrowdSermonPanel(panel)) {
      directives.push(
        "This panel happens after Jesus has ascended. Do not show Jesus physically present in the crowd scene.",
        "Stage the composition as a public sermon: the preacher addresses a substantial crowd with many visible listeners, not a small disciple semicircle.",
        "Make the crowd read clearly as the target audience through eye-lines, body orientation, and layered listener reactions.",
        "If apostles are present, keep them as a support cluster near the preacher while the crowd fills most of the listener side of the composition."
      );

      if (panel.panelNumber === "Panel 6.1") {
        directives.push(
          "Peter should preach to a large Jerusalem crowd with the apostles standing beside him as support, not to Jesus and not only to a handful of disciples."
        );
      }

      if (panel.panelNumber === "Panel 6.2") {
        directives.push(
          "Peter must be shown preaching outward to the crowd, not speaking toward Jesus.",
          "The crowd should look pierced, convicted, and emotionally shaken by Peter's message, with a clear 'cut to the heart' reaction across multiple listeners."
        );
      }
    }

    if (directives.length > 0) {
      panelDirectives[panel.panelNumber] = directives;
    }
  });

  return {
    continuityReminder: PROMPT_CONTINUITY_REMINDER,
    visualRequirements: VISUAL_PROMPT_REQUIREMENTS,
    referenceSheets,
    referenceImagePaths,
    characterNotes,
    sceneDirectives,
    panelDirectives
  };
};

export const expandGenericDiscipleMentions = (characters: string[]) => {
  const uniqueCharacters = unique(characters.filter(Boolean));
  if (
    uniqueCharacters.includes("Jesus") &&
    uniqueCharacters.some((name) => normalize(name) === "disciples")
  ) {
    return unique(["Jesus", ...earlyActsNamedDisciples, ...uniqueCharacters]);
  }

  return uniqueCharacters;
};
