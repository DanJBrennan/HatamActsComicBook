import {
  FlattenedCanonEntry,
  PROMPT_CONTINUITY_REMINDER,
  VISUAL_PROMPT_REQUIREMENTS,
  characterCatalog,
  flattenedCatalogEntries,
  getCanonSheetById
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
  jesus: ["jesus", "lord jesus", "risen jesus", "jesus christ", "christ jesus"],
  peter: ["peter", "simon peter"],
  andrew: ["andrew"],
  "james-son-of-zebedee": ["james son of zebedee"],
  "john-son-of-zebedee": ["john son of zebedee"],
  "mary-mother-of-jesus": ["mary mother of jesus"],
  matthias: ["matthias"],
  stephen: ["stephen"],
  "philip-the-apostle": ["philip the apostle"],
  "philip-the-evangelist": ["philip the evangelist"],
  "tabitha-dorcas": ["tabitha", "dorcas", "tabitha dorcas"],
  paul: ["paul", "apostle paul"]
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
const remainingCanonicalDiscipleLineup = [
  "Philip the Apostle: tan-gold robe with brown wrap, distinct from Philip the Evangelist.",
  "Bartholomew: older disciple with rust-red robe and serious stable presence.",
  "Thomas: thoughtful disciple in blue robe with brown wrap.",
  "Matthew: refined disciple with cream tunic, burgundy robe, and scroll/satchel cues.",
  "James son of Alphaeus: quiet disciple in gray robe.",
  "Thaddaeus / Jude: disciple in burgundy robe with confident secondary-apostle presence.",
  "Simon the Zealot: older intense disciple with dark robe and serious expression."
];
const hatamIdentityAnchor =
  "All human figures must read unmistakably as Hatam/Papuan people first: darker brown Papuan skin tones, Papuan facial structure, Papuan hair texture, and the established Hatam-world identity. Do not drift toward pale skin, Euro-American faces, or generic lighter Mediterranean Bible-art defaults. Do not solve this by making people merely generic African either; keep the cast specifically Hatam/Papuan with consistent community resemblance rather than a random mix of broadly Black features.";
const hatamFacialReferenceAnchor =
  "Use the real Hatam photo reference standard as a gentle guide for facial family resemblance: broad foreheads, soft almond-shaped eyes, medium-broad to broad noses with natural bridges and rounded tips, moderate cheek fullness, medium-full to full mouths, tightly curled to coiled hair, and a shared medium-brown to dark-brown complexion family. Apply this as a bias, not a tracing instruction, and keep individual variation and dignity.";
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

const saulConversionCuePattern =
  /\b(damascus|blinding|blazing light|light from heaven|persecuting me|who are you lord|rise and enter the city|without sight|led him by the hand)\b/i;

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

const textMentionsSaul = (text: string) => textIncludesAlias(normalize(text), "saul");

const textHasSaulConversionCue = (text: string) => saulConversionCuePattern.test(text);

const isSaulConversionPanel = (panel: Panel) => {
  const text = collectPanelText(panel);
  const hasSaulCue = textMentionsSaul(text);
  const hasConversionCue = textHasSaulConversionCue(text);

  return hasSaulCue && hasConversionCue;
};

const isTabithaDorcasPanel = (panel: Panel) => {
  const text = collectPanelText(panel);
  return /\b(tabitha|dorcas)\b/i.test(text);
};

const isCorneliusMessengerArrivalPanel = (panel: Panel) => {
  const text = collectPanelText(panel);
  const hasPeterCue =
    normalize(panel.speaker) === "peter" ||
    panel.speechBubbles.some((bubble) => normalize(bubble.speaker) === "peter") ||
    /\bpeter\b/i.test(text);
  const hasMessengerCue =
    /\b(three men|messengers|sent by cornelius|cornelius arrive|cornelius's men|cornelius men|come to his house|holy angel)\b/i.test(
      text
    );

  return panel.panelNumber === "Panel 19.3" || (hasPeterCue && hasMessengerCue);
};

const isCorneliusPanel = (panel: Panel) => {
  const text = collectPanelText(panel);
  return /\bcornelius\b/i.test(text);
};

const isJerusalemBelieversScene = (panel: Panel) => {
  const text = collectPanelText(panel);
  return /\b(upper room|waiting in prayer|prayer gathering|house church|house-church|believers gathered|community of believers|breaking bread|new community|shared together)\b/i.test(
    text
  );
};

const isSanhedrinCouncilScene = (panel: Panel) => {
  const text = collectPanelText(panel);
  return /\b(sanhedrin|council|high priest|temple council|before the council|religious council|trial before the council)\b/i.test(
    text
  );
};

const isSynagogueListenersScene = (panel: Panel) => {
  const text = collectPanelText(panel);
  const hasSynagogueCue =
    /\b(synagogue|teaching in the synagogue|in the synagogue|synagogue of the jews)\b/i.test(
      text
    );
  const hasPublicListenerCue =
    /\b(listening crowd|attentive crowd|crowd of jews and gentiles|crowd listening|opponents listening|gathered gentiles|gathered jews|local jewish leaders|curious philosophers|areopagus|attentive listeners|skeptical listeners|hearing the message)\b/i.test(
      text
    );

  return hasSynagogueCue || hasPublicListenerCue;
};

const isPentecostCrowdScene = (panel: Panel) => {
  const text = collectPanelText(panel);
  return /\b(pentecost|many nations|festival crowd|pilgrims|astonished crowd|amazed crowd|what does this mean|we hear them)\b/i.test(
    text
  );
};

const isEphesianRiotScene = (panel: Panel) => {
  const text = collectPanelText(panel);
  return /\b(ephesus|ephesian|riot|craftsmen|demetrius|great is artemis|trade opposition|city crowd in uproar)\b/i.test(
    text
  );
};

const isJesusMentionedAsMessageOnly = (panel: Panel) => {
  const visibleText = collectVisibleCastText(panel);
  const fullText = collectPanelText(panel);
  const hasJesusReference =
    /\b(jesus|jesus christ|christ jesus|lord jesus)\b/i.test(visibleText);
  const hasJesusSpeaker =
    normalize(panel.speaker) === "jesus" ||
    panel.speechBubbles.some((bubble) => normalize(bubble.speaker) === "jesus");
  const hasAppearanceCue =
    /\b(appeared|appearance|appears|vision|blazing light|light from heaven|cloud took him|ascension|rises from their sight|taken up)\b/i.test(
      fullText
    );
  const hasWitnessCue =
    /\b(preach|preaches|preaching|opened his mouth and said|good news|lord of all|judge of the living and the dead|bear witness|forgiveness of sins|god shows no partiality|acceptable to him)\b/i.test(
      fullText
    );

  return hasJesusReference && !hasJesusSpeaker && !hasAppearanceCue && hasWitnessCue;
};

const isPaulCorinthOppositionPanel = (panel: Panel) => {
  const text = collectPanelText(panel);
  return /\b(your blood be on your own heads|from now on i will go to the gentiles|shook out his garments)\b/i.test(
    text
  );
};

export const inferCharacterNamesFromText = (text: string) => {
  const normalizedText = normalize(text);
  const matchedEntries = flattenedEntriesWithAliases
    .filter(({ aliases }) => aliases.some((alias) => textIncludesAlias(normalizedText, alias)))
    .map(({ entry }) => entry);

  const hasBarePhilip = textIncludesAlias(normalizedText, "philip");
  const hasEvangelistCue =
    /\b(samaria|ethiopian|evangelist|scattered|proclaimed|preaches|preaching|sorcerer|magician)\b/i.test(
      text
    );
  const hasApostleCue =
    /\b(the twelve|disciple|disciples|apostle|apostles|with jesus|jesus teaches)\b/i.test(text);

  if (
    hasBarePhilip &&
    hasEvangelistCue &&
    !matchedEntries.some((entry) => entry.id === "philip-the-evangelist")
  ) {
    const philipTheEvangelist = flattenedCatalogEntries.find(
      (entry) => entry.id === "philip-the-evangelist"
    );
    if (philipTheEvangelist) {
      matchedEntries.push(philipTheEvangelist);
    }
  }

  if (
    hasBarePhilip &&
    hasApostleCue &&
    !hasEvangelistCue &&
    !matchedEntries.some((entry) => entry.id === "philip-the-apostle")
  ) {
    const philipTheApostle = flattenedCatalogEntries.find(
      (entry) => entry.id === "philip-the-apostle"
    );
    if (philipTheApostle) {
      matchedEntries.push(philipTheApostle);
    }
  }

  const matchedNames = matchedEntries.map((entry) => entry.name);
  if (textMentionsSaul(text) && !matchedNames.includes("Saul")) {
    matchedNames.push("Saul");
  }
  if (textMentionsSaul(text) && !textHasSaulConversionCue(text) && !matchedNames.includes("Paul")) {
    matchedNames.push("Paul");
  }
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

  return `${sheet.title} (${sheet.workingFilename})`;
};

export const buildPageImagePromptContext = (page: Page) => {
  const matchedEntries = page.panels.flatMap((panel) => {
    const normalizedPanelText = normalize(collectVisibleCastText(panel));
    return flattenedEntriesWithAliases
      .filter(({ entry, aliases }) => {
        if (entry.id === "jesus" && isJesusMentionedAsMessageOnly(panel)) {
          return false;
        }

        return aliases.some((alias) => textIncludesAlias(normalizedPanelText, alias));
      })
      .map(({ entry }) => entry);
  });

  const hasJesus = matchedEntries.some((entry) => entry.id === "jesus");
  const hasSaul = page.panels.some((panel) => textMentionsSaul(collectVisibleCastText(panel)));
  const hasSaulConversionScene = page.panels.some((panel) => isSaulConversionPanel(panel));
  const hasTabithaDorcasScene = page.panels.some((panel) => isTabithaDorcasPanel(panel));
  const hasCorneliusScene = page.panels.some((panel) => isCorneliusPanel(panel));
  const hasCorneliusMessengerArrivalScene = page.panels.some((panel) =>
    isCorneliusMessengerArrivalPanel(panel)
  );
  const hasJerusalemBelieversScene = page.panels.some((panel) => isJerusalemBelieversScene(panel));
  const hasSanhedrinCouncilScene = page.panels.some((panel) => isSanhedrinCouncilScene(panel));
  const hasSynagogueListenersScene = page.panels.some((panel) => isSynagogueListenersScene(panel));
  const hasPentecostCrowdScene = page.panels.some((panel) => isPentecostCrowdScene(panel));
  const hasEphesianRiotScene = page.panels.some((panel) => isEphesianRiotScene(panel));
  const isJerusalemCouncilPage = page.panels.some((panel) => /^Panel 25\./.test(panel.panelNumber));
  const hasPeter = page.panels.some((panel) => /\bpeter\b/i.test(collectVisibleCastText(panel)));
  const hasDiscipleCue = page.panels.some((panel) =>
    /\b(disciple|disciples|apostle|apostles|the twelve)\b/i.test(collectVisibleCastText(panel))
  );

  const sheetIds = unique(matchedEntries.map((entry) => entry.sheetId));
  if (hasSaul && !sheetIds.includes("global-sheet-03")) {
    sheetIds.push("global-sheet-03");
  }
  if (hasJesus || hasDiscipleCue) {
    sheetIds.unshift(earlyActsDiscipleSheetId);
  }
  if (hasJerusalemBelieversScene && !sheetIds.includes("global-group-jerusalem-believers")) {
    sheetIds.push("global-group-jerusalem-believers");
  }
  if (hasSanhedrinCouncilScene && !sheetIds.includes("global-group-sanhedrin")) {
    sheetIds.push("global-group-sanhedrin");
  }
  if (hasSynagogueListenersScene && !sheetIds.includes("global-group-synagogue-listeners")) {
    sheetIds.push("global-group-synagogue-listeners");
  }
  if (hasPentecostCrowdScene && !sheetIds.includes("acts-group-pentecost-crowd")) {
    sheetIds.push("acts-group-pentecost-crowd");
  }
  if (hasEphesianRiotScene && !sheetIds.includes("acts-group-ephesian-riot")) {
    sheetIds.push("acts-group-ephesian-riot");
  }
  if (isJerusalemCouncilPage) {
    ["global-sheet-01", "global-sheet-02", "global-sheet-03", "global-group-jerusalem-believers"].forEach(
      (sheetId) => {
        if (!sheetIds.includes(sheetId)) {
          sheetIds.push(sheetId);
        }
      }
    );
  }

  const referenceSheets = unique(
    sheetIds.map(formatSheetReference).filter((value): value is string => Boolean(value))
  );
  const referenceImagePaths = unique(
    sheetIds
      .map((sheetId) => getCanonSheetById(sheetId)?.workingRelativePath)
      .filter((value): value is string => Boolean(value))
  );

  const characterNotes = unique(
    matchedEntries.map((entry) => `${entry.name}: ${entry.roleNotes}`)
  );
  if (hasSaulConversionScene) {
    characterNotes.push(
      "Saul: From Panel 13.3 onward through the pre-Barnabas years, treat Saul as the same canonical identity as Paul at about 20 years old. Keep Paul's canonical face, blue robe, shoulder satchel, and rolled scrolls, but make him younger, more forceful, and less settled than later missionary Paul."
    );
  } else if (hasSaul) {
    characterNotes.push(
      "Saul: This is the same canonical man as Paul at an earlier life stage. Match Paul's established face closely, especially the receding hairline, beard pattern, mature facial structure, blue robe, shoulder satchel, rolled scrolls, and Hatam/Papuan identity. Do not replace Saul with a generic younger full-haired teacher who no longer reads as canonical Paul."
    );
  }
  if (hasTabithaDorcasScene) {
    characterNotes.push(
      "Tabitha / Dorcas: Keep her in the canonical blue robe with matching head covering as a stable identity marker. Do not swap her into tan, cream, brown, or generic widow garments between panels."
    );
  }
  if (hasCorneliusMessengerArrivalScene) {
    characterNotes.push(
      "Cornelius messenger scene: show Peter with exactly the three visiting men from Cornelius. Cornelius himself is not physically present in this gate conversation."
    );
  }
  if (hasCorneliusScene) {
    characterNotes.push(
      "Cornelius: keep him visually distinct from Peter. Cornelius should have a squarer face, neater shorter beard, firmer military bearing, and cleaner Roman-official grooming. Do not reuse Peter's broader weathered face, curly black-gray hair mass, or thick disciple beard for Cornelius."
    );
  }
  if (matchedEntries.some((entry) => entry.id === "paul") || (hasSaul && !hasSaulConversionScene)) {
    characterNotes.push(
      "Paul: Preserve his canonical blue robe, shoulder satchel, and rolled scrolls as standard recurring identity markers unless the script explicitly requires him to be without them."
    );
  }
  if (matchedEntries.some((entry) => entry.name === "Ananias husband of Sapphira")) {
    characterNotes.push(
      "Ananias husband of Sapphira: keep him distinct from Ananias of Damascus and Ananias the high priest. Preserve the same robe, face, and body identity across adjacent judgment panels so his living and dead appearances clearly read as the same man."
    );
  }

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
  sceneDirectives.push(hatamIdentityAnchor);
  sceneDirectives.push(hatamFacialReferenceAnchor);
  sceneDirectives.push(
    "Keep skin tones firmly in the darker Hatam/Papuan range across the page, including secondary characters and crowds. Avoid washed-out tan, pale olive, pink, or fair complexions unless a specific canon reference requires otherwise."
  );
  sceneDirectives.push(
    "Do not let lighting bleach the characters into lighter-skinned defaults. Even in bright scenes, preserve rich darker Hatam/Papuan complexion and facial identity."
  );
  sceneDirectives.push(
    "Faces should not default to generic biblical, European, or Arabized features. Preserve broader Hatam/Papuan facial identity, hair texture, and nose/jaw/cheek structure from the canon sheets."
  );
  sceneDirectives.push(
    "Do not let Hatam identity collapse into a generic African look. Keep the people specifically Papuan/Hatam in facial structure, hair texture, and overall group resemblance, not just dark-skinned with curly hair."
  );
  sceneDirectives.push(
    "Across crowds and secondary characters, preserve a shared Hatam/Papuan family resemblance. Avoid mixing in faces that read as generic Mediterranean, Ethiopian, African-American, or pan-African stock-image defaults."
  );
  sceneDirectives.push(
    "Keep women, men, children, and elders inside the same Hatam family resemblance. Do not let women or children drift toward a different imported beauty standard with thinner noses, lighter skin, or softer Mediterranean features."
  );
  if (hasPeter) {
    sceneDirectives.push(earlyActsNamedDiscipleAnchorMap.Peter);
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
  if (isJerusalemCouncilPage) {
    sceneDirectives.push(
      "This is the Jerusalem council gathering. Populate the room with the canonical recurring disciple lineup, not a mostly generic crowd."
    );
    sceneDirectives.push(
      "Keep Peter and Paul clearly present on-model, and also include the other canonical disciples from the reference sheets as recognizable figures in the room."
    );
    sceneDirectives.push(
      `Use these additional canonical disciple anchors where visible: ${remainingCanonicalDiscipleLineup.join(" ")}`
    );
    sceneDirectives.push(
      "Do not include Judas Iscariot in the Jerusalem council. Fill the remaining room with random Jerusalem disciples and elders after the canonical recurring figures are accounted for."
    );
    sceneDirectives.push(
      "Do not place any Jesus-like figure in this council room. Jesus is not physically present in the Jerusalem council."
    );
    sceneDirectives.push(
      "Avoid any central white-robed, serene, spotlighted, or visually messianic figure that could be mistaken for Jesus."
    );
    sceneDirectives.push(
      "Paul must be unmistakably identifiable in the room by his canonical receding hairline, blue outer robe, shoulder satchel, and rolled scrolls."
    );
    sceneDirectives.push(
      "Keep the council participants firmly Hatam/Papuan in facial structure, complexion, and hair texture. Do not drift toward generic Middle Eastern, Arabized, or Mediterranean crowd defaults."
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
  if (hasSaulConversionScene) {
    sceneDirectives.push(
      "This is Saul's conversion on the Damascus road. Preserve Jesus and Saul as specific canonical identities, not generic Bible-scene substitutes."
    );
    sceneDirectives.push(
      "Jesus may appear in blazing heavenly glory, but his face, hair, beard, robe colors, expression, and silhouette must stay recognizably identical to the canonical Jesus sheet."
    );
    sceneDirectives.push(
      "Do not redesign Jesus into a softer-featured, lighter-skinned, or different-robed sacred-art figure just because the scene is radiant or supernatural."
    );
    sceneDirectives.push(
      "Saul should read as the same man who later becomes Paul, but at about 20 years old: same canonical blue robe, shoulder satchel, rolled scrolls, receding hairline, beard pattern, and Hatam/Papuan identity, with stronger persecutor intensity and less settled calm than later missionary Paul."
    );
  }
  if (hasTabithaDorcasScene) {
    sceneDirectives.push(
      "Tabitha / Dorcas must keep her canonical blue robe and head covering throughout the page as a continuity anchor."
    );
    sceneDirectives.push(
      "Do not change Tabitha into off-model cream, tan, brown, or miscellaneous widow clothing in one panel and blue clothing in another."
    );
  }
  if (hasCorneliusMessengerArrivalScene) {
    sceneDirectives.push(
      "When Peter meets the men sent by Cornelius, Cornelius himself must not appear physically in the scene unless the script explicitly places him there."
    );
    sceneDirectives.push(
      "Read this as Peter at the gate with three visiting men carrying Cornelius's message, not Peter standing with Cornelius in person."
    );
  }
  if (hasCorneliusScene) {
    sceneDirectives.push(
      "Cornelius must not look like Peter. Preserve a clearly different facial structure, beard shape, posture, grooming, and official presence."
    );
    sceneDirectives.push(
      "Do not solve Cornelius by taking Peter's face and simply adding armor or centurion clothing."
    );
  }
  if (matchedEntries.some((entry) => entry.id === "paul") || (hasSaul && !hasSaulConversionScene)) {
    sceneDirectives.push(
      "When Paul appears, keep his canonical shoulder satchel and rolled scrolls visible as part of his recurring design unless the script explicitly removes them."
    );
    sceneDirectives.push(
      "When Paul appears, his outer robe must remain the canonical blue. Do not recolor Paul into red, burgundy, brown, green, or other substitute robe colors."
    );
  }
  if (page.panels.some((panel) => isPaulCorinthOppositionPanel(panel))) {
    sceneDirectives.push(
      "In Corinth opposition scenes, Paul must be visibly addressing a hostile group of synagogue opponents or public critics, not speaking only to Aquila and Priscilla."
    );
    sceneDirectives.push(
      "If Aquila and Priscilla appear, they should read as supportive coworkers and allies beside Paul, while the rebuke is clearly aimed past them toward the opposing group."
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
        hatamIdentityAnchor,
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
        hatamIdentityAnchor,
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
        hatamIdentityAnchor,
        "Keep the named disciples on-model with canon-level face detail and age cues rather than generic simplified listener faces."
      );
    }

    if (isPostAscensionCrowdSermonPanel(panel)) {
      directives.push(
        "This panel happens after Jesus has ascended. Do not show Jesus physically present in the crowd scene.",
        "Stage the composition as a public sermon: the preacher addresses a substantial crowd with many visible listeners, not a small disciple semicircle.",
        "Make the crowd read clearly as the target audience through eye-lines, body orientation, and layered listener reactions.",
        hatamIdentityAnchor,
        "The crowd must also remain distinctly Hatam/Papuan in complexion and features. Do not let large crowd scenes drift toward lighter generic biblical extras.",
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

    if (isJesusMentionedAsMessageOnly(panel)) {
      directives.push(
        "Jesus is being preached about in this panel, not physically appearing in person. Do not show Jesus in the composition."
      );
    }

    if (isSaulConversionPanel(panel)) {
      directives.push(
        "This panel is part of Saul's conversion scene on the Damascus road.",
        hatamIdentityAnchor,
        jesusCanonicalAnchor,
        "Keep Jesus visibly canonical even inside the heavenly light: same face, same curly black hair, same full beard, same blue outer robe over cream tunic, and the same calm authority as the canon sheet.",
        "Do not let the glow wash Jesus into a pale, generic, or differently proportioned figure.",
        "Saul must read as about-20-year-old Paul in the same canonical design: same blue outer robe, shoulder satchel, rolled scrolls, receding hairline, beard pattern, and facial structure, but more driven, harsher, and less settled than later missionary Paul."
      );

      if (panel.panelNumber === "Panel 16.1") {
        directives.push(
          "Stage the confrontation so Saul is overwhelmed on the ground while Jesus appears in glory as the speaker. The panel should read as divine interruption, not a calm roadside conversation."
        );
      }

      if (panel.panelNumber === "Panel 16.2") {
        directives.push(
          "Keep Saul downcast and shielding his eyes while Jesus gives the command. Emphasize Saul's blindness, shock, and helplessness rather than mutual eye-level dialogue."
        );
      }

      if (panel.panelNumber === "Panel 16.3") {
        directives.push(
          "Do not show Paul as an older apostolic preacher here. This is still Saul immediately after the vision, blind and being led by companions toward Damascus."
        );
      }
    }

    if (isTabithaDorcasPanel(panel)) {
      directives.push(
        "Tabitha / Dorcas must remain on-model to her canon reference: same woman, same recognizable blue robe, same head covering, and same overall face and hair identity across the sequence."
      );

      if (panel.panelNumber === "Panel 18.4") {
        directives.push(
          "Tabitha's lifeless body should still be identifiable by her canonical blue garment, even in the upper-room death scene. Do not replace it with a generic cream burial garment."
        );
        directives.push(
          "If the scene implies she has been washed and laid out, keep the blue robe and head covering visibly present rather than stripping away her continuity colors."
        );
      }

      if (panel.panelNumber === "Panel 18.5") {
        directives.push(
          "When Tabitha sits up alive, preserve the exact same blue garment continuity from the prior panel rather than introducing a new costume."
        );
      }
    }

    if (isCorneliusMessengerArrivalPanel(panel)) {
      directives.push(
        "This is Peter meeting the men sent by Cornelius at the gate.",
        "Peter must be the clearly active speaker for the line 'I am the one you are looking for. What is the reason for your coming?'",
        "Stage Peter so his speaking posture, open hand, face direction, and bubble ownership are unmistakable.",
        "The answering line about Cornelius must belong to one of the visiting messengers, not to Peter.",
        "Show exactly three visiting men in the scene: two servants and one devout soldier / messenger group, as the script describes them coming to Peter.",
        "Do not show Cornelius physically in this panel. He is still at home and is only being described by the messengers.",
        "Do not let a Roman centurion figure in armor dominate this panel unless the script explicitly places one of the three visitors in that role. The scene should read first as three visitors delivering a message to Peter."
      );
    }

    if (isCorneliusPanel(panel) && !isCorneliusMessengerArrivalPanel(panel)) {
      directives.push(
        "Cornelius must read as a distinct recurring character, not as Peter's face reused in different clothes.",
        "Give Cornelius a squarer face, tidier shorter beard, firmer jawline, more formal Roman-official grooming, and disciplined military posture distinct from Peter's broader weathered disciple look."
      );
    }

    if (panel.panelNumber === "Panel 20.1") {
      directives.push(
        "Peter must be the clearly dominant standing speaker when he says, 'So when I was sent for, I came without objection. I ask then why you sent for me.' Do not visually attribute that line to kneeling Cornelius.",
        "Cornelius should speak his own testimony about 'Four days ago, about this hour...' as a speech bubble, not as a detached narration caption.",
        "Cornelius is the kneeling centurion in front of Peter, and the 'Four days ago, about this hour...' bubble must belong to him specifically.",
        "Attach Cornelius's testimony bubble clearly to the kneeling Cornelius with unmistakable bubble tail direction, eye-line, and speaking posture.",
        "Do not assign Cornelius's testimony bubble to a random woman, seated listener, or any background household member.",
        "All other gathered relatives and friends in this panel are listeners only. They should react silently and should not appear to be speaking any of Cornelius's lines.",
        "Stage the gathered Gentile relatives and close friends as a noticeable household audience around Peter and Cornelius so the room does not feel empty or reduced to two figures.",
        earlyActsNamedDiscipleAnchorMap.Peter
      );
    }

    if (panel.panelNumber === "Panel 20.2") {
      directives.push(
        "This is Peter preaching to Cornelius and a gathered Gentile household. Jesus must not appear physically in the room.",
        "Keep Peter clearly older with visibly curly black-gray hair and a thick gray-black beard. Do not repaint Peter as younger or fully black-haired.",
        "The seated listeners must read as full-sized adults in proper perspective, not miniature or child-sized figures beside standing adults.",
        "Compose the room so Peter addresses an attentive household audience with clear eye-lines and realistic body scale among standing and seated figures."
      );
    }

    if (panel.panelNumber === "Panel 20.4") {
      directives.push(
        "The accusation 'You went to uncircumcised men and ate with them.' must be spoken by one of Peter's critics in the Jerusalem crowd, not by Peter.",
        "Do not attach the accusation bubble to Peter. Its tail, pose, and eye-line must clearly point to a skeptical critic facing Peter.",
        "Peter should read as the responding speaker for 'If then God gave the same gift to them...' and must not appear to accuse himself.",
        "Stage the panel as a confrontation that softens into agreement: one critic speaks the accusation, Peter answers, and the broader believers respond with the final repentance line.",
        "Keep Peter visually separated from the accusing speaker so the bubble ownership is unmistakable at a glance."
      );
    }

    if (panel.panelNumber === "Panel 21.1") {
      directives.push(
        "This is the Antioch church forming through scattered believers preaching about Jesus. Jesus must not appear physically in the panel.",
        "Do not turn the central preacher into Jesus or a Jesus-like figure. He should be an ordinary Hatam/Papuan believer, not the canonical Jesus character.",
        "No blue-robed canonical Jesus figure, no messianic spotlighting, and no visual suggestion that Jesus is physically standing among the Antioch crowd.",
        "Stage the scene as several ordinary believers speaking with a diverse Antioch crowd, with shared community energy rather than one oversized sacred central figure."
      );
    }

    if (panel.panelNumber === "Panel 21.2") {
      directives.push(
        "Barnabas and Saul should read as real men standing among a crowd, not as giant figures looming over miniature listeners.",
        "Keep Barnabas and Saul proportionate to the nearby people. Their heads, shoulders, and torsos should be only naturally taller than surrounding adults, not dramatically oversized.",
        "Use perspective carefully so foreground listeners and the standing teachers all read as full-sized adults in the same space.",
        "Barnabas and Saul should teach the gathered church with warmth and authority, but without heroic over-scaling or exaggerated dominance.",
        "Saul here must still read as the canonical Paul identity before the later naming shift: preserve Paul's recognizable receding hairline, beard shape, face structure, and overall Hatam/Papuan look rather than inventing a generic younger full-haired substitute.",
        "Even though the script still names him Saul, keep his canonical Paul design markers visible in this Antioch teaching scene: blue outer robe, shoulder satchel, and rolled scrolls."
      );
    }

    if (panel.panelNumber === "Panel 10.1") {
      directives.push(
        "Jesus must not appear physically in this panel. Do not place a Jesus-like sacred central figure anywhere in the gathering.",
        "This panel should feature Barnabas laying the money at the apostles' feet, not a general believer crowd with random leaders.",
        "Center the apostles as the receiving leaders, especially Peter, James son of Zebedee, and John son of Zebedee.",
        "Do not replace the apostles with an anonymous believer crowd. Peter, James, and John should be the clearest central figures around Barnabas.",
        "Keep the apostles on-model with their canonical clothing colors, facial structure, beard pattern, and age cues."
      );
    }

    if (panel.panelNumber === "Panel 10.2") {
      directives.push(
        "Sapphira must not be present in this panel.",
        "This is Peter confronting Ananias alone before the gathered church after the deception is exposed.",
        "Keep Ananias as the obvious target of Peter's rebuke through body orientation, pointing gesture, and eye-lines.",
        "Do not stage this as Ananias and Sapphira secretly conspiring together. The panel should read as the confrontation with Ananias."
      );
    }

    if (panel.panelNumber === "Panel 10.3") {
      directives.push(
        "Sapphira is present in the foreground, but Ananias should only appear as the dead husband in the background.",
        "Keep Ananias clearly identifiable as the same man from Panel 10.2 by preserving the same robe, face, and body identity.",
        "Do not change Ananias into a different costume after death. His robe in Panel 10.3 must match his robe in Panel 10.2.",
        "Stage Peter questioning Sapphira while the dead Ananias remains visibly present in the background as a continuity anchor.",
        "Do not show any detached feet, empty sandals with visible toes, broken footwear anatomy, or stray foot fragments on the floor.",
        "If Ananias's footwear is visible, it must be worn naturally on his body or be omitted entirely; do not place separated sandals or exposed toes beside an otherwise intact body.",
        "Keep the floor area around Ananias visually clean and anatomically coherent, with no confusing loose footwear or partial foot artifacts."
      );
    }

    if (panel.panelNumber === "Panel 25.1" || panel.panelNumber === "Panel 25.2") {
      directives.push(
        "This Jerusalem council room should visibly include the canonical disciple lineup in the crowd, each keeping his established clothing colors, facial structure, beard pattern, hair, and other identity markers from the reference sheets."
      );
      directives.push("Peter and Paul must both be clearly present on-model in the room.");
      directives.push(
        "Also include Andrew, James son of Zebedee, John son of Zebedee, Philip the Apostle, Bartholomew, Thomas, Matthew, James son of Alphaeus, Thaddaeus / Jude, and Simon the Zealot as recognizable canonical figures where space allows."
      );
      directives.push(
        "After the canonical recurring disciples are represented, the remainder of the people in the room can be random Jerusalem disciples and elders."
      );
      directives.push(
        "Do not turn the council into a room of mostly anonymous duplicates. Even background canonical disciples should remain distinguishable by robe color, age, beard pattern, face shape, and posture."
      );
      directives.push("Do not include Judas Iscariot in this post-resurrection council gathering.");
      directives.push(
        "Jesus must not appear physically in this panel. Do not place any white-robed or visually messianic central figure in the crowd."
      );
      directives.push(
        "Do not let any seated or centered listener read like Jesus through white clothing, long hair, calm sacred emphasis, or symmetrical spotlighting."
      );
      directives.push(
        "Paul must be easy to spot at a glance: receding hairline, blue outer robe, shoulder satchel, and rolled scrolls. Do not hide Paul as a generic background man."
      );
      directives.push(
        "Treat the apostles as intentionally placed named figures, not as loose inspirations. The room should read like a canonical lineup embedded in a larger council gathering."
      );
      directives.push(
        "Keep faces broad, Papuan, and distinctly Hatam in structure and hair texture. Do not narrow features into a more generic Middle Eastern look."
      );
    }

    if (isPaulCorinthOppositionPanel(panel)) {
      directives.push(
        "This is Paul rebuking hostile opponents in Corinth. The line 'Your blood be on your own heads... From now on I will go to the Gentiles' must be directed toward a clearly visible opposing group, not toward Aquila or Priscilla."
      );
      directives.push(
        "Show Paul facing and speaking toward multiple hostile listeners on the far side of the room, synagogue, or threshold so the target of the rebuke is unmistakable."
      );
      directives.push(
        "If Aquila and Priscilla are present, keep them beside or slightly behind Paul as supportive coworkers, concerned listeners, or workshop companions. They must not look like the recipients of his condemnation."
      );
      directives.push(
        "Do not stage Priscilla alone as the only visible listener to Paul's rebuke. The panel needs a visible opposition crowd or critic group receiving the line."
      );
      directives.push(
        "Separate the allies from the opponents through placement, eye-lines, and body language: Aquila and Priscilla with Paul, opponents facing him from the other side."
      );
    }

    if (panel.panelNumber === "Panel 34.1") {
      directives.push(
        "Agabus must be the speaker for the prophecy bubble beginning 'Thus says the Holy Spirit...'."
      );
      directives.push(
        "Stage Agabus as the man who has taken Paul's belt and bound his own feet and hands. The prophecy bubble tail, face direction, and speaking posture must clearly belong to Agabus, not to Paul or a bystander."
      );
      directives.push(
        "Paul should be present as the listener and owner of the belt, reacting to Agabus's acted-out prophecy rather than speaking Agabus's line."
      );
      directives.push(
        "Keep the visual storytelling clear: Agabus performs the prophetic sign-act in the foreground while the gathered believers witness it."
      );
    }

    if (panel.panelNumber === "Panel 34.4") {
      directives.push(
        "The bubble beginning 'What are you about to do? For this man is a Roman citizen.' must be spoken by the centurion to the tribune."
      );
      directives.push(
        "Stage the centurion as the active warning speaker addressing the tribune directly. The bubble tail, eye-line, and speaking posture must clearly belong to the centurion, not to Paul."
      );
      directives.push(
        "Paul is the restrained prisoner asking, 'Is it lawful for you to flog a man who is a Roman citizen and uncondemned?' The centurion then carries that warning to the tribune."
      );
      directives.push(
        "Keep the tribune as the recipient of the centurion's warning, with a readable two-step exchange: Paul to centurion, then centurion to tribune."
      );
    }

    if (
      panel.panelNumber === "Panel 34.3" ||
      panel.panelNumber === "Panel 34.4" ||
      panel.panelNumber === "Panel 34.5"
    ) {
      directives.push(
        "Paul's face must stay tightly on-model to his canonical reference in this panel: receding hairline, mature forehead, established beard shape, recognizable jawline, and the same core facial structure as the canon sheet."
      );
      directives.push(
        "Do not redesign Paul into a broader-haired, younger, rounder-faced, or generic action-hero version just because the scene is dramatic."
      );
      directives.push(
        "Even under stress, arrest, or courtroom intensity, Paul must remain immediately recognizable as the same canonical man from his reference sheet."
      );
    }

    if (panel.panelNumber === "Panel 36.1") {
      directives.push(
        "Do not collapse this panel into only Felix's later dismissal line. Paul's reply before Felix must be visibly present as an active part of the scene."
      );
      directives.push(
        "Stage Paul clearly as the speaking defender before Felix, with a readable speaking posture, hand gesture, and visual emphasis showing that he is giving his reply."
      );
      directives.push(
        "If Felix's line 'Go away for the present...' is also included, keep it secondary and later in the exchange. The panel must still read first as Paul answering the accusations before Felix."
      );
      directives.push(
        "Felix should read as the seated governor listening, and Drusilla may be present, but Paul must not be reduced to a silent standing figure while Felix dominates the dialogue."
      );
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
