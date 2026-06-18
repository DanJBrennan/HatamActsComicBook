# Hatam Bible Comics Repo Rules

## Purpose
- This project supports the Hatam Bible Comics workflow for reviewing scripture text, preserving visual continuity, and preparing comic-page image generation for Acts and related Bible-book projects.

## Canon Sources
- Treat these files as the canonical source of truth for the Hatam visual universe:
  - `assets/character-bible.md`
  - `assets/style guide/hatam-visual-style.md`
  - `assets/style guide/costume-rules.md`
  - `assets/style guide/naming-rules.md`
  - `assets/style guide/art-production-rules.md`
  - all images under `assets/characters/`
- The requested path `assets/style guide/prompt-templates.md` is not currently present. Until it exists, use the prompt-template sections inside `assets/character-bible.md` plus the available style-guide files.

## Character Continuity
- Established characters must not be redesigned.
- Jesus, the Twelve, Paul, Acts characters, Mark characters, and reusable group archetypes must use their existing reference sheets/images.
- Reuse the correct existing identity when names are easy to confuse:
  - John son of Zebedee vs. John the Baptist vs. John Mark
  - James son of Zebedee vs. James son of Alphaeus vs. James brother of Jesus
  - Philip the Apostle vs. Philip the Evangelist
  - the three Ananias figures
  - Herod Antipas vs. Herod Agrippa I vs. Agrippa II

## Scripture Safety
- Do not invent Hatam Scripture text.
- Hatam text may only come from approved verified Scripture sources.
- If Hatam text is not verified, leave it blank or mark it as pending.

## Prompt Rules
- Every image prompt must preserve the established Hatam/Papuan comic-book style.
- Keep prompts aligned with the canon: clean comic-book illustration, bold black outlines, warm cel-shaded colors, bright readable lighting, no photorealism, no harsh shadows, and no redesigning established characters.

## Asset Organization
- Canon reference sheets currently live under:
  - `assets/characters/Global Character Library/`
  - `assets/characters/Acts Character Library/`
  - `assets/characters/Mark Character Library/`
- Group archetype sheets are also canonical and must be preserved even when they live inside those book/global library folders.
- Do not rename, overwrite, or delete canonical reference images unless the user explicitly asks for a managed migration.

## Build Commands
- `npm run dev`
- `npm run dev:all`
- `npm run server`
- `npm run build`
- No lint or test script is currently defined in `package.json`.
