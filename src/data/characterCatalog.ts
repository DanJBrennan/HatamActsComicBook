export type CanonScope =
  | "Global"
  | "Acts"
  | "Genesis"
  | "Mark"
  | "Matthew"
  | "Hebrews"
  | "Luke"
  | "John"
  | "Revelation";
export type CanonEntryKind = "individual" | "group";
export type CanonRefinementWave =
  | "first_wave_complete"
  | "second_wave"
  | "third_wave"
  | "backlog";

export interface CanonEntry {
  id: string;
  name: string;
  kind: CanonEntryKind;
  roleNotes: string;
  relatedReferences?: string[];
}

export interface CanonSheet {
  id: string;
  title: string;
  scope: CanonScope;
  filename: string;
  relativePath: string;
  usageNotes: string;
  refinementPriority?: CanonRefinementWave;
  refinementStatus?: string;
  preserveOriginalCanon?: boolean;
  workingReplacement?: {
    filename: string;
    notes?: string;
    relativePath: string;
  };
  entries: CanonEntry[];
}

export interface CanonSheetRecord extends CanonSheet {
  assetSrc: string;
  workingAssetSrc: string;
  workingFilename: string;
  workingRelativePath: string;
}

export interface FlattenedCanonEntry extends CanonEntry {
  sheetId: string;
  sheetTitle: string;
  sheetFilename: string;
  sheetScope: CanonScope;
  relativePath: string;
}

const assetPath = (relativePath: string) => encodeURI(`/${relativePath.replaceAll("\\", "/")}`);

export const getCanonicalSheetAsset = <
  T extends Pick<CanonSheet, "filename" | "relativePath" | "workingReplacement">
>(
  sheet: T
) => ({
  filename: sheet.workingReplacement?.filename ?? sheet.filename,
  relativePath: sheet.workingReplacement?.relativePath ?? sheet.relativePath
});

export const HATAM_TEXT_SAFETY_RULE =
  "Do not invent Hatam Scripture text. Hatam text must come only from approved verified Scripture sources. Leave Hatam text blank or marked pending if it has not been verified.";

export const PROMPT_CONTINUITY_REMINDER =
  "Preserve the established Hatam Bible Comics design for each recurring character: same face, age, hairstyle, body type, clothing colors, robe style, and accessories.";

export const VISUAL_PROMPT_REQUIREMENTS = [
  "Hatam/Papuan comic-book style",
  "clean comic-book illustration",
  "bold black outlines",
  "warm cel-shaded colors",
  "no photorealism",
  "no harsh shadows",
  "no redesigning established characters"
];

export const characterCatalog: CanonSheetRecord[] = [
  {
    id: "global-sheet-01",
    title: "Global Sheet 01 - Jesus and First Disciples",
    scope: "Global",
    filename: "Hatam Jesus, Peter, Andrew, James son of Zebedee, John.png",
    relativePath:
      "assets/characters/Global Character Library/Hatam Jesus, Peter, Andrew, James son of Zebedee, John.png",
    usageNotes: "Core recurring Gospel and Acts figures. These designs are the main continuity anchors.",
    refinementPriority: "third_wave",
    refinementStatus:
      "Reviewed third-wave v2 candidate approved as the preferred working replacement; preserve the original canon sheet and keep Jesus especially stable in future passes.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Hatam Jesus, Peter, Andrew, James son of Zebedee, John v2.png",
      notes: "Approved third-wave working replacement with an intentionally light-touch update to the main continuity anchor sheet.",
      relativePath:
        "assets/characters/Global Character Library/Hatam Jesus, Peter, Andrew, James son of Zebedee, John v2.png"
    },
    entries: [
      {
        id: "jesus",
        name: "Jesus",
        kind: "individual",
        roleNotes:
          "Central visual anchor; blue outer robe over cream tunic; long shoulder-length curly black hair; full beard; calm, compassionate, dignified expression; never redesign his face, hair length, or robe colors.",
        relatedReferences: ["Gospels", "Acts references"]
      },
      {
        id: "peter",
        name: "Peter",
        kind: "individual",
        roleNotes:
          "Older rugged fisherman-apostle with stockier build, weathered face, curly black-gray hair, thick gray-black beard, and rust-brown outer robe with woven sash.",
        relatedReferences: ["Gospels", "Acts"]
      },
      {
        id: "andrew",
        name: "Andrew",
        kind: "individual",
        roleNotes:
          "Approachable disciple with a warm gentler expression, green outer robe over cream tunic, and simpler fisherman-disciple cues.",
        relatedReferences: ["Gospels", "Acts references to the Twelve"]
      },
      {
        id: "james-son-of-zebedee",
        name: "James son of Zebedee",
        kind: "individual",
        roleNotes:
          "Strong adult disciple in green robe with brown wrap, confident bearing, and a distinct angular face; separate him clearly from the other James figures.",
        relatedReferences: ["Gospels", "Acts 12"]
      },
      {
        id: "john-son-of-zebedee",
        name: "John son of Zebedee",
        kind: "individual",
        roleNotes:
          "Younger disciple in blue robe with a softer youthful face, lighter beard, and attentive devoted expression; distinct from John the Baptist and John Mark.",
        relatedReferences: ["Gospels", "Acts"]
      }
    ]
  },
  {
    id: "global-sheet-02",
    title: "Global Sheet 02 - Remaining Disciples",
    scope: "Global",
    filename: "Hatam Philip, Batholomew, Thomas, Matthew.png",
    relativePath:
      "assets/characters/Global Character Library/Hatam Philip, Batholomew, Thomas, Matthew.png",
    usageNotes: "Recurring members of the Twelve who must stay consistent across Gospel and Acts references.",
    refinementPriority: "second_wave",
    refinementStatus:
      "Reviewed second-wave candidate approved as the preferred working replacement; keep the original canon file untouched.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Hatam Philip, Batholomew, Thomas, Matthew v2.png",
      notes: "Approved second-wave working replacement.",
      relativePath:
        "assets/characters/Global Character Library/Hatam Philip, Batholomew, Thomas, Matthew v2.png"
    },
    entries: [
      {
        id: "philip-the-apostle",
        name: "Philip the Apostle",
        kind: "individual",
        roleNotes: "Disciple in tan-gold robe with brown wrap; distinct from Philip the Evangelist.",
        relatedReferences: ["Gospels", "Acts references to the Twelve"]
      },
      {
        id: "bartholomew",
        name: "Bartholomew",
        kind: "individual",
        roleNotes: "Older disciple with rust-red robe and stable serious presence.",
        relatedReferences: ["Gospels", "Acts references to the Twelve"]
      },
      {
        id: "thomas",
        name: "Thomas",
        kind: "individual",
        roleNotes: "Thoughtful disciple in blue robe with brown wrap.",
        relatedReferences: ["Gospels", "Acts references to the Twelve"]
      },
      {
        id: "matthew",
        name: "Matthew",
        kind: "individual",
        roleNotes: "Refined disciple with cream tunic, burgundy robe, and scroll/satchel cues.",
        relatedReferences: ["Gospels", "Acts references to the Twelve"]
      }
    ]
  },
  {
    id: "global-sheet-03",
    title: "Global Sheet 03 - Disciples and Paul",
    scope: "Global",
    filename:
      "Hatam James son of Alphaeus, Thaddaeus, Simon the Zealot, Jusas Iscariot, Paul.png",
    relativePath:
      "assets/characters/Global Character Library/Hatam James son of Alphaeus, Thaddaeus, Simon the Zealot, Jusas Iscariot, Paul.png",
    usageNotes: "Remaining recurring disciples plus Paul. Use precise naming to avoid identity collisions.",
    refinementPriority: "third_wave",
    refinementStatus:
      "Reviewed third-wave v2 candidate approved as the preferred working replacement; preserve the original canon sheet and keep Paul especially stable in future passes.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Hatam James son of Alphaeus, Thaddaeus, Simon the Zealot, Jusas Iscariot, Paul v2.png",
      notes: "Approved third-wave working replacement with Paul intentionally kept very close to canon.",
      relativePath:
        "assets/characters/Global Character Library/Hatam James son of Alphaeus, Thaddaeus, Simon the Zealot, Jusas Iscariot, Paul v2.png"
    },
    entries: [
      {
        id: "james-son-of-alphaeus",
        name: "James son of Alphaeus",
        kind: "individual",
        roleNotes: "Quiet disciple in gray robe; distinct from James son of Zebedee and James brother of Jesus.",
        relatedReferences: ["Gospels", "Acts references to the Twelve"]
      },
      {
        id: "thaddaeus-jude",
        name: "Thaddaeus / Jude",
        kind: "individual",
        roleNotes: "Disciple in burgundy robe with confident secondary-apostle presence.",
        relatedReferences: ["Gospels", "Acts references to the Twelve"]
      },
      {
        id: "simon-the-zealot",
        name: "Simon the Zealot",
        kind: "individual",
        roleNotes: "Older intense disciple with dark robe and serious expression.",
        relatedReferences: ["Gospels", "Acts references to the Twelve"]
      },
      {
        id: "judas-iscariot",
        name: "Judas Iscariot",
        kind: "individual",
        roleNotes: "Guarded disciple in earth tones; use only in pre-betrayal contexts.",
        relatedReferences: ["Gospels", "early Acts background only"]
      },
      {
        id: "paul",
        name: "Paul",
        kind: "individual",
        roleNotes: "Older apostolic figure with receding hairline, beard, blue robe, and scrolls.",
        relatedReferences: ["Acts"]
      }
    ]
  },
  {
    id: "global-sheet-04",
    title: "Global Sheet 04 - Gospel Crossover Figures",
    scope: "Global",
    filename: "Joseph husband of Mary, Herod the Great, Mary of Bethany, Martha of Bethany.png",
    relativePath:
      "assets/characters/Global Character Library/Joseph husband of Mary, Herod the Great, Mary of Bethany, Martha of Bethany.png",
    usageNotes:
      "Cross-book Gospel figures promoted to Global because they recur in more than one Gospel and should stay stable across future Matthew, Luke, and John scenes.",
    entries: [
      {
        id: "joseph-husband-of-mary",
        name: "Joseph husband of Mary",
        kind: "individual",
        roleNotes:
          "Steady protective craftsman figure in humble earth-toned robes with a practical belt or subtle carpenter cue; use for infancy and family-protection scenes.",
        relatedReferences: ["Matthew 1-2", "Luke 1-2"]
      },
      {
        id: "herod-the-great",
        name: "Herod the Great",
        kind: "individual",
        roleNotes:
          "Older dangerous ruler in rich regal robes with gold-trimmed authority cues; distinct from Herod Antipas, Herod Agrippa I, and Agrippa II.",
        relatedReferences: ["Matthew 2", "Luke 1"]
      },
      {
        id: "mary-of-bethany",
        name: "Mary of Bethany",
        kind: "individual",
        roleNotes:
          "Thoughtful devoted woman with modest robe and head covering; distinct from Mary Magdalene and Mary mother of Jesus.",
        relatedReferences: ["Luke 10", "John 11", "John 12"]
      },
      {
        id: "martha-of-bethany",
        name: "Martha of Bethany",
        kind: "individual",
        roleNotes:
          "Practical capable host figure with stronger service and household cues; sisterly resemblance to Mary of Bethany without becoming visually interchangeable.",
        relatedReferences: ["Luke 10", "John 11", "John 12"]
      }
    ]
  },
  {
    id: "global-sheet-05",
    title: "Global Sheet 05 - Epistles Church Figures",
    scope: "Global",
    filename: "Epistles church figures - elder, widow, host, deacon, messenger, teacher.png",
    relativePath:
      "assets/characters/Global Character Library/Epistles church figures - elder, widow, host, deacon, messenger, teacher.png",
    usageNotes:
      "Reusable church-life figures for Romans through Jude, especially house gatherings, teaching, care, and letter-delivery scenes.",
    entries: [
      {
        id: "house-church-elder",
        name: "House-church elder",
        kind: "group",
        roleNotes: "Calm mature spiritual leader archetype for teaching and oversight scenes.",
        relatedReferences: ["Epistles church scenes"]
      },
      {
        id: "faithful-widow",
        name: "Faithful widow",
        kind: "group",
        roleNotes: "Dignified resilient widow archetype for prayer, care, and congregation scenes.",
        relatedReferences: ["Pastoral and congregational scenes"]
      },
      {
        id: "household-host",
        name: "Household host",
        kind: "group",
        roleNotes: "Welcoming practical host archetype for house-church hospitality scenes.",
        relatedReferences: ["Epistles house gatherings"]
      },
      {
        id: "deacon-helper",
        name: "Deacon helper",
        kind: "group",
        roleNotes: "Dependable service-oriented helper archetype with carrying or food-support cues.",
        relatedReferences: ["Epistles service scenes"]
      },
      {
        id: "traveling-messenger",
        name: "Traveling messenger",
        kind: "group",
        roleNotes: "Road-worn faithful courier archetype for letter-carrying and inter-city support scenes.",
        relatedReferences: ["Epistles travel and letter scenes"]
      },
      {
        id: "teaching-overseer",
        name: "Teaching overseer",
        kind: "group",
        roleNotes: "Learned responsible teaching archetype with scroll cues but no elite drift.",
        relatedReferences: ["Epistles teaching and correction scenes"]
      }
    ]
  },
  {
    id: "global-group-jerusalem-believers",
    title: "Acts Group 01 - Jerusalem Believers Prayer Gathering",
    scope: "Global",
    filename: "Jerusalem Believers.png",
    relativePath: "assets/characters/Global Character Library/Jerusalem Believers.png",
    usageNotes: "Reusable early-church prayer and house-gathering archetypes.",
    refinementPriority: "first_wave_complete",
    refinementStatus:
      "Approved first-wave working replacement available; keep the original canon sheet alongside it.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Jerusalem Believers v3.png",
      notes: "Preferred working candidate from first-wave review.",
      relativePath: "assets/characters/Global Character Library/Jerusalem Believers v3.png"
    },
    entries: [
      {
        id: "jerusalem-believers-elder",
        name: "Elder believer",
        kind: "group",
        roleNotes: "Prayer-gathering archetype for upper-room and house-church scenes.",
        relatedReferences: ["Acts 1", "Acts 2", "Acts 4", "Acts 12"]
      },
      {
        id: "jerusalem-believers-young-male-disciple",
        name: "Young male disciple",
        kind: "group",
        roleNotes: "Warm early-believer archetype with travel/disciple cues.",
        relatedReferences: ["Acts 1", "Acts 2", "Acts 4", "Acts 12"]
      },
      {
        id: "jerusalem-believers-believing-woman",
        name: "Believing woman",
        kind: "group",
        roleNotes: "Humble house-gathering archetype for prayer scenes.",
        relatedReferences: ["Acts 1", "Acts 2", "Acts 4", "Acts 12"]
      },
      {
        id: "jerusalem-believers-older-praying-woman",
        name: "Older praying woman",
        kind: "group",
        roleNotes: "Reverent elder prayer archetype.",
        relatedReferences: ["Acts 1", "Acts 2", "Acts 4", "Acts 12"]
      },
      {
        id: "jerusalem-believers-host",
        name: "House-church host",
        kind: "group",
        roleNotes: "Welcoming host figure for communal prayer and meeting scenes.",
        relatedReferences: ["Acts 1", "Acts 2", "Acts 4", "Acts 12"]
      },
      {
        id: "jerusalem-believers-young-female-disciple",
        name: "Young female disciple",
        kind: "group",
        roleNotes: "Young believer archetype for early church community scenes.",
        relatedReferences: ["Acts 1", "Acts 2", "Acts 4", "Acts 12"]
      }
    ]
  },
  {
    id: "global-group-epistles-pressure-care",
    title: "Global Group 07 - Epistles Pressure and Care",
    scope: "Global",
    filename: "Epistles pressure and care - sufferer, caregiver, prisoner escort, doubter, patron, young believer.png",
    relativePath:
      "assets/characters/Global Character Library/Epistles pressure and care - sufferer, caregiver, prisoner escort, doubter, patron, young believer.png",
    usageNotes:
      "Reusable pastoral and endurance archetypes for suffering, care, generosity, and discipleship scenes across the letters.",
    entries: [
      {
        id: "suffering-believer",
        name: "Suffering believer",
        kind: "group",
        roleNotes: "Worn but faithful believer archetype for endurance scenes.",
        relatedReferences: ["Epistles suffering and endurance scenes"]
      },
      {
        id: "caregiver-woman",
        name: "Caregiver woman",
        kind: "group",
        roleNotes: "Practical compassionate caregiver archetype for care and restoration scenes.",
        relatedReferences: ["Epistles care scenes"]
      },
      {
        id: "prisoner-escort-visitor",
        name: "Prisoner escort visitor",
        kind: "group",
        roleNotes: "Supportive believer archetype bringing aid to someone under custody.",
        relatedReferences: ["Prison epistle support scenes"]
      },
      {
        id: "wavering-doubter",
        name: "Wavering doubter",
        kind: "group",
        roleNotes: "Uncertain conflicted believer archetype for warning or restoration scenes.",
        relatedReferences: ["Epistles warning and restoration scenes"]
      },
      {
        id: "patron-supporter",
        name: "Patron supporter",
        kind: "group",
        roleNotes: "Generous established supporter archetype without imported elite styling.",
        relatedReferences: ["Epistles generosity and support scenes"]
      },
      {
        id: "young-believer",
        name: "Young believer",
        kind: "group",
        roleNotes: "Teachable sincere younger believer archetype for discipleship scenes.",
        relatedReferences: ["Epistles discipleship scenes"]
      }
    ]
  },
  {
    id: "global-group-general-epistles-conflict-restoration",
    title: "Global Group 08 - General Epistles Conflict and Restoration",
    scope: "Global",
    filename:
      "General epistles conflict and restoration - false teacher, peacemaker, wealthy oppressor, disciplined elder, straying believer, restored believer.png",
    relativePath:
      "assets/characters/Global Character Library/General epistles conflict and restoration - false teacher, peacemaker, wealthy oppressor, disciplined elder, straying believer, restored believer.png",
    usageNotes:
      "Reusable warning, correction, peacemaking, and restoration archetypes for James, Peter, John, Jude, and similar letter-driven scenes.",
    entries: [
      {
        id: "persuasive-false-teacher",
        name: "Persuasive false teacher",
        kind: "group",
        roleNotes: "Charismatic but concerning warning-scene archetype without fantasy-villain excess.",
        relatedReferences: ["General epistles warning scenes"]
      },
      {
        id: "peacemaking-believer",
        name: "Peacemaking believer",
        kind: "group",
        roleNotes: "Calm bridge-building believer archetype for reconciliation scenes.",
        relatedReferences: ["General epistles reconciliation scenes"]
      },
      {
        id: "wealthy-oppressor",
        name: "Wealthy oppressor",
        kind: "group",
        roleNotes: "Socially powerful hard-hearted archetype for warning and injustice scenes.",
        relatedReferences: ["James warning scenes", "General epistles warning scenes"]
      },
      {
        id: "disciplined-elder",
        name: "Disciplined elder",
        kind: "group",
        roleNotes: "Firm wise elder archetype for correction and boundary-setting scenes.",
        relatedReferences: ["General epistles correction scenes"]
      },
      {
        id: "straying-believer",
        name: "Straying believer",
        kind: "group",
        roleNotes: "Conflicted unsettled believer archetype for rescue and restoration scenes.",
        relatedReferences: ["General epistles restoration scenes"]
      },
      {
        id: "restored-believer",
        name: "Restored believer",
        kind: "group",
        roleNotes: "Humbled hopeful reintegrated believer archetype for repentance and welcome scenes.",
        relatedReferences: ["General epistles restoration scenes"]
      }
    ]
  },
  {
    id: "genesis-sheet-01",
    title: "Genesis Sheet 01 - Primeval Foundations",
    scope: "Genesis",
    filename: "Genesis Sheet 1 - Adam, Eve, Noah.png",
    relativePath:
      "assets/characters/Genesis Character Library/Genesis Sheet 1 - Adam, Eve, Noah.png",
    usageNotes:
      "Core early-Genesis anchors for creation, fall, and flood-era storytelling.",
    entries: [
      {
        id: "adam",
        name: "Adam",
        kind: "individual",
        roleNotes: "Primeval human ancestor with strong earthy dignity and simple early-world clothing treatment.",
        relatedReferences: ["Genesis 1-5"]
      },
      {
        id: "eve",
        name: "Eve",
        kind: "individual",
        roleNotes: "Primeval mother figure with strong Hatam/Papuan identity, dignity, and natural early-world styling.",
        relatedReferences: ["Genesis 1-4"]
      },
      {
        id: "noah",
        name: "Noah",
        kind: "individual",
        roleNotes: "Older resilient patriarch with weathered wisdom and flood-era endurance.",
        relatedReferences: ["Genesis 6-9"]
      }
    ]
  },
  {
    id: "genesis-sheet-02",
    title: "Genesis Sheet 02 - Patriarch Family",
    scope: "Genesis",
    filename: "Genesis Sheet 2 - Abraham, Sarah, Isaac, Rebekah, Jacob, Esau.png",
    relativePath:
      "assets/characters/Genesis Character Library/Genesis Sheet 2 - Abraham, Sarah, Isaac, Rebekah, Jacob, Esau.png",
    usageNotes:
      "Primary patriarch-family anchors for covenant, migration, marriage, and sibling-conflict scenes.",
    entries: [
      {
        id: "abraham",
        name: "Abraham",
        kind: "individual",
        roleNotes: "Mature covenant patriarch with long-travel endurance and steady leadership presence.",
        relatedReferences: ["Genesis 12-25"]
      },
      {
        id: "sarah",
        name: "Sarah",
        kind: "individual",
        roleNotes: "Dignified matriarch with strength, age, and warmth.",
        relatedReferences: ["Genesis 12-23"]
      },
      {
        id: "isaac",
        name: "Isaac",
        kind: "individual",
        roleNotes: "Gentler quieter patriarch with family resemblance to Abraham but distinct identity.",
        relatedReferences: ["Genesis 21-35"]
      },
      {
        id: "rebekah",
        name: "Rebekah",
        kind: "individual",
        roleNotes: "Capable decisive matriarch with clear Hatam/Papuan grace and strength.",
        relatedReferences: ["Genesis 24-27"]
      },
      {
        id: "jacob",
        name: "Jacob",
        kind: "individual",
        roleNotes: "Thoughtful striving patriarch suitable for both youth and later leadership continuity.",
        relatedReferences: ["Genesis 25-50"]
      },
      {
        id: "esau",
        name: "Esau",
        kind: "individual",
        roleNotes: "Rougher outdoors-oriented brother with stronger physical presence than Jacob.",
        relatedReferences: ["Genesis 25-36"]
      }
    ]
  },
  {
    id: "genesis-sheet-03",
    title: "Genesis Sheet 03 - Joseph and Egypt",
    scope: "Genesis",
    filename: "Genesis Sheet 3 - Joseph, Pharaoh, Potiphar, Potiphars wife, Judah, Benjamin.png",
    relativePath:
      "assets/characters/Genesis Character Library/Genesis Sheet 3 - Joseph, Pharaoh, Potiphar, Potiphars wife, Judah, Benjamin.png",
    usageNotes:
      "Later-Genesis anchors for Egypt-court, betrayal, famine, and reconciliation scenes.",
    entries: [
      {
        id: "joseph-son-of-jacob",
        name: "Joseph",
        kind: "individual",
        roleNotes: "Intelligent resilient dreamer-administrator figure suitable for many ages and statuses.",
        relatedReferences: ["Genesis 37-50"]
      },
      {
        id: "genesis-pharaoh",
        name: "Pharaoh",
        kind: "individual",
        roleNotes: "Regal Egyptian ruler filtered through the Hatam comic universe rather than imported movie-Egypt styling.",
        relatedReferences: ["Genesis 41-50"]
      },
      {
        id: "potiphar",
        name: "Potiphar",
        kind: "individual",
        roleNotes: "High-ranking Egyptian official with disciplined authority.",
        relatedReferences: ["Genesis 39"]
      },
      {
        id: "potiphars-wife",
        name: "Potiphar's wife",
        kind: "individual",
        roleNotes: "Wealthy socially powerful woman with dangerous narrative function but no caricature.",
        relatedReferences: ["Genesis 39"]
      },
      {
        id: "judah",
        name: "Judah",
        kind: "individual",
        roleNotes: "Strong older brother with leadership weight and moral complexity.",
        relatedReferences: ["Genesis 37-49"]
      },
      {
        id: "benjamin",
        name: "Benjamin",
        kind: "individual",
        roleNotes: "Younger softer brother clearly belonging to Joseph and Judah's family line.",
        relatedReferences: ["Genesis 35-45"]
      }
    ]
  },
  {
    id: "genesis-group-01",
    title: "Genesis Group 01 - Households, Shepherds, Caravans, and Court",
    scope: "Genesis",
    filename: "Genesis Group 1 - households shepherds caravans and court.png",
    relativePath:
      "assets/characters/Genesis Character Library/Genesis Group 1 - households shepherds caravans and court.png",
    usageNotes:
      "Reusable Genesis support roles for family camps, flocks, trade travel, Egyptian court, and famine scenes.",
    entries: [
      {
        id: "genesis-family-matriarch",
        name: "Family matriarch",
        kind: "group",
        roleNotes: "Strong practical clan-centered elder woman archetype.",
        relatedReferences: ["Genesis family scenes"]
      },
      {
        id: "genesis-shepherd-herdsman",
        name: "Shepherd herdsman",
        kind: "group",
        roleNotes: "Rural durable flock-oriented archetype for patriarch pasture scenes.",
        relatedReferences: ["Genesis shepherd scenes"]
      },
      {
        id: "genesis-household-servant",
        name: "Household servant",
        kind: "group",
        roleNotes: "Dependable camp and household worker archetype.",
        relatedReferences: ["Genesis household scenes"]
      },
      {
        id: "genesis-caravan-trader",
        name: "Caravan trader",
        kind: "group",
        roleNotes: "Long-distance-travel commercial archetype for trade and migration scenes.",
        relatedReferences: ["Genesis caravan scenes"]
      },
      {
        id: "genesis-egyptian-court-attendant",
        name: "Egyptian court attendant",
        kind: "group",
        roleNotes: "Polished formal court archetype for Egyptian administrative scenes.",
        relatedReferences: ["Genesis Egypt scenes"]
      },
      {
        id: "genesis-famine-era-civilian",
        name: "Famine-era civilian",
        kind: "group",
        roleNotes: "Vulnerable ordinary-person archetype for scarcity and grain-distribution scenes.",
        relatedReferences: ["Genesis famine scenes"]
      }
    ]
  },
  {
    id: "genesis-sheet-04",
    title: "Genesis Sheet 04 - Covenant Branches",
    scope: "Genesis",
    filename: "Genesis Sheet 4 - Lot, Hagar, Ishmael, Melchizedek.png",
    relativePath:
      "assets/characters/Genesis Character Library/Genesis Sheet 4 - Lot, Hagar, Ishmael, Melchizedek.png",
    usageNotes:
      "Recurring covenant-branch and wilderness figures for Abraham-adjacent Genesis scenes.",
    entries: [
      {
        id: "lot",
        name: "Lot",
        kind: "individual",
        roleNotes: "Abraham's relative with family resemblance but weaker steadiness and judgment.",
        relatedReferences: ["Genesis 11-19"]
      },
      {
        id: "hagar",
        name: "Hagar",
        kind: "individual",
        roleNotes: "Strong resilient wilderness-survival figure with clear dignity.",
        relatedReferences: ["Genesis 16", "Genesis 21"]
      },
      {
        id: "ishmael",
        name: "Ishmael",
        kind: "individual",
        roleNotes: "Robust wilderness-linked young man with family resemblance to Abraham's line.",
        relatedReferences: ["Genesis 16", "Genesis 21", "Genesis 25"]
      },
      {
        id: "melchizedek",
        name: "Melchizedek",
        kind: "individual",
        roleNotes: "Mysterious priestly king figure with dignified covenant presence.",
        relatedReferences: ["Genesis 14"]
      }
    ]
  },
  {
    id: "genesis-sheet-05",
    title: "Genesis Sheet 05 - Jacob Household",
    scope: "Genesis",
    filename:
      "Genesis Sheet 5 - Rachel, Leah, Laban, Dinah, Tamar, Josephs brothers representative.png",
    relativePath:
      "assets/characters/Genesis Character Library/Genesis Sheet 5 - Rachel, Leah, Laban, Dinah, Tamar, Josephs brothers representative.png",
    usageNotes:
      "Jacob-household and family-conflict anchors for marriage, clan, grief, and reconciliation scenes.",
    entries: [
      {
        id: "rachel",
        name: "Rachel",
        kind: "individual",
        roleNotes: "Beloved emotionally central matriarch figure without imported beauty standards.",
        relatedReferences: ["Genesis 29-35"]
      },
      {
        id: "leah",
        name: "Leah",
        kind: "individual",
        roleNotes: "Strong enduring matriarch with clear sister contrast from Rachel.",
        relatedReferences: ["Genesis 29-49"]
      },
      {
        id: "laban",
        name: "Laban",
        kind: "individual",
        roleNotes: "Older calculating clan-authority figure.",
        relatedReferences: ["Genesis 24", "Genesis 29-31"]
      },
      {
        id: "dinah",
        name: "Dinah",
        kind: "individual",
        roleNotes: "Younger daughter from the Jacob household with clear family resemblance.",
        relatedReferences: ["Genesis 30", "Genesis 34"]
      },
      {
        id: "tamar",
        name: "Tamar",
        kind: "individual",
        roleNotes: "Determined intelligent figure with strong narrative force.",
        relatedReferences: ["Genesis 38"]
      },
      {
        id: "josephs-brothers-representative",
        name: "Joseph's brothers representative",
        kind: "individual",
        roleNotes: "Rougher older brother archetype for Joseph-family conflict scenes.",
        relatedReferences: ["Genesis 37-45"]
      }
    ]
  },
  {
    id: "genesis-group-02",
    title: "Genesis Group 02 - Camps, Wells, and Brotherhood",
    scope: "Genesis",
    filename: "Genesis Group 2 - camps wells and brotherhood.png",
    relativePath:
      "assets/characters/Genesis Character Library/Genesis Group 2 - camps wells and brotherhood.png",
    usageNotes:
      "Reusable Genesis support roles for nomadic camps, well scenes, guarding, mourning, and children in the patriarch stories.",
    entries: [
      {
        id: "genesis-camp-elder",
        name: "Camp elder",
        kind: "group",
        roleNotes: "Experienced practical elder archetype for migration and camp-judgment scenes.",
        relatedReferences: ["Genesis camp scenes"]
      },
      {
        id: "genesis-wellside-woman",
        name: "Wellside woman",
        kind: "group",
        roleNotes: "Water-drawing and meeting-at-the-well archetype distinct from named women.",
        relatedReferences: ["Genesis well scenes"]
      },
      {
        id: "genesis-herd-boy",
        name: "Herd boy",
        kind: "group",
        roleNotes: "Young flock-tending archetype for pastoral family scenes.",
        relatedReferences: ["Genesis shepherd scenes"]
      },
      {
        id: "genesis-clan-guard",
        name: "Clan guard",
        kind: "group",
        roleNotes: "Protective rough travel-risk archetype for camp and caravan scenes.",
        relatedReferences: ["Genesis tension and travel scenes"]
      },
      {
        id: "genesis-grieving-brother",
        name: "Grieving brother",
        kind: "group",
        roleNotes: "Emotionally burdened brother archetype for family-loss and regret scenes.",
        relatedReferences: ["Genesis Joseph-family scenes"]
      },
      {
        id: "genesis-camp-child",
        name: "Camp child",
        kind: "group",
        roleNotes: "Reusable younger-presence archetype for patriarch household scenes.",
        relatedReferences: ["Genesis family scenes"]
      }
    ]
  },
  {
    id: "global-group-roman-soldiers",
    title: "Acts Group 05 - Roman Soldiers Prison Guards",
    scope: "Global",
    filename: "Roman soldiers  centurions  prison guards.png",
    relativePath:
      "assets/characters/Global Character Library/Roman soldiers  centurions  prison guards.png",
    usageNotes: "Reusable Roman authority and prison archetypes across Gospels and Acts.",
    refinementPriority: "backlog",
    refinementStatus:
      "Reviewed backlog v2 candidate approved as the preferred working replacement; preserve the original canon sheet and keep Hatam/Papuan identity visible beneath the Roman costume layer.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Roman soldiers  centurions  prison guards v2.png",
      notes: "Approved backlog working replacement with clearer Hatam/Papuan identity under Roman-role styling.",
      relativePath:
        "assets/characters/Global Character Library/Roman soldiers  centurions  prison guards v2.png"
    },
    entries: [
      {
        id: "roman-centurion-officer",
        name: "Centurion officer",
        kind: "group",
        roleNotes: "Command archetype for Roman officer scenes.",
        relatedReferences: ["Acts 12", "Acts 16", "Acts 21-28", "Gospel Roman scenes"]
      },
      {
        id: "roman-regular-soldier",
        name: "Regular soldier",
        kind: "group",
        roleNotes: "Standard Roman soldier archetype.",
        relatedReferences: ["Acts 12", "Acts 16", "Acts 21-28", "Gospel Roman scenes"]
      },
      {
        id: "roman-escort-soldier",
        name: "Escort soldier",
        kind: "group",
        roleNotes: "Travel and custody escort archetype.",
        relatedReferences: ["Acts 21-28"]
      },
      {
        id: "roman-prison-guard",
        name: "Prison guard",
        kind: "group",
        roleNotes: "Guard archetype with keys and custody cues.",
        relatedReferences: ["Acts 12", "Acts 16"]
      },
      {
        id: "roman-watch-soldier",
        name: "Watch soldier",
        kind: "group",
        roleNotes: "Stationed Roman watch archetype.",
        relatedReferences: ["Acts 21-28", "Passion scenes"]
      },
      {
        id: "roman-young-recruit",
        name: "Young recruit",
        kind: "group",
        roleNotes: "Younger Roman auxiliary archetype.",
        relatedReferences: ["Acts 21-28", "Passion scenes"]
      }
    ]
  },
  {
    id: "global-group-sanhedrin",
    title: "Acts Group 03 - Sanhedrin Temple Council",
    scope: "Global",
    filename: "Sanhedrin  temple council.png",
    relativePath: "assets/characters/Global Character Library/Sanhedrin  temple council.png",
    usageNotes: "Formal religious authority archetypes for trials, disputes, and council scenes.",
    refinementPriority: "first_wave_complete",
    refinementStatus:
      "Approved first-wave working replacement available; preserve the original sheet for comparison and rollback.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Sanhedrin temple council v2.png",
      notes: "Preferred working candidate from first-wave review.",
      relativePath: "assets/characters/Global Character Library/Sanhedrin temple council v2.png"
    },
    entries: [
      {
        id: "sanhedrin-high-council-elder",
        name: "High council elder",
        kind: "group",
        roleNotes: "Senior council authority archetype.",
        relatedReferences: ["Acts 4-5", "Acts 6-7", "Acts 22-23"]
      },
      {
        id: "sanhedrin-senior-priest",
        name: "Senior priest",
        kind: "group",
        roleNotes: "Priestly leadership archetype.",
        relatedReferences: ["Acts 4-5", "Acts 6-7", "Acts 22-23"]
      },
      {
        id: "sanhedrin-law-teacher",
        name: "Law teacher",
        kind: "group",
        roleNotes: "Scripture-law authority archetype.",
        relatedReferences: ["Acts 4-5", "Acts 6-7", "Acts 22-23"]
      },
      {
        id: "sanhedrin-stern-pharisee",
        name: "Stern Pharisee",
        kind: "group",
        roleNotes: "Severe evaluating religious-leader archetype.",
        relatedReferences: ["Acts 4-5", "Acts 6-7", "Acts 22-23"]
      },
      {
        id: "sanhedrin-temple-official",
        name: "Temple official",
        kind: "group",
        roleNotes: "Temple authority archetype for proceedings and arrests.",
        relatedReferences: ["Acts 4-5", "Acts 6-7", "Acts 22-23"]
      },
      {
        id: "sanhedrin-council-scribe",
        name: "Council scribe",
        kind: "group",
        roleNotes: "Council recorder and writing-material archetype.",
        relatedReferences: ["Acts 4-5", "Acts 6-7", "Acts 22-23"]
      }
    ]
  },
  {
    id: "global-group-synagogue-listeners",
    title: "Acts Group 06 - Synagogue Leaders and Listeners",
    scope: "Global",
    filename: "Synagogue leaders and listeners.png",
    relativePath:
      "assets/characters/Global Character Library/Synagogue leaders and listeners.png",
    usageNotes: "Reusable synagogue authority and audience archetypes for teaching and debate scenes.",
    refinementPriority: "first_wave_complete",
    refinementStatus:
      "Approved first-wave working replacement available; keep the original sheet untouched.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Synagogue leaders and listeners v2.png",
      notes: "Preferred working candidate from first-wave review.",
      relativePath: "assets/characters/Global Character Library/Synagogue leaders and listeners v2.png"
    },
    entries: [
      {
        id: "synagogue-elder",
        name: "Synagogue elder",
        kind: "group",
        roleNotes: "Senior synagogue authority archetype.",
        relatedReferences: ["missionary journey synagogue scenes"]
      },
      {
        id: "synagogue-senior-teacher",
        name: "Senior teacher",
        kind: "group",
        roleNotes: "Learned synagogue teaching archetype.",
        relatedReferences: ["missionary journey synagogue scenes"]
      },
      {
        id: "synagogue-law-reader",
        name: "Law reader",
        kind: "group",
        roleNotes: "Reader archetype with scroll cues.",
        relatedReferences: ["missionary journey synagogue scenes"]
      },
      {
        id: "synagogue-thoughtful-listener",
        name: "Thoughtful listener",
        kind: "group",
        roleNotes: "Audience archetype for reflective listening scenes.",
        relatedReferences: ["missionary journey synagogue scenes"]
      },
      {
        id: "synagogue-skeptical-listener",
        name: "Skeptical listener",
        kind: "group",
        roleNotes: "Audience archetype for skeptical responses.",
        relatedReferences: ["missionary journey synagogue scenes"]
      },
      {
        id: "synagogue-attentive-worshiper",
        name: "Attentive worshiper",
        kind: "group",
        roleNotes: "Listening archetype for gathered synagogue scenes.",
        relatedReferences: ["missionary journey synagogue scenes"]
      }
    ]
  },
  {
    id: "global-group-temple-guards",
    title: "Acts Group 04 - Temple Guards and Officers",
    scope: "Global",
    filename: "Temple Guards and Officers.png",
    relativePath: "assets/characters/Global Character Library/Temple Guards and Officers.png",
    usageNotes: "Temple-security archetypes for arrests, temple scenes, and official movement.",
    refinementPriority: "backlog",
    refinementStatus:
      "Reviewed backlog v2 candidate approved as the preferred working replacement; preserve the original canon sheet and keep these officials distinct from apostles, believers, and Roman troops.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Temple Guards and Officers v2.png",
      notes: "Approved backlog working replacement with clearer Hatam/Papuan identity under temple-official styling.",
      relativePath:
        "assets/characters/Global Character Library/Temple Guards and Officers v2.png"
    },
    entries: [
      {
        id: "temple-captain",
        name: "Temple captain",
        kind: "group",
        roleNotes: "Senior temple-security archetype.",
        relatedReferences: ["apostle arrests", "courtroom scenes", "temple scenes"]
      },
      {
        id: "temple-senior-officer",
        name: "Senior officer",
        kind: "group",
        roleNotes: "Higher-ranking temple officer archetype.",
        relatedReferences: ["apostle arrests", "courtroom scenes", "temple scenes"]
      },
      {
        id: "temple-staff-guard",
        name: "Staff guard",
        kind: "group",
        roleNotes: "Temple guard archetype with staff cues.",
        relatedReferences: ["apostle arrests", "courtroom scenes", "temple scenes"]
      },
      {
        id: "temple-gate-guard",
        name: "Gate guard",
        kind: "group",
        roleNotes: "Entry-point temple security archetype.",
        relatedReferences: ["apostle arrests", "courtroom scenes", "temple scenes"]
      },
      {
        id: "temple-arresting-guard",
        name: "Arresting guard",
        kind: "group",
        roleNotes: "Temple-security arrest archetype.",
        relatedReferences: ["apostle arrests", "courtroom scenes", "temple scenes"]
      },
      {
        id: "temple-young-officer",
        name: "Young temple officer",
        kind: "group",
        roleNotes: "Younger temple-security archetype.",
        relatedReferences: ["apostle arrests", "courtroom scenes", "temple scenes"]
      }
    ]
  },
  {
    id: "acts-sheet-01",
    title: "Acts Sheet 01 - Early Church Turning Point",
    scope: "Acts",
    filename: "Mary mother of Jesus Mathias Stehen Philip the Evang Ethiopian.png",
    relativePath:
      "assets/characters/Acts Character Library/Mary mother of Jesus Mathias Stehen Philip the Evang Ethiopian.png",
    usageNotes: "Early Acts canonical individuals, including Mary mother of Jesus and early-church mission figures.",
    entries: [
      {
        id: "mary-mother-of-jesus",
        name: "Mary mother of Jesus",
        kind: "individual",
        roleNotes: "Mature woman in blue and cream with head covering; prayerful and dignified.",
        relatedReferences: ["Gospels", "Acts 1"]
      },
      {
        id: "matthias",
        name: "Matthias",
        kind: "individual",
        roleNotes: "Humble believer chosen to replace Judas.",
        relatedReferences: ["Acts 1"]
      },
      {
        id: "stephen",
        name: "Stephen",
        kind: "individual",
        roleNotes: "Faithful servant in green and cream with courageous expression.",
        relatedReferences: ["Acts 6-7"]
      },
      {
        id: "philip-the-evangelist",
        name: "Philip the Evangelist",
        kind: "individual",
        roleNotes: "Missionary figure with satchel; distinct from Philip the Apostle.",
        relatedReferences: ["Acts 6", "Acts 8", "Acts 21"]
      },
      {
        id: "ethiopian-official",
        name: "Ethiopian official",
        kind: "individual",
        roleNotes: "Dignified official with scroll and searching expression.",
        relatedReferences: ["Acts 8"]
      }
    ]
  },
  {
    id: "acts-sheet-02",
    title: "Acts Sheet 02 - Paul Mission Team",
    scope: "Acts",
    filename: "Barnabas, Silas, Timothy, John Mark, and Luke.png",
    relativePath:
      "assets/characters/Acts Character Library/Barnabas, Silas, Timothy, John Mark, and Luke.png",
    usageNotes: "Paul mission-team continuity references.",
    refinementPriority: "second_wave",
    refinementStatus:
      "Reviewed second-wave candidate approved as the preferred working replacement; keep the original canon file untouched.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Barnabas, Silas, Timothy, John Mark, and Luke v2.png",
      notes: "Approved second-wave working replacement.",
      relativePath:
        "assets/characters/Acts Character Library/Barnabas, Silas, Timothy, John Mark, and Luke v2.png"
    },
    entries: [
      {
        id: "barnabas",
        name: "Barnabas",
        kind: "individual",
        roleNotes: "Older encouraging companion with warm, trustworthy presence.",
        relatedReferences: ["Acts 4", "Acts 9", "Acts 11-15"]
      },
      {
        id: "silas",
        name: "Silas",
        kind: "individual",
        roleNotes: "Serious durable missionary companion.",
        relatedReferences: ["Acts 15-18"]
      },
      {
        id: "timothy",
        name: "Timothy",
        kind: "individual",
        roleNotes: "Younger devoted companion in green and cream.",
        relatedReferences: ["Acts 16 onward"]
      },
      {
        id: "john-mark",
        name: "John Mark",
        kind: "individual",
        roleNotes: "Young adult with travel satchel; distinct from John son of Zebedee and John the Baptist.",
        relatedReferences: ["Acts 12-15"]
      },
      {
        id: "luke",
        name: "Luke",
        kind: "individual",
        roleNotes: "Thoughtful companion and recorder with scrolls or satchel.",
        relatedReferences: ["Acts", "Gospel of Luke project if visualized"]
      }
    ]
  },
  {
    id: "acts-sheet-03",
    title: "Acts Sheet 03 - Key Converts and Helpers",
    scope: "Acts",
    filename: "Ananias, Cornelius, Lydia, Philippian jailer, Priscilla, Aquila.png",
    relativePath:
      "assets/characters/Acts Character Library/Ananias, Cornelius, Lydia, Philippian jailer, Priscilla, Aquila.png",
    usageNotes: "Acts converts, hosts, and helpers. Use exact identities for Ananias and Roman figures.",
    refinementPriority: "second_wave",
    refinementStatus:
      "Reviewed second-wave candidate approved as the preferred working replacement; keep the original canon file untouched.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Ananias, Cornelius, Lydia, Philippian jailer, Priscilla, Aquila v2.png",
      notes: "Approved second-wave working replacement.",
      relativePath:
        "assets/characters/Acts Character Library/Ananias, Cornelius, Lydia, Philippian jailer, Priscilla, Aquila v2.png"
    },
    entries: [
      {
        id: "ananias-of-damascus",
        name: "Ananias of Damascus",
        kind: "individual",
        roleNotes: "Older faithful man in tan robe; distinct from the other two Ananias figures.",
        relatedReferences: ["Acts 9"]
      },
      {
        id: "cornelius",
        name: "Cornelius",
        kind: "individual",
        roleNotes:
          "Roman centurion adapted to the Hatam world; noble and devout, with a disciplined official bearing, squarer face, shorter neater beard, firmer jawline, and more military-groomed appearance than Peter. Do not make Cornelius look like Peter in armor.",
        relatedReferences: ["Acts 10"]
      },
      {
        id: "lydia",
        name: "Lydia",
        kind: "individual",
        roleNotes: "Woman of means in purple tones; composed and hospitable.",
        relatedReferences: ["Acts 16"]
      },
      {
        id: "philippian-jailer",
        name: "Philippian jailer",
        kind: "individual",
        roleNotes: "Strong guard figure with keys and stern-to-softened conversion arc.",
        relatedReferences: ["Acts 16"]
      },
      {
        id: "priscilla",
        name: "Priscilla",
        kind: "individual",
        roleNotes: "Gracious intelligent teacher and host in teal-blue robes.",
        relatedReferences: ["Acts 18"]
      },
      {
        id: "aquila",
        name: "Aquila",
        kind: "individual",
        roleNotes: "Worker-traveler companion and partner to Priscilla.",
        relatedReferences: ["Acts 18"]
      }
    ]
  },
  {
    id: "acts-sheet-04",
    title: "Acts Sheet 04 - Officials and Opposition",
    scope: "Acts",
    filename: "Gamaliel, Herod Agrippa I, Demetrius, Claudius Lysias, Felix, Festus.png",
    relativePath:
      "assets/characters/Acts Character Library/Gamaliel, Herod Agrippa I, Demetrius, Claudius Lysias, Felix, Festus.png",
    usageNotes: "Acts officials, rulers, and opposition figures.",
    refinementPriority: "second_wave",
    refinementStatus:
      "Reviewed second-wave v3 candidate approved as the preferred working replacement; keep the original canon file untouched.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Gamaliel, Herod Agrippa I, Demetrius, Claudius Lysias, Felix, Festus v3.png",
      notes: "Approved second-wave working replacement after the v2 pass remained too Roman-coded.",
      relativePath:
        "assets/characters/Acts Character Library/Gamaliel, Herod Agrippa I, Demetrius, Claudius Lysias, Felix, Festus v3.png"
    },
    entries: [
      {
        id: "gamaliel",
        name: "Gamaliel",
        kind: "individual",
        roleNotes: "Older respected teacher with calm wise bearing.",
        relatedReferences: ["Acts 5"]
      },
      {
        id: "herod-agrippa-i",
        name: "Herod Agrippa I",
        kind: "individual",
        roleNotes: "Regal proud ruler; distinct from Herod Antipas and Agrippa II.",
        relatedReferences: ["Acts 12"]
      },
      {
        id: "demetrius",
        name: "Demetrius",
        kind: "individual",
        roleNotes: "Sturdy silversmith with craftsman cues and intense expression.",
        relatedReferences: ["Acts 19"]
      },
      {
        id: "claudius-lysias",
        name: "Claudius Lysias",
        kind: "individual",
        roleNotes: "Roman commander with strong military authority cues.",
        relatedReferences: ["Acts 21-23"]
      },
      {
        id: "felix",
        name: "Felix",
        kind: "individual",
        roleNotes: "Polished Roman governor with calculating expression.",
        relatedReferences: ["Acts 23-24"]
      },
      {
        id: "festus",
        name: "Festus",
        kind: "individual",
        roleNotes: "Mature Roman governor with skeptical administrative presence.",
        relatedReferences: ["Acts 25-26"]
      }
    ]
  },
  {
    id: "acts-sheet-05",
    title: "Acts Sheet 05 - Jerusalem and Early Church",
    scope: "Acts",
    filename: "Ananias, Sapphira, James brother of Jesus, TabithaDorcas, Aeneas, Agabus.png",
    relativePath:
      "assets/characters/Acts Character Library/Ananias, Sapphira, James brother of Jesus, TabithaDorcas, Aeneas, Agabus.png",
    usageNotes: "Early-church Jerusalem and miracle-story figures.",
    refinementPriority: "backlog",
    refinementStatus:
      "Reviewed backlog v2 candidate approved as the preferred working replacement; preserve the original canon sheet and keep the six named identities clearly separated.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Ananias, Sapphira, James brother of Jesus, TabithaDorcas, Aeneas, Agabus v2.png",
      notes: "Approved backlog working replacement with stronger Hatam/Papuan unity while keeping each named figure distinct.",
      relativePath:
        "assets/characters/Acts Character Library/Ananias, Sapphira, James brother of Jesus, TabithaDorcas, Aeneas, Agabus v2.png"
    },
    entries: [
      {
        id: "ananias-husband-of-sapphira",
        name: "Ananias husband of Sapphira",
        kind: "individual",
        roleNotes: "Acts 5 Ananias; distinct from Ananias of Damascus and Ananias the high priest.",
        relatedReferences: ["Acts 5"]
      },
      {
        id: "sapphira",
        name: "Sapphira",
        kind: "individual",
        roleNotes: "Purple-robed Acts 5 figure with composed but uneasy expression.",
        relatedReferences: ["Acts 5"]
      },
      {
        id: "james-brother-of-jesus",
        name: "James brother of Jesus",
        kind: "individual",
        roleNotes: "Mature church leader; distinct from the other James figures.",
        relatedReferences: ["Acts 12", "Acts 15", "Acts 21"]
      },
      {
        id: "tabitha-dorcas",
        name: "Tabitha / Dorcas",
        kind: "individual",
        roleNotes: "Faithful service-oriented woman with blue robe and head covering.",
        relatedReferences: ["Acts 9"]
      },
      {
        id: "aeneas",
        name: "Aeneas",
        kind: "individual",
        roleNotes: "Healed man with blue-toned robe and recovering expression.",
        relatedReferences: ["Acts 9"]
      },
      {
        id: "agabus",
        name: "Agabus",
        kind: "individual",
        roleNotes: "Prophetic elder with staff and serious presence.",
        relatedReferences: ["Acts 11", "Acts 21"]
      }
    ]
  },
  {
    id: "acts-sheet-06",
    title: "Acts Sheet 06 - Samaria Cyprus Athens Corinth",
    scope: "Acts",
    filename: "Simon the Sorcerer, Elymas  Bar-Jesus, Sergius Paulus, Apollos, Dionysius, Damaris..png",
    relativePath:
      "assets/characters/Acts Character Library/Simon the Sorcerer, Elymas  Bar-Jesus, Sergius Paulus, Apollos, Dionysius, Damaris..png",
    usageNotes: "Acts mission-route individuals from Samaria through Athens and Corinth.",
    refinementPriority: "backlog",
    refinementStatus:
      "Reviewed backlog v2 candidate approved as the preferred working replacement; preserve the original canon sheet and keep the mixed narrative roles clearly distinct.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename:
        "Simon the Sorcerer, Elymas  Bar-Jesus, Sergius Paulus, Apollos, Dionysius, Damaris.. v2.png",
      notes: "Approved backlog working replacement with stronger Hatam continuity while preserving each figure's story role.",
      relativePath:
        "assets/characters/Acts Character Library/Simon the Sorcerer, Elymas  Bar-Jesus, Sergius Paulus, Apollos, Dionysius, Damaris.. v2.png"
    },
    entries: [
      {
        id: "simon-the-sorcerer",
        name: "Simon the Sorcerer",
        kind: "individual",
        roleNotes: "Charismatic ambiguous figure with ornate purple and mystical cues.",
        relatedReferences: ["Acts 8"]
      },
      {
        id: "elymas-bar-jesus",
        name: "Elymas / Bar-Jesus",
        kind: "individual",
        roleNotes: "Intense oppositional adviser-sorcerer figure.",
        relatedReferences: ["Acts 13"]
      },
      {
        id: "sergius-paulus",
        name: "Sergius Paulus",
        kind: "individual",
        roleNotes: "Dignified Roman proconsul with composed official bearing.",
        relatedReferences: ["Acts 13"]
      },
      {
        id: "apollos",
        name: "Apollos",
        kind: "individual",
        roleNotes: "Eloquent learned teacher with scroll cues.",
        relatedReferences: ["Acts 18"]
      },
      {
        id: "dionysius",
        name: "Dionysius",
        kind: "individual",
        roleNotes: "Thoughtful Athenian convert with scholarly bearing.",
        relatedReferences: ["Acts 17"]
      },
      {
        id: "damaris",
        name: "Damaris",
        kind: "individual",
        roleNotes: "Graceful thoughtful female convert.",
        relatedReferences: ["Acts 17"]
      }
    ]
  },
  {
    id: "acts-sheet-07",
    title: "Acts Sheet 07 - Ephesus and Paul Companions",
    scope: "Acts",
    filename:
      "Tyrannus, Sceva, one “Seven Sons of Sceva” representative, Gaius, Aristarchus, Trophimus.png",
    relativePath:
      "assets/characters/Acts Character Library/Tyrannus, Sceva, one \u201cSeven Sons of Sceva\u201d representative, Gaius, Aristarchus, Trophimus.png",
    usageNotes: "Ephesus-era figures and Paul companions.",
    refinementPriority: "backlog",
    refinementStatus:
      "Reviewed backlog v2 candidate approved as the preferred working replacement; preserve the original canon sheet and keep the mixed utility roles clearly distinct.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename:
        "Tyrannus, Sceva, one “Seven Sons of Sceva” representative, Gaius, Aristarchus, Trophimus v2.png",
      notes: "Approved backlog working replacement with stronger Hatam continuity while preserving clear role separation.",
      relativePath:
        "assets/characters/Acts Character Library/Tyrannus, Sceva, one \u201cSeven Sons of Sceva\u201d representative, Gaius, Aristarchus, Trophimus v2.png"
    },
    entries: [
      {
        id: "tyrannus",
        name: "Tyrannus",
        kind: "individual",
        roleNotes: "Teacher or hall-owner with formal learned bearing.",
        relatedReferences: ["Acts 19"]
      },
      {
        id: "sceva",
        name: "Sceva",
        kind: "individual",
        roleNotes: "Older religious figure with ornate robe or headpiece.",
        relatedReferences: ["Acts 19"]
      },
      {
        id: "seven-sons-of-sceva-representative",
        name: "Seven Sons of Sceva representative",
        kind: "individual",
        roleNotes: "Younger representative figure for the group of sons.",
        relatedReferences: ["Acts 19"]
      },
      {
        id: "gaius",
        name: "Gaius",
        kind: "individual",
        roleNotes: "Paul companion with travel bag and alert expression.",
        relatedReferences: ["Acts 19"]
      },
      {
        id: "aristarchus",
        name: "Aristarchus",
        kind: "individual",
        roleNotes: "Resolute traveling companion in reddish robe.",
        relatedReferences: ["Acts 19", "Acts 27"]
      },
      {
        id: "trophimus",
        name: "Trophimus",
        kind: "individual",
        roleNotes: "Younger companion with staff or strap and attentive expression.",
        relatedReferences: ["Acts 20-21"]
      }
    ]
  },
  {
    id: "acts-sheet-08",
    title: "Acts Sheet 08 - Paul Trials and Journey to Rome",
    scope: "Acts",
    filename:
      "Ananias the high priest, Tertullus, Drusilla, Agrippa II, Bernice, Julius the centurion, Publius.png",
    relativePath:
      "assets/characters/Acts Character Library/Ananias the high priest, Tertullus, Drusilla, Agrippa II, Bernice, Julius the centurion, Publius.png",
    usageNotes: "Late-Acts trial and journey figures. Reuse exact identities for rulers and Roman officers.",
    refinementPriority: "backlog",
    refinementStatus:
      "Reviewed backlog v2 candidate approved as the preferred working replacement; preserve the original canon sheet and keep elite differentiation inside the Hatam visual universe.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename:
        "Ananias the high priest, Tertullus, Drusilla, Agrippa II, Bernice, Julius the centurion, Publius v2.png",
      notes: "Approved backlog working replacement that keeps elites, legal figures, and Julius distinct without drifting into imported prestige styling.",
      relativePath:
        "assets/characters/Acts Character Library/Ananias the high priest, Tertullus, Drusilla, Agrippa II, Bernice, Julius the centurion, Publius v2.png"
    },
    entries: [
      {
        id: "ananias-the-high-priest",
        name: "Ananias the high priest",
        kind: "individual",
        roleNotes: "Formal high priest figure; distinct from the other two Ananias figures.",
        relatedReferences: ["Acts 23-24"]
      },
      {
        id: "tertullus",
        name: "Tertullus",
        kind: "individual",
        roleNotes: "Lawyer-orator with scroll and prosecutorial presence.",
        relatedReferences: ["Acts 24"]
      },
      {
        id: "drusilla",
        name: "Drusilla",
        kind: "individual",
        roleNotes: "Elegant formal observer with head covering.",
        relatedReferences: ["Acts 24"]
      },
      {
        id: "agrippa-ii",
        name: "Agrippa II",
        kind: "individual",
        roleNotes: "Regal ruler; distinct from Herod Agrippa I and Herod Antipas.",
        relatedReferences: ["Acts 25-26"]
      },
      {
        id: "bernice",
        name: "Bernice",
        kind: "individual",
        roleNotes: "Regal watchful figure in ornate robes.",
        relatedReferences: ["Acts 25-26"]
      },
      {
        id: "julius-the-centurion",
        name: "Julius the Centurion",
        kind: "individual",
        roleNotes: "Disciplined Roman centurion capable of practical kindness.",
        relatedReferences: ["Acts 27"]
      },
      {
        id: "publius",
        name: "Publius",
        kind: "individual",
        roleNotes: "Older island official with hospitable dignified presence.",
        relatedReferences: ["Acts 28"]
      }
    ]
  },
  {
    id: "acts-group-pentecost-crowd",
    title: "Acts Group 02 - Pentecost Crowd",
    scope: "Acts",
    filename: "Pentecost crowd from many nations.png",
    relativePath:
      "assets/characters/Acts Character Library/Pentecost crowd from many nations.png",
    usageNotes: "Pilgrim and festival audience archetypes for Pentecost scenes.",
    refinementPriority: "first_wave_complete",
    refinementStatus:
      "Approved first-wave working replacement available; retain the original crowd sheet for comparison.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Pentecost crowd from many nations v3.png",
      notes: "Preferred working candidate from first-wave review.",
      relativePath: "assets/characters/Acts Character Library/Pentecost crowd from many nations v3.png"
    },
    entries: [
      {
        id: "pentecost-elder-pilgrim",
        name: "Elder pilgrim",
        kind: "group",
        roleNotes: "Traveling elder archetype for Pentecost scenes.",
        relatedReferences: ["Acts 2"]
      },
      {
        id: "pentecost-traveling-woman",
        name: "Traveling woman",
        kind: "group",
        roleNotes: "Pilgrim traveler archetype for festival crowds.",
        relatedReferences: ["Acts 2"]
      },
      {
        id: "pentecost-astonished-listener",
        name: "Astonished listener",
        kind: "group",
        roleNotes: "Wonder-struck crowd archetype.",
        relatedReferences: ["Acts 2"]
      },
      {
        id: "pentecost-curious-young-pilgrim",
        name: "Curious young pilgrim",
        kind: "group",
        roleNotes: "Younger curious audience archetype.",
        relatedReferences: ["Acts 2"]
      },
      {
        id: "pentecost-confused-elder",
        name: "Confused elder",
        kind: "group",
        roleNotes: "Confused reaction archetype for multilingual Pentecost scenes.",
        relatedReferences: ["Acts 2"]
      },
      {
        id: "pentecost-visiting-merchant",
        name: "Visiting merchant",
        kind: "group",
        roleNotes: "Traveling merchant archetype for many-nations crowd scenes.",
        relatedReferences: ["Acts 2"]
      }
    ]
  },
  {
    id: "acts-group-ephesian-riot",
    title: "Acts Group 07 - Ephesian Craftsmen Riot Crowd",
    scope: "Acts",
    filename: "Ephesian craftsmen  riot crowd.png",
    relativePath:
      "assets/characters/Acts Character Library/Ephesian craftsmen  riot crowd.png",
    usageNotes: "Craftsmen and riot-energy archetypes for Ephesus scenes.",
    refinementPriority: "first_wave_complete",
    refinementStatus:
      "Approved first-wave working replacement available; keep the original riot crowd sheet untouched.",
    preserveOriginalCanon: true,
    workingReplacement: {
      filename: "Ephesian craftsmen riot crowd v2.png",
      notes: "Preferred working candidate from first-wave review.",
      relativePath: "assets/characters/Acts Character Library/Ephesian craftsmen riot crowd v2.png"
    },
    entries: [
      {
        id: "ephesian-master-silversmith",
        name: "Master silversmith",
        kind: "group",
        roleNotes: "Lead craft-worker archetype with metalworking cues.",
        relatedReferences: ["Acts 19"]
      },
      {
        id: "ephesian-angry-craftsman",
        name: "Angry craftsman",
        kind: "group",
        roleNotes: "Crowd-energy craftsman archetype.",
        relatedReferences: ["Acts 19"]
      },
      {
        id: "ephesian-workshop-metalworker",
        name: "Workshop metalworker",
        kind: "group",
        roleNotes: "Muscular work-belt artisan archetype.",
        relatedReferences: ["Acts 19"]
      },
      {
        id: "ephesian-riot-agitator",
        name: "Riot agitator",
        kind: "group",
        roleNotes: "Shouting crowd-instigator archetype.",
        relatedReferences: ["Acts 19"]
      },
      {
        id: "ephesian-apprentice-artisan",
        name: "Apprentice artisan",
        kind: "group",
        roleNotes: "Younger workshop archetype.",
        relatedReferences: ["Acts 19"]
      },
      {
        id: "ephesian-shouting-crowd-member",
        name: "Shouting crowd member",
        kind: "group",
        roleNotes: "General riot-crowd archetype.",
        relatedReferences: ["Acts 19"]
      }
    ]
  },
  {
    id: "acts-group-sailors-prisoners",
    title: "Acts Group 08 - Sailors Prisoners Ship Passengers",
    scope: "Acts",
    filename: "Sailors, prisoners, and ship passengers.png",
    relativePath:
      "assets/characters/Acts Character Library/Sailors, prisoners, and ship passengers.png",
    usageNotes: "Travel and shipwreck archetypes for the Rome-journey section.",
    entries: [
      {
        id: "ship-captain",
        name: "Ship captain",
        kind: "group",
        roleNotes: "Command archetype for seafaring scenes.",
        relatedReferences: ["Acts 27"]
      },
      {
        id: "rough-sailor",
        name: "Rough sailor",
        kind: "group",
        roleNotes: "Working sailor archetype with rope cues.",
        relatedReferences: ["Acts 27"]
      },
      {
        id: "bound-prisoner",
        name: "Bound prisoner",
        kind: "group",
        roleNotes: "Custody archetype for ship transport scenes.",
        relatedReferences: ["Acts 27"]
      },
      {
        id: "merchant-passenger",
        name: "Merchant passenger",
        kind: "group",
        roleNotes: "Passenger archetype for shipboard crowd scenes.",
        relatedReferences: ["Acts 27"]
      },
      {
        id: "storm-tossed-traveler",
        name: "Storm-tossed traveler",
        kind: "group",
        roleNotes: "Anxious sea-travel archetype.",
        relatedReferences: ["Acts 27"]
      },
      {
        id: "deckhand",
        name: "Deckhand",
        kind: "group",
        roleNotes: "Younger worker archetype for shipboard labor.",
        relatedReferences: ["Acts 27"]
      }
    ]
  },
  {
    id: "acts-group-maltese-villagers",
    title: "Acts Group 09 - Maltese Villagers",
    scope: "Acts",
    filename: "Maltese villagers.png",
    relativePath: "assets/characters/Acts Character Library/Maltese villagers.png",
    usageNotes: "Warm island-host community archetypes for Malta scenes.",
    entries: [
      {
        id: "maltese-village-elder",
        name: "Village elder",
        kind: "group",
        roleNotes: "Local elder archetype for hospitable village scenes.",
        relatedReferences: ["Acts 28"]
      },
      {
        id: "maltese-hospitable-woman",
        name: "Hospitable woman",
        kind: "group",
        roleNotes: "Warm receiving archetype.",
        relatedReferences: ["Acts 28"]
      },
      {
        id: "maltese-young-islander",
        name: "Young islander",
        kind: "group",
        roleNotes: "Younger village archetype.",
        relatedReferences: ["Acts 28"]
      },
      {
        id: "maltese-rural-fisherman",
        name: "Rural fisherman",
        kind: "group",
        roleNotes: "Island worker archetype.",
        relatedReferences: ["Acts 28"]
      },
      {
        id: "maltese-village-mother",
        name: "Village mother",
        kind: "group",
        roleNotes: "Family-community archetype.",
        relatedReferences: ["Acts 28"]
      },
      {
        id: "maltese-island-host",
        name: "Island host",
        kind: "group",
        roleNotes: "Welcoming local host archetype.",
        relatedReferences: ["Acts 28"]
      }
    ]
  },
  {
    id: "mark-sheet-01",
    title: "Mark Sheet 01 - Key Gospel Figures",
    scope: "Mark",
    filename:
      "Mark Sheet 1 - John the Baptist, Mary Magdalene, Jairus, Bartimaeus, Herod Antipas, Pilate.png",
    relativePath:
      "assets/characters/Mark Character Library/Mark Sheet 1 - John the Baptist, Mary Magdalene, Jairus, Bartimaeus, Herod Antipas, Pilate.png",
    usageNotes: "Major recurring Mark/Gospel-specific individuals. Keep them distinct from similar names in Acts and the disciple library.",
    entries: [
      {
        id: "john-the-baptist",
        name: "John the Baptist",
        kind: "individual",
        roleNotes: "Wild prophetic wilderness figure; distinct from John son of Zebedee and John Mark.",
        relatedReferences: ["Mark", "Matthew", "Luke", "John"]
      },
      {
        id: "mary-magdalene",
        name: "Mary Magdalene",
        kind: "individual",
        roleNotes: "Dignified devoted woman follower with modest robe and head covering.",
        relatedReferences: ["Mark", "Matthew", "Luke", "John"]
      },
      {
        id: "jairus",
        name: "Jairus",
        kind: "individual",
        roleNotes: "Synagogue leader with formal robe and anxious dignity.",
        relatedReferences: ["Mark 5"]
      },
      {
        id: "bartimaeus",
        name: "Bartimaeus",
        kind: "individual",
        roleNotes: "Blind beggar with staff and hopeful pleading expression.",
        relatedReferences: ["Mark 10"]
      },
      {
        id: "herod-antipas",
        name: "Herod Antipas",
        kind: "individual",
        roleNotes: "Regal calculating ruler; distinct from Agrippa I and Agrippa II.",
        relatedReferences: ["Mark 6"]
      },
      {
        id: "pilate",
        name: "Pilate",
        kind: "individual",
        roleNotes: "Roman governor with stern pragmatic bearing.",
        relatedReferences: ["Mark Passion narrative", "other Gospels"]
      }
    ]
  },
  {
    id: "mark-sheet-02",
    title: "Mark Sheet 02 - Passion and Resurrection",
    scope: "Mark",
    filename:
      "Mark Sheet 2 - Barabbas, Simon of Cyrene, Joseph of Arimathea, Young man at tomb, Women at tomb, Roman centurion at cross.png",
    relativePath:
      "assets/characters/Mark Character Library/Mark Sheet 2 - Barabbas, Simon of Cyrene, Joseph of Arimathea, Young man at tomb, Women at tomb, Roman centurion at cross.png",
    usageNotes: "Passion and resurrection continuity sheet for Mark and parallel Gospel scenes.",
    entries: [
      {
        id: "barabbas",
        name: "Barabbas",
        kind: "individual",
        roleNotes: "Rough prisoner or rebel with chains and hardened expression.",
        relatedReferences: ["Mark 15"]
      },
      {
        id: "simon-of-cyrene",
        name: "Simon of Cyrene",
        kind: "individual",
        roleNotes: "Strong burden-bearing traveler figure.",
        relatedReferences: ["Mark 15"]
      },
      {
        id: "joseph-of-arimathea",
        name: "Joseph of Arimathea",
        kind: "individual",
        roleNotes: "Wealthy respected council member with courageous dignity.",
        relatedReferences: ["Mark 15"]
      },
      {
        id: "young-man-at-the-tomb",
        name: "Young man at the tomb / angelic messenger",
        kind: "individual",
        roleNotes: "Youthful white-robed messenger figure.",
        relatedReferences: ["Mark 16"]
      },
      {
        id: "women-at-the-tomb",
        name: "Women at the tomb",
        kind: "group",
        roleNotes: "Devoted women grouped for resurrection scenes.",
        relatedReferences: ["Mark 16", "parallel resurrection narratives"]
      },
      {
        id: "roman-centurion-at-the-cross",
        name: "Roman centurion at the cross",
        kind: "individual",
        roleNotes: "Roman officer with spiritually struck expression.",
        relatedReferences: ["Mark 15", "parallel Passion narratives"]
      }
    ]
  },
  {
    id: "mark-group-01",
    title: "Mark Group 01 - Galilean Fishermen Lake Crowd",
    scope: "Mark",
    filename: "Mark Crowd Sheet 1 - Galilean fishermen, lake crowd.png",
    relativePath:
      "assets/characters/Mark Character Library/Mark Crowd Sheet 1 - Galilean fishermen, lake crowd.png",
    usageNotes: "Lake-shore and disciple-calling archetypes for Mark scenes.",
    entries: [
      {
        id: "galilean-fisherman-elder",
        name: "Fisherman elder",
        kind: "group",
        roleNotes: "Older fisherman archetype with nets and rough clothing.",
        relatedReferences: ["calling disciples", "teaching by the sea", "feeding crowds"]
      },
      {
        id: "galilean-net-mender",
        name: "Net-mender",
        kind: "group",
        roleNotes: "Working shoreline archetype.",
        relatedReferences: ["calling disciples", "teaching by the sea", "feeding crowds"]
      },
      {
        id: "galilean-boatman",
        name: "Boatman",
        kind: "group",
        roleNotes: "Boat-handling archetype for lakeside scenes.",
        relatedReferences: ["calling disciples", "teaching by the sea", "feeding crowds"]
      },
      {
        id: "galilean-young-lakeside-disciple",
        name: "Young lakeside disciple",
        kind: "group",
        roleNotes: "Younger follower archetype for shore scenes.",
        relatedReferences: ["calling disciples", "teaching by the sea", "feeding crowds"]
      },
      {
        id: "galilean-fish-seller",
        name: "Fish seller",
        kind: "group",
        roleNotes: "Marketplace shoreline archetype.",
        relatedReferences: ["calling disciples", "teaching by the sea", "feeding crowds"]
      },
      {
        id: "galilean-curious-shoreline-listener",
        name: "Curious shoreline listener",
        kind: "group",
        roleNotes: "Listener archetype for sea-of-Galilee crowd scenes.",
        relatedReferences: ["calling disciples", "teaching by the sea", "feeding crowds"]
      }
    ]
  },
  {
    id: "mark-group-02",
    title: "Mark Group 02 - Sick and Healed People",
    scope: "Mark",
    filename: "Mark Crowd Sheet 2 - sick and healed people.png",
    relativePath:
      "assets/characters/Mark Character Library/Mark Crowd Sheet 2 - sick and healed people.png",
    usageNotes: "Healing-scene archetypes that contrast suffering and restoration.",
    entries: [
      {
        id: "mark-lame-beggar",
        name: "Lame beggar",
        kind: "group",
        roleNotes: "Humble suffering archetype for healing scenes.",
        relatedReferences: ["Mark healing scenes"]
      },
      {
        id: "mark-blind-man",
        name: "Blind man",
        kind: "group",
        roleNotes: "Blind-healing archetype with staff cues.",
        relatedReferences: ["Mark healing scenes"]
      },
      {
        id: "mark-sick-woman",
        name: "Sick woman",
        kind: "group",
        roleNotes: "Worn-garment healing-scene archetype.",
        relatedReferences: ["Mark healing scenes"]
      },
      {
        id: "mark-healed-man",
        name: "Healed man",
        kind: "group",
        roleNotes: "Restored figure with uplifted expression.",
        relatedReferences: ["Mark healing scenes"]
      },
      {
        id: "mark-grateful-mother",
        name: "Grateful mother",
        kind: "group",
        roleNotes: "Healing-response archetype.",
        relatedReferences: ["Mark healing scenes"]
      },
      {
        id: "mark-restored-elder",
        name: "Restored elder",
        kind: "group",
        roleNotes: "Older restored figure for mercy scenes.",
        relatedReferences: ["Mark healing scenes"]
      }
    ]
  },
  {
    id: "mark-group-03",
    title: "Mark Group 03 - Pharisees and Scribes",
    scope: "Mark",
    filename: "Mark Crowd Sheet 3 - Pharisees and scribes.png",
    relativePath:
      "assets/characters/Mark Character Library/Mark Crowd Sheet 3 - Pharisees and scribes.png",
    usageNotes: "Debate and controversy archetypes for Mark's religious-opposition scenes.",
    entries: [
      {
        id: "mark-senior-pharisee",
        name: "Senior Pharisee",
        kind: "group",
        roleNotes: "Older formal opponent archetype.",
        relatedReferences: ["Mark disputes", "synagogue scenes", "temple controversies"]
      },
      {
        id: "mark-temple-scribe",
        name: "Temple scribe",
        kind: "group",
        roleNotes: "Writing-material and debate archetype.",
        relatedReferences: ["Mark disputes", "synagogue scenes", "temple controversies"]
      },
      {
        id: "mark-law-teacher",
        name: "Law teacher",
        kind: "group",
        roleNotes: "Formal teacher archetype for theological tests.",
        relatedReferences: ["Mark disputes", "synagogue scenes", "temple controversies"]
      },
      {
        id: "mark-skeptical-pharisee",
        name: "Skeptical Pharisee",
        kind: "group",
        roleNotes: "Questioning opponent archetype.",
        relatedReferences: ["Mark disputes", "synagogue scenes", "temple controversies"]
      },
      {
        id: "mark-debating-elder",
        name: "Debating elder",
        kind: "group",
        roleNotes: "Verbal-opposition archetype.",
        relatedReferences: ["Mark disputes", "synagogue scenes", "temple controversies"]
      },
      {
        id: "mark-young-scribe",
        name: "Young scribe",
        kind: "group",
        roleNotes: "Younger formal-student archetype.",
        relatedReferences: ["Mark disputes", "synagogue scenes", "temple controversies"]
      }
    ]
  },
  {
    id: "mark-group-04",
    title: "Mark Group 04 - Roman Execution Detail",
    scope: "Mark",
    filename: "Mark Crowd Sheet 4 - Roman execution detail.png",
    relativePath:
      "assets/characters/Mark Character Library/Mark Crowd Sheet 4 - Roman execution detail.png",
    usageNotes: "Passion-era Roman military archetypes. Keep them stern but not graphic.",
    entries: [
      {
        id: "mark-execution-centurion",
        name: "Execution centurion",
        kind: "group",
        roleNotes: "Lead execution detail archetype.",
        relatedReferences: ["Passion narrative", "trial and crucifixion scenes"]
      },
      {
        id: "mark-cross-escort-soldier",
        name: "Cross escort soldier",
        kind: "group",
        roleNotes: "Roman escort archetype for Passion movement scenes.",
        relatedReferences: ["Passion narrative", "trial and crucifixion scenes"]
      },
      {
        id: "mark-spear-guard",
        name: "Spear guard",
        kind: "group",
        roleNotes: "Stationed guard archetype for execution scenes.",
        relatedReferences: ["Passion narrative", "trial and crucifixion scenes"]
      },
      {
        id: "mark-rope-handler",
        name: "Rope handler",
        kind: "group",
        roleNotes: "Laboring soldier archetype for custody and execution detail.",
        relatedReferences: ["Passion narrative", "trial and crucifixion scenes"]
      },
      {
        id: "mark-watch-soldier",
        name: "Watch soldier",
        kind: "group",
        roleNotes: "Guard archetype for ongoing Roman watch.",
        relatedReferences: ["Passion narrative", "trial and crucifixion scenes"]
      },
      {
        id: "mark-young-auxiliary",
        name: "Young auxiliary",
        kind: "group",
        roleNotes: "Younger military-support archetype.",
        relatedReferences: ["Passion narrative", "trial and crucifixion scenes"]
      }
    ]
  },
  {
    id: "mark-group-05",
    title: "Mark Group 05 - Passover Jerusalem Crowd",
    scope: "Mark",
    filename: "Mark Crowd Sheet 5 - Passover Jerusalem Crowd.png",
    relativePath:
      "assets/characters/Mark Character Library/Mark Crowd Sheet 5 - Passover Jerusalem Crowd.png",
    usageNotes: "Pilgrim and city-crowd archetypes for festival Jerusalem scenes.",
    entries: [
      {
        id: "mark-pilgrim-father",
        name: "Pilgrim father",
        kind: "group",
        roleNotes: "Festival traveler archetype.",
        relatedReferences: ["Triumphal entry", "Passover festival scenes", "trial crowd"]
      },
      {
        id: "mark-pilgrim-mother",
        name: "Pilgrim mother",
        kind: "group",
        roleNotes: "Festival traveler archetype with family cues.",
        relatedReferences: ["Triumphal entry", "Passover festival scenes", "trial crowd"]
      },
      {
        id: "mark-young-pilgrim",
        name: "Young pilgrim",
        kind: "group",
        roleNotes: "Younger festival-crowd archetype.",
        relatedReferences: ["Triumphal entry", "Passover festival scenes", "trial crowd"]
      },
      {
        id: "mark-festival-merchant",
        name: "Festival merchant",
        kind: "group",
        roleNotes: "Market-crowd archetype for busy Jerusalem scenes.",
        relatedReferences: ["Triumphal entry", "Passover festival scenes", "trial crowd"]
      },
      {
        id: "mark-elder-worshiper",
        name: "Elder worshiper",
        kind: "group",
        roleNotes: "Older festival worshiper archetype.",
        relatedReferences: ["Triumphal entry", "Passover festival scenes", "trial crowd"]
      },
      {
        id: "mark-curious-boy",
        name: "Curious boy",
        kind: "group",
        roleNotes: "Young observer archetype for city and temple crowds.",
        relatedReferences: ["Triumphal entry", "Passover festival scenes", "trial crowd"]
      }
    ]
  },
  {
    id: "matthew-group-01",
    title: "Matthew Group 01 - Magi and Tomb Guards",
    scope: "Matthew",
    filename: "Matthew Group 1 - Magi and tomb guards.png",
    relativePath:
      "assets/characters/Matthew Character Library/Matthew Group 1 - Magi and tomb guards.png",
    usageNotes:
      "Reusable Matthew support roles for infancy, Herod-court, and resurrection-watch scenes.",
    entries: [
      {
        id: "elder-magus",
        name: "Elder magus",
        kind: "group",
        roleNotes: "Wealthy older wise-visitor archetype with gift-bearing and learned traveler cues.",
        relatedReferences: ["Matthew 2"]
      },
      {
        id: "royal-magus",
        name: "Royal magus",
        kind: "group",
        roleNotes: "High-status magus archetype with more regal textile treatment and composed authority.",
        relatedReferences: ["Matthew 2"]
      },
      {
        id: "younger-magus",
        name: "Younger magus",
        kind: "group",
        roleNotes: "Younger scholarly traveler archetype for Magi scenes.",
        relatedReferences: ["Matthew 2"]
      },
      {
        id: "tomb-guard-captain",
        name: "Tomb guard captain",
        kind: "group",
        roleNotes: "Lead resurrection-watch guard archetype with stronger command presence.",
        relatedReferences: ["Matthew 27", "Matthew 28"]
      },
      {
        id: "watch-tomb-guard",
        name: "Watch tomb guard",
        kind: "group",
        roleNotes: "Posted guard archetype for tomb-watch scenes.",
        relatedReferences: ["Matthew 27", "Matthew 28"]
      },
      {
        id: "alarmed-tomb-guard",
        name: "Alarmed tomb guard",
        kind: "group",
        roleNotes: "Shaken younger guard archetype for resurrection aftermath scenes.",
        relatedReferences: ["Matthew 28"]
      }
    ]
  },
  {
    id: "matthew-group-02",
    title: "Matthew Group 02 - Builders and Parable Workers",
    scope: "Matthew",
    filename: "Matthew Group 2 - builders and parable workers.png",
    relativePath:
      "assets/characters/Matthew Character Library/Matthew Group 2 - builders and parable workers.png",
    usageNotes:
      "Reusable Matthew archetypes for builders, banquet scenes, vineyard labor, and debt or stewardship parables.",
    entries: [
      {
        id: "wise-builder",
        name: "Wise builder",
        kind: "group",
        roleNotes: "Sturdy dependable workman archetype with tool belt and practical construction cues.",
        relatedReferences: ["Matthew 7", "parable build scenes"]
      },
      {
        id: "foolish-builder",
        name: "Foolish builder",
        kind: "group",
        roleNotes: "Less prepared builder archetype with weaker readiness cues but no caricature.",
        relatedReferences: ["Matthew 7", "parable build scenes"]
      },
      {
        id: "vineyard-servant",
        name: "Vineyard servant",
        kind: "group",
        roleNotes: "Field-worker archetype with rope, pruning, or carrying cues for vineyard parables.",
        relatedReferences: ["Matthew vineyard parables"]
      },
      {
        id: "household-steward",
        name: "Household steward",
        kind: "group",
        roleNotes: "Trusted household manager archetype with modest authority and key or pouch cues.",
        relatedReferences: ["Matthew stewardship parables", "banquet scenes"]
      },
      {
        id: "debtor-servant",
        name: "Debtor servant",
        kind: "group",
        roleNotes: "Anxious servant archetype for forgiveness and debt-story scenes.",
        relatedReferences: ["Matthew forgiveness parables"]
      },
      {
        id: "wedding-banquet-attendant",
        name: "Wedding banquet attendant",
        kind: "group",
        roleNotes: "Feast-service archetype for wedding and banquet parables.",
        relatedReferences: ["Matthew wedding banquet parables"]
      }
    ]
  },
  {
    id: "luke-sheet-01",
    title: "Luke Sheet 01 - Birth and Witness Figures",
    scope: "Luke",
    filename: "Luke Sheet 1 - Zechariah, Elizabeth, Simeon, Anna, Zacchaeus, Cleopas.png",
    relativePath:
      "assets/characters/Luke Character Library/Luke Sheet 1 - Zechariah, Elizabeth, Simeon, Anna, Zacchaeus, Cleopas.png",
    usageNotes:
      "Key Luke-specific figures for infancy, temple, Zacchaeus, and Emmaus scenes.",
    entries: [
      {
        id: "zechariah",
        name: "Zechariah",
        kind: "individual",
        roleNotes: "Older priestly man with dignified formal robes, graying beard, and reverent thoughtful bearing.",
        relatedReferences: ["Luke 1"]
      },
      {
        id: "elizabeth",
        name: "Elizabeth",
        kind: "individual",
        roleNotes: "Older faithful woman with warm maternal dignity, modest robe, and strong Hatam/Papuan facial identity.",
        relatedReferences: ["Luke 1"]
      },
      {
        id: "simeon",
        name: "Simeon",
        kind: "individual",
        roleNotes: "Elderly devout man with peaceful prophetic presence and scroll or temple-witness cues.",
        relatedReferences: ["Luke 2"]
      },
      {
        id: "anna",
        name: "Anna",
        kind: "individual",
        roleNotes: "Elderly prophetess with humble strength, layered robes, and spiritually alert expression.",
        relatedReferences: ["Luke 2"]
      },
      {
        id: "zacchaeus",
        name: "Zacchaeus",
        kind: "individual",
        roleNotes: "Shorter wealthy tax collector with refined clothing, alert intelligence, and compact stature without caricature.",
        relatedReferences: ["Luke 19"]
      },
      {
        id: "cleopas",
        name: "Cleopas",
        kind: "individual",
        roleNotes: "Travel-worn adult disciple with road-cloak or satchel cues for Emmaus scenes.",
        relatedReferences: ["Luke 24"]
      }
    ]
  },
  {
    id: "luke-group-01",
    title: "Luke Group 01 - Shepherds and Emmaus Travelers",
    scope: "Luke",
    filename: "Luke Group 1 - Shepherds and Emmaus travelers.png",
    relativePath:
      "assets/characters/Luke Character Library/Luke Group 1 - Shepherds and Emmaus travelers.png",
    usageNotes:
      "Reusable Luke support archetypes for nativity shepherd scenes, travel scenes, and Emmaus sequences.",
    entries: [
      {
        id: "elder-shepherd",
        name: "Elder shepherd",
        kind: "group",
        roleNotes: "Older rural shepherd archetype with staff, cloak, and weathered dignity.",
        relatedReferences: ["Luke 2"]
      },
      {
        id: "young-shepherd",
        name: "Young shepherd",
        kind: "group",
        roleNotes: "Younger rural shepherd archetype with practical night-watch clothing.",
        relatedReferences: ["Luke 2"]
      },
      {
        id: "night-watch-shepherd",
        name: "Night-watch shepherd",
        kind: "group",
        roleNotes: "Lantern-bearing watch shepherd archetype for nativity night scenes.",
        relatedReferences: ["Luke 2"]
      },
      {
        id: "shepherd-boy",
        name: "Shepherd boy",
        kind: "group",
        roleNotes: "Youth shepherd archetype for flocks and family-group scenes.",
        relatedReferences: ["Luke 2"]
      },
      {
        id: "emmaus-travel-companion",
        name: "Emmaus travel companion",
        kind: "group",
        roleNotes: "Road-worn disciple archetype suited to walk beside Cleopas without duplicating him.",
        relatedReferences: ["Luke 24"]
      },
      {
        id: "village-host-traveler",
        name: "Village host traveler",
        kind: "group",
        roleNotes: "Welcoming travel-and-hospitality archetype for Luke road scenes.",
        relatedReferences: ["Luke travel scenes", "Luke 24"]
      }
    ]
  },
  {
    id: "john-sheet-01",
    title: "John Sheet 01 - Signs and Encounters",
    scope: "John",
    filename:
      "John Sheet 1 - Nicodemus, Samaritan woman, Lazarus, Man born blind, Cana wedding servant, Royal official.png",
    relativePath:
      "assets/characters/John Character Library/John Sheet 1 - Nicodemus, Samaritan woman, Lazarus, Man born blind, Cana wedding servant, Royal official.png",
    usageNotes:
      "Key John-specific figures for signs, private conversations, and household miracle scenes.",
    entries: [
      {
        id: "nicodemus",
        name: "Nicodemus",
        kind: "individual",
        roleNotes: "Mature respected teacher with formal robes, searching intelligence, and honorable seriousness.",
        relatedReferences: ["John 3", "John 7", "John 19"]
      },
      {
        id: "samaritan-woman-at-the-well",
        name: "Samaritan woman at the well",
        kind: "individual",
        roleNotes: "Resilient observant woman with practical travel-water cues and dignified, specifically Hatam/Papuan features.",
        relatedReferences: ["John 4"]
      },
      {
        id: "lazarus",
        name: "Lazarus",
        kind: "individual",
        roleNotes: "Thoughtful adult male from Bethany in ordinary household clothing with quiet recognizable identity.",
        relatedReferences: ["John 11", "John 12"]
      },
      {
        id: "man-born-blind",
        name: "Man born blind",
        kind: "individual",
        roleNotes: "Humble adult male distinct from Bartimaeus, with worn garments, staff or pouch cues, and strong healing-story potential.",
        relatedReferences: ["John 9"]
      },
      {
        id: "cana-wedding-servant",
        name: "Cana wedding servant",
        kind: "individual",
        roleNotes: "Younger working household servant with practical clothing and hospitality-service cues.",
        relatedReferences: ["John 2"]
      },
      {
        id: "royal-official",
        name: "Royal official",
        kind: "individual",
        roleNotes: "Prosperous but anxious fatherly figure with elegant robe trim and clear distinction from Herodian rulers.",
        relatedReferences: ["John 4"]
      }
    ]
  },
  {
    id: "john-group-01",
    title: "John Group 01 - Cana Wedding Household",
    scope: "John",
    filename: "John Group 1 - Cana wedding household.png",
    relativePath:
      "assets/characters/John Character Library/John Group 1 - Cana wedding household.png",
    usageNotes:
      "Reusable John support archetypes for Cana banquet, household service, and hospitality miracle scenes.",
    entries: [
      {
        id: "head-steward",
        name: "Head steward",
        kind: "group",
        roleNotes: "Older feast supervisor archetype with observant responsible presence.",
        relatedReferences: ["John 2"]
      },
      {
        id: "bridegroom-attendant",
        name: "Bridegroom attendant",
        kind: "group",
        roleNotes: "Younger celebration-helper archetype for wedding scenes.",
        relatedReferences: ["John 2"]
      },
      {
        id: "water-jar-bearer",
        name: "Water-jar bearer",
        kind: "group",
        roleNotes: "Strong practical service archetype suited to the water-jar miracle setting.",
        relatedReferences: ["John 2"]
      },
      {
        id: "banquet-server",
        name: "Banquet server",
        kind: "group",
        roleNotes: "Quick capable feast-service archetype for household sign scenes.",
        relatedReferences: ["John 2"]
      },
      {
        id: "female-household-attendant",
        name: "Female household attendant",
        kind: "group",
        roleNotes: "Practical domestic-service archetype for Cana and household miracle scenes.",
        relatedReferences: ["John 2", "John household scenes"]
      },
      {
        id: "wedding-guest-witness",
        name: "Wedding guest witness",
        kind: "group",
        roleNotes: "Reaction and witness archetype for feast and sign scenes.",
        relatedReferences: ["John 2"]
      }
    ]
  },
  {
    id: "hebrews-group-01",
    title: "Hebrews Group 01 - Pilgrims and Worshipers",
    scope: "Hebrews",
    filename: "Hebrews Group 1 - pilgrims and worshipers.png",
    relativePath:
      "assets/characters/Hebrews Character Library/Hebrews Group 1 - pilgrims and worshipers.png",
    usageNotes:
      "Reusable endurance and assembly archetypes for Hebrews and similar perseverance-heavy epistle scenes.",
    entries: [
      {
        id: "weary-pilgrim-believer",
        name: "Weary pilgrim believer",
        kind: "group",
        roleNotes: "Tired but faithful traveler archetype for endurance scenes.",
        relatedReferences: ["Hebrews endurance scenes"]
      },
      {
        id: "encouraging-companion",
        name: "Encouraging companion",
        kind: "group",
        roleNotes: "Supportive strengthening companion archetype for perseverance scenes.",
        relatedReferences: ["Hebrews encouragement scenes"]
      },
      {
        id: "assembly-reader",
        name: "Assembly reader",
        kind: "group",
        roleNotes: "Attentive literate reader archetype for public letter-hearing scenes.",
        relatedReferences: ["Hebrews assembly scenes"]
      },
      {
        id: "covenant-worshiper",
        name: "Covenant worshiper",
        kind: "group",
        roleNotes: "Reverent gathered-worship archetype without temple-prestige drift.",
        relatedReferences: ["Hebrews worship scenes"]
      },
      {
        id: "elder-mentor",
        name: "Elder mentor",
        kind: "group",
        roleNotes: "Steady wise mentor archetype for doctrinal firmness and comfort.",
        relatedReferences: ["Hebrews exhortation scenes"]
      },
      {
        id: "steadfast-runner",
        name: "Steadfast runner",
        kind: "group",
        roleNotes: "Determined perseverance archetype inspired by race-and-endurance imagery.",
        relatedReferences: ["Hebrews perseverance scenes"]
      }
    ]
  },
  {
    id: "revelation-group-01",
    title: "Revelation Group 01 - Heavenly Court and Messengers",
    scope: "Revelation",
    filename: "Revelation Group 1 - heavenly court and messengers.png",
    relativePath:
      "assets/characters/Revelation Character Library/Revelation Group 1 - heavenly court and messengers.png",
    usageNotes:
      "Reusable Revelation heavenly archetypes for throne-room worship, proclamation, and vindicated witness scenes.",
    entries: [
      {
        id: "elder-at-the-throne",
        name: "Elder at the throne",
        kind: "group",
        roleNotes: "Dignified worshipful elder archetype for throne-room scenes.",
        relatedReferences: ["Revelation throne scenes"]
      },
      {
        id: "scroll-bearing-elder",
        name: "Scroll-bearing elder",
        kind: "group",
        roleNotes: "Reverent proclamation archetype with scroll-bearing cues.",
        relatedReferences: ["Revelation unveiling scenes"]
      },
      {
        id: "radiant-messenger",
        name: "Radiant messenger",
        kind: "group",
        roleNotes: "Luminous heavenly messenger archetype without imported angel styling.",
        relatedReferences: ["Revelation messenger scenes"]
      },
      {
        id: "trumpet-messenger",
        name: "Trumpet messenger",
        kind: "group",
        roleNotes: "Solemn proclamation archetype with trumpet duty cues.",
        relatedReferences: ["Revelation trumpet scenes"]
      },
      {
        id: "worshiping-witness",
        name: "Worshiping witness",
        kind: "group",
        roleNotes: "Faithful heavenly praise archetype for worship scenes.",
        relatedReferences: ["Revelation worship scenes"]
      },
      {
        id: "white-robed-martyr-witness",
        name: "White-robed martyr witness",
        kind: "group",
        roleNotes: "Vindicated white-robed witness archetype for martyr and victory scenes.",
        relatedReferences: ["Revelation martyr scenes"]
      }
    ]
  },
  {
    id: "revelation-group-02",
    title: "Revelation Group 02 - Earthly Witness and Opposition",
    scope: "Revelation",
    filename: "Revelation Group 2 - earthly witness and opposition.png",
    relativePath:
      "assets/characters/Revelation Character Library/Revelation Group 2 - earthly witness and opposition.png",
    usageNotes:
      "Reusable Revelation earthly archetypes for exile, endurance, compromise pressure, proclamation, and imperial hostility.",
    entries: [
      {
        id: "exiled-elder-witness",
        name: "Exiled elder witness",
        kind: "group",
        roleNotes: "Older weathered witness archetype suitable for exile and endurance scenes.",
        relatedReferences: ["Revelation exile imagery"]
      },
      {
        id: "persecuted-believer",
        name: "Persecuted believer",
        kind: "group",
        roleNotes: "Resilient under-pressure believer archetype with worn clothing and courage.",
        relatedReferences: ["Revelation church endurance scenes"]
      },
      {
        id: "steadfast-woman-believer",
        name: "Steadfast woman believer",
        kind: "group",
        roleNotes: "Strong faithful woman archetype for endurance and witness scenes.",
        relatedReferences: ["Revelation church endurance scenes"]
      },
      {
        id: "marketplace-loyalist",
        name: "Marketplace loyalist",
        kind: "group",
        roleNotes: "Public conformist archetype useful for compromise-pressure scenes.",
        relatedReferences: ["Revelation city and market pressure scenes"]
      },
      {
        id: "imperial-herald",
        name: "Imperial herald",
        kind: "group",
        roleNotes: "Public authority announcer archetype with civic-pressure cues.",
        relatedReferences: ["Revelation proclamation and enforcement scenes"]
      },
      {
        id: "persecuting-guard",
        name: "Persecuting guard",
        kind: "group",
        roleNotes: "Disciplined dangerous authority archetype in continuity with existing Roman and civic opposition sheets.",
        relatedReferences: ["Revelation persecution scenes"]
      }
    ]
  }
].map((sheet) => ({
  ...sheet,
  relativePath: sheet.relativePath,
  assetSrc: assetPath(sheet.relativePath),
  workingAssetSrc: assetPath(getCanonicalSheetAsset(sheet).relativePath),
  workingFilename: getCanonicalSheetAsset(sheet).filename,
  workingRelativePath: getCanonicalSheetAsset(sheet).relativePath
})) as CanonSheetRecord[];

export const flattenedCatalogEntries: FlattenedCanonEntry[] = characterCatalog.flatMap((sheet) =>
  sheet.entries.map((entry) => ({
    ...entry,
    sheetId: sheet.id,
    sheetTitle: sheet.title,
    sheetFilename: sheet.workingFilename,
    sheetScope: sheet.scope,
    relativePath: sheet.workingRelativePath
  }))
);

export const getCanonSheetById = (sheetId: string) =>
  characterCatalog.find((sheet) => sheet.id === sheetId) ?? null;
