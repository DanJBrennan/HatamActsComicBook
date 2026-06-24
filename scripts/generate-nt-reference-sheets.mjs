import fs from "node:fs/promises";
import path from "node:path";
import OpenAI from "openai";

const rootDir = process.cwd();
const outputManifestPath = path.join(rootDir, "tmp", "nt-reference-sheet-generation.json");
const model = process.env.HATAM_COMIC_IMAGE_MODEL ?? "gpt-image-2";
const imageSize = process.env.HATAM_COMIC_IMAGE_SIZE ?? "2160x3024";

if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY is required to generate reference sheets.");
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const sharedAnchor = [
  "Create a clean comic-book character lineup reference sheet for the Hatam Bible Comics universe.",
  "All figures must read specifically Hatam/Papuan, not just broadly dark-skinned.",
  "Preserve a shared Hatam/Papuan family resemblance across the lineup: darker brown Papuan complexions, broad foreheads, soft almond-shaped eyes, medium-broad to broad noses with natural bridges and rounded tips, moderate cheek fullness, medium-full to full mouths, and tightly curled to coiled hair as the group baseline.",
  "Do not drift toward classic Mediterranean Bible art, generic Middle Eastern movie styling, European faces, or broad pan-African stock variation.",
  "Keep each figure individually recognizable by age, role, expression, posture, beard pattern, hairstyle, body shape, accessory cues, and canonical robe colors, while making them feel like one related Hatam people-group.",
  "Use clean comic-book illustration, bold black outlines, warm cel-shaded color, bright even lighting, a plain light cream background, and full-body standing figures in one row.",
  "Use simple black serif labels centered beneath each figure.",
  "Use biblical-era robes blended with Hatam/Papuan-inspired woven textile trim, patterned sashes, sandals, satchels, belts, staffs, scrolls, and simple period props where appropriate.",
  "No photorealism, no harsh shadows, no title banner, no boxes, no panels, no notes, no scripture text, and no extra decorative framing."
].join(" ");

const sheetDefinitions = [
  {
    id: "genesis-covenant-branches",
    title: "Genesis Sheet 04 - Covenant Branches",
    outputRelativePath:
      "assets/characters/Genesis Character Library/Genesis Sheet 4 - Lot, Hagar, Ishmael, Melchizedek.png",
    referenceImagePaths: [
      "assets/characters/Genesis Character Library/Genesis Sheet 2 - Abraham, Sarah, Isaac, Rebekah, Jacob, Esau.png",
      "assets/characters/Genesis Character Library/Genesis Group 1 - households shepherds caravans and court.png",
      "assets/characters/Global Character Library/Epistles church figures - elder, widow, host, deacon, messenger, teacher.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a four-figure lineup for Genesis covenant-branch figures: Lot, Hagar, Ishmael, and Melchizedek.",
      "Lot should read as a relative of Abraham with family resemblance but weaker judgment and less patriarchal steadiness.",
      "Hagar should read as strong, resilient, and survival-oriented, with clear dignity and specifically Hatam/Papuan identity.",
      "Ishmael should read as a robust wilderness-linked youth or young man with independence and family resemblance to Abraham's line.",
      "Melchizedek should read mysterious, priestly, and dignified without drifting into imported fantasy-priest styling.",
      "Keep the lineup coherent with the Genesis patriarch world while giving each figure a very different narrative role."
    ].join(" ")
  },
  {
    id: "genesis-jacob-household",
    title: "Genesis Sheet 05 - Jacob Household",
    outputRelativePath:
      "assets/characters/Genesis Character Library/Genesis Sheet 5 - Rachel, Leah, Laban, Dinah, Tamar, Josephs brothers representative.png",
    referenceImagePaths: [
      "assets/characters/Genesis Character Library/Genesis Sheet 2 - Abraham, Sarah, Isaac, Rebekah, Jacob, Esau.png",
      "assets/characters/Genesis Character Library/Genesis Sheet 3 - Joseph, Pharaoh, Potiphar, Potiphars wife, Judah, Benjamin.png",
      "assets/characters/Genesis Character Library/Genesis Group 1 - households shepherds caravans and court.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure lineup for Jacob-household and family-conflict figures: Rachel, Leah, Laban, Dinah, Tamar, and one representative older brother from Joseph's brothers.",
      "Rachel should read beloved, striking, and emotionally central without imported beauty standards.",
      "Leah should read strong, enduring, and dignified with distinct sister contrast from Rachel while staying in the same family.",
      "Laban should read older, calculating, and clan-authority oriented.",
      "Dinah should read as a younger daughter from the same household world with clear family resemblance.",
      "Tamar should read determined, intelligent, and narratively forceful without caricature.",
      "The representative older brother should read rougher and more tension-carrying than Benjamin, suitable for Joseph-brother conflict scenes.",
      "Keep the sheet useful for household rivalry, marriage, grief, and reconciliation scenes across later Genesis."
    ].join(" ")
  },
  {
    id: "genesis-group-02",
    title: "Genesis Group 02 - Camps, Wells, and Brotherhood",
    outputRelativePath:
      "assets/characters/Genesis Character Library/Genesis Group 2 - camps wells and brotherhood.png",
    referenceImagePaths: [
      "assets/characters/Genesis Character Library/Genesis Sheet 4 - Lot, Hagar, Ishmael, Melchizedek.png",
      "assets/characters/Genesis Character Library/Genesis Sheet 5 - Rachel, Leah, Laban, Dinah, Tamar, Josephs brothers representative.png",
      "assets/characters/Genesis Character Library/Genesis Group 1 - households shepherds caravans and court.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure reusable Genesis lineup for camps, wells, and brotherhood scenes: camp elder, wellside woman, herd boy, clan guard, grieving brother, and camp child.",
      "The camp elder should read experienced and practical for migration and camp-judgment scenes.",
      "The wellside woman should support meeting-at-the-well, drawing-water, and travel scenes without duplicating Rebekah or Rachel.",
      "The herd boy should read young but fully part of the same Hatam family line.",
      "The clan guard should read protective and rough, useful for tension or travel-risk scenes.",
      "The grieving brother should read emotionally burdened and suitable for Joseph-family aftermath scenes.",
      "The camp child should provide reusable younger-presence coverage across Genesis household scenes.",
      "Keep the sheet broad and production-useful across nomadic family, labor, water, and sibling-conflict moments."
    ].join(" ")
  },
  {
    id: "genesis-primeval-foundations",
    title: "Genesis Sheet 01 - Primeval Foundations",
    outputRelativePath:
      "assets/characters/Genesis Character Library/Genesis Sheet 1 - Adam, Eve, Noah.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Hatam Jesus, Peter, Andrew, James son of Zebedee, John v2.png",
      "assets/characters/Luke Character Library/Luke Group 1 - Shepherds and Emmaus travelers.png",
      "assets/characters/Global Character Library/Jerusalem Believers v3.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a three-figure lineup for early Genesis named figures: Adam, Eve, and Noah.",
      "Adam should read as the primal human ancestor in the Hatam visual universe: strong, dignified, earthy, and fully Hatam/Papuan, with simple early-clothing treatment rather than later ornate robes.",
      "Eve should read as the primal human mother in the same Hatam family, with strong specifically Hatam/Papuan facial identity, dignity, and natural beauty without imported standards.",
      "Noah should read as an older resilient patriarch with weathered wisdom, practical endurance, and a post-flood patriarch presence.",
      "Keep them visually related as early ancestors while still clearly distinct in age, role, and face. Use modest early-world garment language that stays appropriate to the established comic style."
    ].join(" ")
  },
  {
    id: "genesis-patriarch-family",
    title: "Genesis Sheet 02 - Patriarch Family",
    outputRelativePath:
      "assets/characters/Genesis Character Library/Genesis Sheet 2 - Abraham, Sarah, Isaac, Rebekah, Jacob, Esau.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Joseph husband of Mary, Herod the Great, Mary of Bethany, Martha of Bethany.png",
      "assets/characters/Global Character Library/Epistles church figures - elder, widow, host, deacon, messenger, teacher.png",
      "assets/characters/Luke Character Library/Luke Group 1 - Shepherds and Emmaus travelers.png",
      "assets/characters/Matthew Character Library/Matthew Group 2 - builders and parable workers.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure lineup for Genesis patriarch family anchors: Abraham, Sarah, Isaac, Rebekah, Jacob, and Esau.",
      "Abraham should read as a mature covenant patriarch with steady leadership and long-travel endurance.",
      "Sarah should read as dignified, strong, and matriarchal without losing warmth.",
      "Isaac should read as gentler and quieter than Abraham, with family resemblance but distinct identity.",
      "Rebekah should read capable, decisive, and graceful, with clearly Hatam/Papuan features.",
      "Jacob should read thoughtful, striving, and complex, suitable for both youth and later patriarch-story continuity.",
      "Esau should read rougher, more outdoors-oriented, and physically stronger than Jacob, while remaining fully inside the same Hatam family rather than ethnically separate.",
      "Keep the whole family visually coherent, with believable generational resemblance and distinct sibling contrast between Jacob and Esau."
    ].join(" ")
  },
  {
    id: "genesis-joseph-and-egypt",
    title: "Genesis Sheet 03 - Joseph and Egypt",
    outputRelativePath:
      "assets/characters/Genesis Character Library/Genesis Sheet 3 - Joseph, Pharaoh, Potiphar, Potiphars wife, Judah, Benjamin.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Epistles church figures - elder, widow, host, deacon, messenger, teacher.png",
      "assets/characters/Acts Character Library/Gamaliel, Herod Agrippa I, Demetrius, Claudius Lysias, Felix, Festus v3.png",
      "assets/characters/John Character Library/John Group 1 - Cana wedding household.png",
      "assets/characters/Matthew Character Library/Matthew Group 1 - Magi and tomb guards.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure lineup for later Genesis figures: Joseph, Pharaoh, Potiphar, Potiphar's wife, Judah, and Benjamin.",
      "Joseph should read intelligent, resilient, and capable of moving from suffering into leadership, with a clear distinct face suitable for many ages and settings.",
      "Pharaoh should read regal, politically powerful, and Egyptian-court centered, but still filtered through the Hatam Bible Comics visual world rather than imported Hollywood Egypt styling.",
      "Potiphar should read as a high-ranking official with disciplined authority.",
      "Potiphar's wife should read wealthy, socially powerful, and dangerous in narrative function without caricature.",
      "Judah should read as a strong older brother with leadership weight and moral complexity.",
      "Benjamin should read younger, more protected, and softer than Judah while clearly belonging to the same family.",
      "Keep family resemblance where appropriate, but separate the Egyptian-court roles from the patriarch-family roles through status, costume trim, and bearing rather than ethnicity."
    ].join(" ")
  },
  {
    id: "genesis-support-world",
    title: "Genesis Group 01 - Households, Shepherds, Caravans, and Court",
    outputRelativePath:
      "assets/characters/Genesis Character Library/Genesis Group 1 - households shepherds caravans and court.png",
    referenceImagePaths: [
      "assets/characters/Genesis Character Library/Genesis Sheet 2 - Abraham, Sarah, Isaac, Rebekah, Jacob, Esau.png",
      "assets/characters/Genesis Character Library/Genesis Sheet 3 - Joseph, Pharaoh, Potiphar, Potiphars wife, Judah, Benjamin.png",
      "assets/characters/Luke Character Library/Luke Group 1 - Shepherds and Emmaus travelers.png",
      "assets/characters/John Character Library/John Group 1 - Cana wedding household.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure reusable Genesis world lineup: family matriarch, shepherd herdsman, household servant, caravan trader, Egyptian court attendant, and famine-era civilian.",
      "The family matriarch should read strong, practical, and clan-centered.",
      "The shepherd herdsman should read rural, durable, and flock-oriented, distinct from later Gospel shepherds by broader patriarch-era styling.",
      "The household servant should read hardworking and dependable for patriarch camp scenes.",
      "The caravan trader should read mobile, commercial, and long-distance-travel oriented.",
      "The Egyptian court attendant should read polished and formal enough for court scenes without leaving the Hatam visual universe.",
      "The famine-era civilian should read vulnerable, ordinary, and useful for Joseph-in-Egypt crowd scenes.",
      "Keep the lineup broad enough to support Genesis family, travel, market, and Egyptian scenes across the whole book."
    ].join(" ")
  },
  {
    id: "hebrews-pilgrims-and-worshipers",
    title: "Hebrews Group 01 - Pilgrims and Worshipers",
    outputRelativePath:
      "assets/characters/Hebrews Character Library/Hebrews Group 1 - pilgrims and worshipers.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Epistles church figures - elder, widow, host, deacon, messenger, teacher.png",
      "assets/characters/Global Character Library/Epistles pressure and care - sufferer, caregiver, prisoner escort, doubter, patron, young believer.png",
      "assets/characters/Global Character Library/Synagogue leaders and listeners v2.png",
      "assets/characters/Luke Character Library/Luke Group 1 - Shepherds and Emmaus travelers.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure lineup for reusable Hebrews support roles: weary pilgrim believer, encouraging companion, assembly reader, covenant worshiper, elder mentor, and steadfast runner.",
      "This sheet should support Hebrews scenes of endurance, faithful assembly, encouragement, remembrance of earlier worship life, and forward-moving perseverance.",
      "The weary pilgrim believer should read tired but still faithful.",
      "The encouraging companion should read supportive, strengthening, and quietly hopeful.",
      "The assembly reader should read attentive and literate, suitable for hearing and proclaiming a letter aloud.",
      "The covenant worshiper should read reverent and gathered, with modest worship cues rather than temple-prestige styling.",
      "The elder mentor should read steady and wise, suitable for encouragement and doctrinal firmness.",
      "The steadfast runner should read lean, determined, and perseverance-oriented without becoming athletic in a modern way.",
      "Keep the full lineup grounded in the Hatam church world and useful for Hebrews, 1 Peter, and endurance-heavy epistle storytelling."
    ].join(" ")
  },
  {
    id: "general-epistles-conflict-restoration",
    title: "Global Group 08 - General Epistles Conflict and Restoration",
    outputRelativePath:
      "assets/characters/Global Character Library/General epistles conflict and restoration - false teacher, peacemaker, wealthy oppressor, disciplined elder, straying believer, restored believer.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Epistles church figures - elder, widow, host, deacon, messenger, teacher.png",
      "assets/characters/Global Character Library/Epistles pressure and care - sufferer, caregiver, prisoner escort, doubter, patron, young believer.png",
      "assets/characters/Acts Character Library/Gamaliel, Herod Agrippa I, Demetrius, Claudius Lysias, Felix, Festus v3.png",
      "assets/characters/Revelation Character Library/Revelation Group 2 - earthly witness and opposition.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure lineup for reusable general-epistles roles: persuasive false teacher, peacemaking believer, wealthy oppressor, disciplined elder, straying believer, and restored believer.",
      "This sheet should support James, 1-2 Peter, 1-3 John, Jude, and similar New Testament warning, testing, endurance, correction, and reconciliation scenes.",
      "The persuasive false teacher should read charismatic and concerning without turning into a fantasy villain.",
      "The peacemaking believer should read calm, humble, and bridge-building.",
      "The wealthy oppressor should read socially powerful and morally hard, but still fully within the Hatam world rather than as imported aristocracy.",
      "The disciplined elder should read firm, wise, and morally serious, suitable for correction and boundary-setting scenes.",
      "The straying believer should read conflicted, misled, or unsettled rather than evil.",
      "The restored believer should read humbled, hopeful, and reintegrated into the church family.",
      "Keep the lineup visually distinct and emotionally readable for warning-and-restoration storytelling."
    ].join(" ")
  },
  {
    id: "epistles-church-life",
    title: "Global Sheet 05 - Epistles Church Figures",
    outputRelativePath:
      "assets/characters/Global Character Library/Epistles church figures - elder, widow, host, deacon, messenger, teacher.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Jerusalem Believers v3.png",
      "assets/characters/Acts Character Library/Ananias, Cornelius, Lydia, Philippian jailer, Priscilla, Aquila v2.png",
      "assets/characters/Acts Character Library/Barnabas, Silas, Timothy, John Mark, and Luke v2.png",
      "assets/characters/Luke Character Library/Luke Sheet 1 - Zechariah, Elizabeth, Simeon, Anna, Zacchaeus, Cleopas.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure lineup for reusable Epistles church-life figures: house-church elder, faithful widow, household host, deacon helper, traveling messenger, and teaching overseer.",
      "This sheet should serve Romans through Jude, including household gatherings, teaching, encouragement, pastoral correction, care for the poor, and letter-delivery scenes.",
      "The house-church elder should read calm, mature, and spiritually steady rather than priestly or regal.",
      "The faithful widow should read dignified, resilient, and specifically Hatam/Papuan, suitable for prayer and care scenes.",
      "The household host should read welcoming, resourceful, and practical, suitable for house-church hospitality.",
      "The deacon helper should read ready to serve, dependable, and humble, with carrying or service cues.",
      "The traveling messenger should read road-worn but faithful, suitable for letter-carrying and inter-city support scenes.",
      "The teaching overseer should read learned and responsible, with scroll or teaching cues, but still inside the same church family rather than elite authority culture."
    ].join(" ")
  },
  {
    id: "epistles-pressure-and-care",
    title: "Global Group 07 - Epistles Pressure and Care",
    outputRelativePath:
      "assets/characters/Global Character Library/Epistles pressure and care - sufferer, caregiver, prisoner escort, doubter, patron, young believer.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Jerusalem Believers v3.png",
      "assets/characters/Acts Character Library/Ananias, Cornelius, Lydia, Philippian jailer, Priscilla, Aquila v2.png",
      "assets/characters/Acts Character Library/Sailors, prisoners, and ship passengers.png",
      "assets/characters/Revelation Character Library/Revelation Group 2 - earthly witness and opposition.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure lineup for reusable Epistles pressure-and-care roles: suffering believer, caregiver woman, prisoner escort visitor, wavering doubter, patron supporter, and young believer.",
      "This sheet should support endurance, correction, comfort, generosity, imprisonment, and discipleship scenes across the New Testament letters.",
      "The suffering believer should read worn but faithful, never grotesque.",
      "The caregiver woman should read practical, compassionate, and strong.",
      "The prisoner escort visitor should read like a believer bringing support to someone under custody, not like a guard.",
      "The wavering doubter should read uncertain and conflicted, useful for warning or restoration scenes.",
      "The patron supporter should read generous and established without drifting into imported elite styling.",
      "The young believer should read teachable, sincere, and clearly part of the same Hatam church family.",
      "Keep the lineup emotionally readable and versatile for pastoral and congregational storytelling."
    ].join(" ")
  },
  {
    id: "matthew-parable-workers",
    title: "Matthew Group 02 - Builders and Parable Workers",
    outputRelativePath:
      "assets/characters/Matthew Character Library/Matthew Group 2 - builders and parable workers.png",
    referenceImagePaths: [
      "assets/characters/Matthew Character Library/Matthew Group 1 - Magi and tomb guards.png",
      "assets/characters/Luke Character Library/Luke Group 1 - Shepherds and Emmaus travelers.png",
      "assets/characters/Mark Character Library/Mark Crowd Sheet 1 - Galilean fishermen, lake crowd.png",
      "assets/characters/Global Character Library/Jerusalem Believers v3.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure reusable group lineup for Matthew support roles: wise builder, foolish builder, vineyard servant, household steward, debtor servant, and wedding banquet attendant.",
      "The wise builder should read practical, sturdy, and dependable, with tool or work-belt cues and a composed expression.",
      "The foolish builder should feel less prepared and less grounded without becoming comic or foolish-looking in a caricatured way.",
      "The vineyard servant should read as a field worker with rope, pruning, or carrying cues suitable for parable and labor scenes.",
      "The household steward should read more organized and trusted, with modest authority and keys, ledger, or pouch cues.",
      "The debtor servant should read strained and anxious, with simpler clothing and a guarded posture useful for forgiveness or debt parables.",
      "The wedding banquet attendant should read as a practical feast-service worker suitable for Matthew wedding and banquet parables.",
      "Keep the whole lineup specifically Hatam/Papuan and useful across parable scenes without turning them into named-character lookalikes."
    ].join(" ")
  },
  {
    id: "matthew-support-groups",
    title: "Matthew Group 01 - Magi and Tomb Guards",
    outputRelativePath:
      "assets/characters/Matthew Character Library/Matthew Group 1 - Magi and tomb guards.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Joseph husband of Mary, Herod the Great, Mary of Bethany, Martha of Bethany.png",
      "assets/characters/Global Character Library/Hatam Jesus, Peter, Andrew, James son of Zebedee, John v2.png",
      "assets/characters/Global Character Library/Roman soldiers  centurions  prison guards v2.png",
      "assets/characters/Mark Character Library/Mark Crowd Sheet 4 - Roman execution detail.png",
      "assets/characters/Mark Character Library/Mark Crowd Sheet 5 - Passover Jerusalem Crowd.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure reusable group lineup for Matthew support roles: elder magus, royal magus, younger magus, tomb guard captain, watch tomb guard, and alarmed tomb guard.",
      "The three magi should look wealthy, learned, and travel-worn, with richer robes, layered textiles, gifts or scroll-case cues, and clear distinction from Herodian rulers. They should feel like wise eastern visitors inside the Hatam world, not imported European kings.",
      "The tomb guard captain should read as disciplined, alert, and more authoritative than the other guards.",
      "The watch tomb guard should read as a steady posted soldier with Roman custody cues adapted to the established Hatam military styling.",
      "The alarmed tomb guard should read as younger and visibly shaken, but still belong to the same Roman guard family.",
      "Keep the magi clearly distinct from the guards in status, posture, and costume. Keep the guards distinct from the global Roman soldier sheets by tailoring them for Matthew resurrection-watch use."
    ].join(" ")
  },
  {
    id: "global-gospel-crossover",
    title: "Global Sheet 04 - Gospel Crossover Figures",
    outputRelativePath:
      "assets/characters/Global Character Library/Joseph husband of Mary, Herod the Great, Mary of Bethany, Martha of Bethany.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Hatam Jesus, Peter, Andrew, James son of Zebedee, John v2.png",
      "assets/characters/Global Character Library/Hatam Philip, Batholomew, Thomas, Matthew v2.png",
      "assets/characters/Acts Character Library/Barnabas, Silas, Timothy, John Mark, and Luke v2.png",
      "assets/characters/Mark Character Library/Mark Sheet 1 - John the Baptist, Mary Magdalene, Jairus, Bartimaeus, Herod Antipas, Pilate.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a four-figure lineup for recurring Gospel crossover figures: Joseph husband of Mary, Herod the Great, Mary of Bethany, and Martha of Bethany.",
      "Joseph husband of Mary should read as a steady protective middle-aged craftsman with humble earth-toned robes, a practical belt or subtle carpenter cue, curly black hair, and a calm trustworthy presence.",
      "Herod the Great should read as an older dangerous ruler with rich burgundy or purple robes, gold-trimmed authority details, a regal headband or crown cue, and a severe calculating expression. Keep him distinct from Herod Antipas, Herod Agrippa I, and Agrippa II.",
      "Mary of Bethany should read as thoughtful, devoted, gentle, and spiritually attentive, with a modest robe and head covering, soft but specifically Hatam/Papuan facial structure, and clear distinction from Mary Magdalene and Mary mother of Jesus.",
      "Martha of Bethany should read as practical, capable, hospitable, and slightly more active or grounded than Mary of Bethany, with compatible sisterly resemblance but a clearly different face, posture, and robe treatment.",
      "Joseph and Herod the Great must feel safe for future Matthew and Luke reuse. Mary of Bethany and Martha of Bethany must feel safe for future Luke and John reuse."
    ].join(" ")
  },
  {
    id: "luke-key-figures",
    title: "Luke Sheet 01 - Birth and Witness Figures",
    outputRelativePath:
      "assets/characters/Luke Character Library/Luke Sheet 1 - Zechariah, Elizabeth, Simeon, Anna, Zacchaeus, Cleopas.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Hatam Jesus, Peter, Andrew, James son of Zebedee, John v2.png",
      "assets/characters/Acts Character Library/Mary mother of Jesus Mathias Stehen Philip the Evang Ethiopian.png",
      "assets/characters/Acts Character Library/Barnabas, Silas, Timothy, John Mark, and Luke v2.png",
      "assets/characters/Mark Character Library/Mark Sheet 1 - John the Baptist, Mary Magdalene, Jairus, Bartimaeus, Herod Antipas, Pilate.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure lineup for Luke-specific named figures: Zechariah, Elizabeth, Simeon, Anna, Zacchaeus, and Cleopas.",
      "Zechariah should read as an older priestly man with dignified formal robes, graying beard, and a thoughtful reverent expression.",
      "Elizabeth should read as an older faithful woman with warm maternal dignity, modest robe and head covering, and specifically Hatam/Papuan features equal in strength to the men.",
      "Simeon should read as an elderly devout man with spiritual gravity, softer age lines, and a peaceful prophetic presence.",
      "Anna should read as an elderly prophetess with deep devotion, humble strength, modest layers, and clear Hatam/Papuan facial identity.",
      "Zacchaeus should read as a shorter wealthy tax collector with refined clothing, alert intelligent eyes, and a distinct smaller stature without caricature.",
      "Cleopas should read as a travel-worn adult disciple with road-cloak or satchel cues, reflective expression, and a believable Emmaus-traveler presence."
    ].join(" ")
  },
  {
    id: "luke-support-groups",
    title: "Luke Group 01 - Shepherds and Emmaus Travelers",
    outputRelativePath:
      "assets/characters/Luke Character Library/Luke Group 1 - Shepherds and Emmaus travelers.png",
    referenceImagePaths: [
      "assets/characters/Luke Character Library/Luke Sheet 1 - Zechariah, Elizabeth, Simeon, Anna, Zacchaeus, Cleopas.png",
      "assets/characters/Mark Character Library/Mark Crowd Sheet 1 - Galilean fishermen, lake crowd.png",
      "assets/characters/Global Character Library/Jerusalem Believers v3.png",
      "assets/characters/Mark Character Library/Mark Crowd Sheet 5 - Passover Jerusalem Crowd.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure reusable group lineup for Luke support roles: elder shepherd, young shepherd, night-watch shepherd, shepherd boy, Emmaus travel companion, and village host traveler.",
      "The shepherd figures should feel humble, rural, and night-watch practical, with staffs, cloaks, simple satchels, and worn garments, while still remaining dignified and specifically Hatam/Papuan.",
      "The shepherd boy should read as a younger member of the same people-group, not a generic cartoon child.",
      "The Emmaus travel companion should read as a road-worn adult disciple who could plausibly walk beside Cleopas without becoming visually identical to him.",
      "The village host traveler should work for Luke hospitality and road scenes, with welcoming posture and practical travel-home cues.",
      "Keep the full lineup suitable for Luke infancy scenes, road scenes, and resurrection-travel scenes."
    ].join(" ")
  },
  {
    id: "john-key-figures",
    title: "John Sheet 01 - Signs and Encounters",
    outputRelativePath:
      "assets/characters/John Character Library/John Sheet 1 - Nicodemus, Samaritan woman, Lazarus, Man born blind, Cana wedding servant, Royal official.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Hatam Jesus, Peter, Andrew, James son of Zebedee, John v2.png",
      "assets/characters/Acts Character Library/Barnabas, Silas, Timothy, John Mark, and Luke v2.png",
      "assets/characters/Mark Character Library/Mark Sheet 1 - John the Baptist, Mary Magdalene, Jairus, Bartimaeus, Herod Antipas, Pilate.png",
      "assets/characters/Mark Character Library/Mark Sheet 2 - Barabbas, Simon of Cyrene, Joseph of Arimathea, Young man at tomb, Women at tomb, Roman centurion at cross.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure lineup for John-specific named or stable reference figures: Nicodemus, Samaritan woman at the well, Lazarus, the man born blind, a Cana wedding servant, and the royal official.",
      "Nicodemus should read as a mature respected teacher with formal robes, serious intelligent eyes, and a searching honorable expression. Keep him distinct from Gamaliel and Joseph of Arimathea.",
      "The Samaritan woman at the well should read as resilient, observant, and dignified, with practical travel-water cues, modest clothing, and clearly Hatam/Papuan features.",
      "Lazarus should read as an adult male from Bethany with a thoughtful face, ordinary household clothing, and a quiet recognizable identity suitable for future Bethany scenes.",
      "The man born blind should read as a humble adult male distinct from Bartimaeus, with simpler worn garments, a staff or pouch cue, and a strong after-healing identity potential.",
      "The Cana wedding servant should read as a younger working household servant with practical clothing and hospitality-service cues, not like a nobleman.",
      "The royal official should read as prosperous but still within the Hatam world, with elegant robe trim, a worried fatherly bearing, and clear distinction from Herodian rulers."
    ].join(" ")
  },
  {
    id: "john-cana-household",
    title: "John Group 01 - Cana Wedding Household",
    outputRelativePath:
      "assets/characters/John Character Library/John Group 1 - Cana wedding household.png",
    referenceImagePaths: [
      "assets/characters/John Character Library/John Sheet 1 - Nicodemus, Samaritan woman, Lazarus, Man born blind, Cana wedding servant, Royal official.png",
      "assets/characters/Global Character Library/Joseph husband of Mary, Herod the Great, Mary of Bethany, Martha of Bethany.png",
      "assets/characters/Mark Character Library/Mark Crowd Sheet 5 - Passover Jerusalem Crowd.png",
      "assets/characters/Global Character Library/Jerusalem Believers v3.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure reusable group lineup for John support roles centered on Cana and household miracle scenes: head steward, bridegroom attendant, water-jar bearer, banquet server, female household attendant, and wedding guest witness.",
      "The head steward should read older, observant, responsible, and accustomed to supervising a feast.",
      "The bridegroom attendant should read as a younger formal celebration helper, not like a soldier or nobleman.",
      "The water-jar bearer should read strong and practical, suitable for miracle-at-Cana service scenes.",
      "The banquet server should read quick, capable, and feast-service oriented.",
      "The female household attendant should read composed, practical, and compatible with domestic service scenes without drifting into imported beauty standards.",
      "The wedding guest witness should read like a believable household or village guest who can be reused for reactions to signs and feast scenes.",
      "Keep all six clearly within the Hatam world and suitable for John banquet, hospitality, and household miracle pages."
    ].join(" ")
  },
  {
    id: "revelation-heavenly-court",
    title: "Revelation Group 01 - Heavenly Court and Messengers",
    outputRelativePath:
      "assets/characters/Revelation Character Library/Revelation Group 1 - heavenly court and messengers.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Hatam Jesus, Peter, Andrew, James son of Zebedee, John v2.png",
      "assets/characters/Luke Character Library/Luke Sheet 1 - Zechariah, Elizabeth, Simeon, Anna, Zacchaeus, Cleopas.png",
      "assets/characters/John Character Library/John Sheet 1 - Nicodemus, Samaritan woman, Lazarus, Man born blind, Cana wedding servant, Royal official.png",
      "assets/characters/Global Character Library/Jerusalem Believers v3.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure reusable lineup for Revelation heavenly roles: elder at the throne, scroll-bearing elder, radiant messenger, trumpet messenger, worshiping witness, and white-robed martyr witness.",
      "Keep the full lineup specifically Hatam/Papuan even though the scene roles are heavenly or symbolic.",
      "The elder at the throne should read dignified, wise, and worshipful rather than imperial.",
      "The scroll-bearing elder should feel learned and reverent, suitable for proclamation or unveiling scenes.",
      "The radiant messenger should read clearly as a heavenly messenger through bright clean clothing and calm authority, but not through imported European-angel styling.",
      "The trumpet messenger should read solemn and forceful, with proclamation posture and symbolic duty.",
      "The worshiping witness should read like a faithful believer caught up in heavenly praise, suitable for crowd-anchor scenes.",
      "The white-robed martyr witness should read peaceful, courageous, and vindicated, not ghostly or horror-like.",
      "Use white, cream, gold, soft blue, and clean luminous textile accents where appropriate, but preserve bold outlines, readable forms, and Hatam family resemblance."
    ].join(" ")
  },
  {
    id: "revelation-earthly-opposition",
    title: "Revelation Group 02 - Earthly Witness and Opposition",
    outputRelativePath:
      "assets/characters/Revelation Character Library/Revelation Group 2 - earthly witness and opposition.png",
    referenceImagePaths: [
      "assets/characters/Global Character Library/Roman soldiers  centurions  prison guards v2.png",
      "assets/characters/Acts Character Library/Gamaliel, Herod Agrippa I, Demetrius, Claudius Lysias, Felix, Festus v3.png",
      "assets/characters/Matthew Character Library/Matthew Group 1 - Magi and tomb guards.png",
      "assets/characters/Global Character Library/Jerusalem Believers v3.png"
    ],
    prompt: [
      sharedAnchor,
      "Create a six-figure reusable lineup for Revelation earthly roles: exiled elder witness, persecuted believer, steadfast woman believer, marketplace loyalist, imperial herald, and persecuting guard.",
      "This sheet should support Revelation scenes of endurance, pressure, compromise, public proclamation, and imperial hostility without turning anyone into fantasy villains.",
      "The exiled elder witness should read older, weathered, spiritually steady, and suitable for Patmos-style witness scenes.",
      "The persecuted believer should read resilient under pressure, with simple worn clothing and courage.",
      "The steadfast woman believer should read strong, faithful, and clearly Hatam/Papuan, not like a generic crowd extra.",
      "The marketplace loyalist should read like a socially integrated public conformist figure who can appear in pressure-to-compromise scenes.",
      "The imperial herald should read like a public enforcer or announcer with civic-authority cues rather than a full ruler.",
      "The persecuting guard should read disciplined and dangerous in continuity with existing Roman/authority sheets.",
      "Keep the entire lineup usable across symbolic city scenes, church endurance scenes, and persecution imagery while staying within the established comic-book realism."
    ].join(" ")
  }
];

const requestedIds = new Set(process.argv.slice(2));
const sheetsToRun =
  requestedIds.size === 0
    ? sheetDefinitions
    : sheetDefinitions.filter((sheet) => requestedIds.has(sheet.id));

if (sheetsToRun.length === 0) {
  throw new Error(
    `No matching sheet ids requested. Available ids: ${sheetDefinitions.map((sheet) => sheet.id).join(", ")}`
  );
}

const toAbsolute = (relativePath) => path.join(rootDir, relativePath);

const createImageInput = async (relativePath) => {
  const buffer = await fs.readFile(toAbsolute(relativePath));
  return new File([buffer], path.basename(relativePath), { type: "image/png" });
};

const generateSheet = async (sheet) => {
  const outputAbsolutePath = toAbsolute(sheet.outputRelativePath);
  await fs.mkdir(path.dirname(outputAbsolutePath), { recursive: true });

  const imageInputs = await Promise.all(sheet.referenceImagePaths.map(createImageInput));

  let result;
  try {
    result = await openai.images.edit({
      model,
      image: imageInputs,
      prompt: `${sheet.prompt} Use the provided reference image set as mandatory canon for visual language, facial family resemblance, costume trim, and lineup formatting.`,
      size: imageSize,
      quality: "high",
      output_format: "png"
    });
  } catch (error) {
    console.warn(
      `Reference-guided edit failed for ${sheet.id}; falling back to prompt-only generation.`,
      error instanceof Error ? error.message : error
    );
    result = await openai.images.generate({
      model,
      prompt: sheet.prompt,
      size: imageSize,
      quality: "high",
      output_format: "png",
      moderation: "auto"
    });
  }

  const imageBase64 = result.data?.[0]?.b64_json;
  if (!imageBase64) {
    throw new Error(`No image data returned for ${sheet.id}.`);
  }

  await fs.writeFile(outputAbsolutePath, Buffer.from(imageBase64, "base64"));

  return {
    id: sheet.id,
    title: sheet.title,
    outputRelativePath: sheet.outputRelativePath,
    outputAbsolutePath,
    prompt: sheet.prompt,
    referenceImagePaths: sheet.referenceImagePaths,
    generatedAt: new Date().toISOString()
  };
};

const results = [];
for (const sheet of sheetsToRun) {
  console.log(`Generating ${sheet.id}...`);
  results.push(await generateSheet(sheet));
}

await fs.mkdir(path.dirname(outputManifestPath), { recursive: true });
await fs.writeFile(
  outputManifestPath,
  `${JSON.stringify(
    {
      model,
      imageSize,
      generatedAt: new Date().toISOString(),
      results
    },
    null,
    2
  )}\n`
);

console.log(`Wrote manifest: ${outputManifestPath}`);
for (const result of results) {
  console.log(`${result.id}: ${result.outputAbsolutePath}`);
}
