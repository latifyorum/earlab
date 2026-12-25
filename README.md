# EARLAB

English · [Türkçe](README.tr)

A browser-based ear training app with English and Turkish interfaces. Practice identifying EQ, compression, reverb, delay, level differences and stereo placement by listening.

[GitHub repository](https://github.com/latifyorum/earlab) · [Developer: latifyorum](https://github.com/latifyorum)

![EARLAB in-app screenshot of the EQ Mirror exercise showing A/B playback and EQ controls](docs/earlab-in-app.png)

## Features

- English by default, with an English / Türkçe selector in the footer. Your language preference is remembered.
- Switch languages during a round without resetting the question, settings, score or history.
- A/B comparison between original and processed audio.
- Frequency, filter, resonance and EQ matching exercises.
- Compressor, reverb, delay and distortion parameter identification.
- Pan, stereo width, spatial position and stem balance training.
- Three difficulty levels, timed EQ training, scoring and error analysis.
- Train with your own audio files; supported exercises use pink noise when no file is selected.
- Chance-adjusted round scores and difficulty-weighted total points.
- Local history of the last 500 rounds, with the latest 10 rounds and score changes displayed per module.
- Automatic difficulty based on completed rounds, with a manual override.
- Builds into a single HTML file.

## Getting started

Requires Node.js 22 LTS and npm.

```sh
git clone https://github.com/latifyorum/earlab.git
cd earlab
npm ci
npm run dev
```

Open the local address printed in the terminal.

## Usage

1. Choose English or Türkçe using the footer selector. The first visit defaults to English, regardless of your browser language. Your choice is saved for the same browser and site address.
2. Choose an exercise and difficulty.
3. Optionally load an audio file supported by your browser. Kit Cut requires a drum recording; Balance Memory requires 2–6 aligned stems. Only the first 30 seconds of uploaded audio are used.
4. Start a round and listen to B for at least 0.8 seconds before answering. Audition B again after changing matching controls. This measures how long B stays selected; it cannot verify that you physically hear it.
5. Review your answer feedback and round results.
6. Choose **Retry mistakes** on the results screen to revisit missed questions with the same audio source and target settings. Retry rounds are untimed. The app uses regular rounds to update total points, round history and automatic difficulty.

Audio files are processed entirely in the browser. There is no upload server or account system. Language, points and history are tied to the browser and site address. Clearing site data resets them. If storage is unavailable, the language choice remains active for the current session. Previous total points are preserved, but old rounds cannot be reconstructed because their details were not stored.

## Scoring and progress

The round score is `max(0, (raw average − blind baseline) / (100 − blind baseline) × 100)`. Correction is applied to the round average, rather than to individual answers. Answer feedback shows the raw score; round results show the adjusted score and baseline. Baselines come from 40,000 silent simulated questions with unchanged initial controls; multiple-choice questions use uniform guessing. The Balance Memory baseline also depends on stem count. Baselines are approximate, so short rounds can still be affected by chance.

Sprint scores are additionally multiplied by `min(answers / 10, 1)`: a single perfect answer scores at most 10/100. The clock only runs while waiting for an answer. At the end of a round, `round score × answer count × difficulty multiplier` is added to the total. Multipliers are 1 for easy, 1.5 for medium and 2 for hard. **End round** also saves points and history; closing the tab does not save an unfinished round.

Automatic difficulty works separately for each module. If the last three completed rounds at the same level average at least 75, difficulty increases by one level; below 30, it decreases by one level. Rounds ended early do not affect this decision. Moving the difficulty slider disables automatic selection.

## Tests

```sh
npm test
npm run build
npm run calibrate
```

`npm test` covers scoring, the listening gate, persistent records, target ranges, adaptive difficulty and localization. `calibrate` regenerates the versioned `src/blindBaselines.ts` table with a fixed random seed after question generation changes; it does not render audio.

The browser tests require Playwright and Microsoft Edge. With Playwright installed, run `npm run test:ui`. To use an existing installation elsewhere, set `PLAYWRIGHT_MODULE_PATH` to its package directory. Set `BROWSER_CHANNEL` to choose a different browser channel. Tests mute audio and use a fake decoder for upload flows; they do not validate audio perceptually.

## Build

```sh
npm run build
```

This runs TypeScript checks and bundles the app into `dist/index.html`. Open that file in a browser or publish it on a static host. Starting audio requires a user interaction.

## Project structure

```text
src/
  audio.ts          Audio engine
  audio/            Audio processing and effects
  exercises/        Exercise definitions and question generation
  ui/               Interface components
  main.ts           Application flow
  i18n.ts           Language preference and English / Turkish messages
  points.ts         Persistent total points
  progress.ts       Round history and adaptive difficulty
  listening.ts      B listening-duration gate
  blindBaselines.ts Blind-guess calibration
  statistics.ts     Scoring and error analysis
  style.css         Styles
tests/              Regression tests
scripts/            Calibration script
index.html          Application markup
vite.config.ts      Single-file build configuration
```

Tests and scripts are versioned in Git. `node_modules/`, `dist/` and `work/` (legacy local tools) are ignored. Use Git history instead of creating new `before-*.html` backups. `package-lock.json` is committed for reproducible dependency installation. Clone the repository to retain its history; source ZIP archives do not include `.git`.

## Contributing and reporting issues

[Open an issue](https://github.com/latifyorum/earlab/issues) with your browser version, exercise and reproduction steps. Run `npm test` and `npm run build` before submitting changes. UI translations live in `src/i18n.ts`; keep placeholders consistent between languages.

## License

[MIT](LICENSE) — Copyright (c) 2026 latifyorum.
