# Hatam Bible Comics

This app supports the Hatam Bible Comics production workflow for scripture review, continuity-safe image prompting, and comic-page verification.

## Canon Assets
- Character reference sheets live under `assets/characters/`.
- Current canonical folders are:
  - `assets/characters/Global Character Library/`
  - `assets/characters/Acts Character Library/`
  - `assets/characters/Mark Character Library/`
- Canon rules and continuity notes live in:
  - `assets/character-bible.md`
  - `assets/style guide/hatam-visual-style.md`
  - `assets/style guide/costume-rules.md`
  - `assets/style guide/naming-rules.md`
  - `assets/style guide/art-production-rules.md`

## Adding Character Sheets
- Add new individual-character sheets only when the character does not already exist in the canon.
- Keep the original source image unchanged.
- Place the sheet in the matching canonical library folder: global, Acts, or Mark.
- Update `assets/character-bible.md` with:
  - precise character name
  - reference-sheet filename
  - description and continuity notes
  - related chapter usage
- Update `src/data/characterCatalog.ts` so the browser and prompt builder can see the new sheet.

## Adding Group Sheets
- Add new group sheets only for missing reusable archetypes.
- Keep group sheets in the appropriate canonical library folder and preserve the Hatam/Papuan comic-book style.
- Update `assets/character-bible.md` with archetype names, usage notes, and related scenes.
- Update `src/data/characterCatalog.ts` with the sheet metadata and archetype entries.

## Prompt Templates
- Use the prompt-template sections inside `assets/character-bible.md`.
- A separate file at `assets/style guide/prompt-templates.md` was requested in project rules but is not present right now.
- In the app, use the prompt builder to start from the canonical style and continuity reminders instead of writing prompts from scratch.

## Naming Safety
- Always use precise identities in prompts, filenames, and notes.
- Common confusion pairs:
  - John son of Zebedee vs. John the Baptist
  - James son of Zebedee vs. James brother of Jesus
  - Philip the Apostle vs. Philip the Evangelist
  - John Mark vs. John son of Zebedee
  - the three Ananias figures
  - Herod Antipas vs. Herod Agrippa I vs. Agrippa II

## Text Safety
- Do not invent Hatam Scripture text.
- Hatam text must come only from approved verified Scripture sources.
- If Hatam text has not been verified, leave it blank or mark it as pending.

## Commands
- `npm run dev`
- `npm run dev:all`
- `npm run server`
- `npm run build`
- `npm run print:prep:a4`

## Print Prep
- `npm run print:prep:a4` converts the approved page PNGs under `approved-images/` into A4-sized `2480x3508` 300 dpi images.
- `npm run print:prep:mixam-b5` converts the approved page PNGs into `6.9" x 9.8"` pages with `0.125"` bleed built in, producing `2145 x 3015` 300 dpi images for Mixam.
- Output is written to `print-prep/a4/<language>/<page-folder>/`.
- The source art is centered and upscaled, and the narrow width gap is filled by extending the page edges instead of stretching the full composition.
- `npm run print:pdf` assembles the prepared A4 pages into printer-friendly PDFs under `output/pdf/`.
- The PDF step writes both a full-book PDF and an interior-only PDF for each language, plus a manifest with page counts.
- You can point `npm run print:pdf` at another prepared-output root by running the Python script directly with `--source-root`.
- To limit output to one language, run:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\prepare-a4-pages.ps1 -Language english
```

- To overwrite existing prepared pages, add `-Overwrite`.
