# Wine Quiz App

An interactive React web application for learning wine categories and varietals through various quiz modes.

**Live Demo:** [https://wine-quiz.tth.dev/](https://wine-quiz.tth.dev/)

## Features

### Daily and focused practice
- **The Daily Pour** offers five questions based on the local date, enabled modes and difficulty. Replays with the same settings keep the same questions and preserve the first completed score for the day.
- Choose a mode on Home to start a round immediately, or use **Custom quiz** to pick a mix of modes, categories and length.
- **Retry Mistakes** repeats only missed questions in their original modes. Style reviews continue to target the specific wines missed.
- Save missed wines to the study list directly from the results page. Replays and retries count toward practice accuracy.

### Quiz Modes
- **Category Match**: Match wines to their style category (e.g., "Gamay" → Light-Bodied Red)
- **Wine Selection**: Select all wines belonging to a category (multi-select)
- **Quick Fire**: Rapid true/false questions with 10-second timer
- **Description Match**: Match style descriptions to categories
- **Odd One Out**: Find the wine that doesn't belong among 4 options
- **Origin Match**: Match wines to their country/region of origin

### Audio Pronunciation
- Tap a speaker in Study or a quiz to hear the wine name. Each short [synthetic clip](public/audio/credits.txt) loads on demand.
- Study shows an approximate spelling for English readers. Capital letters mark emphasis and `(n)` marks a nasal vowel. Notes explain tricky sounds and common variants.
- If a clip is unavailable, the browser tries speech synthesis in the language of the name. Offline playback and accent depend on the device's voices. The written guide remains available in Study.

### Progress Tracking
- Spaced repetition (SM-2 algorithm) for optimal review scheduling
- Exact style-category review sessions for wines that are currently due
- Per-wine and per-category progress tracking, with accuracy and practice shortcuts by mode
- Daily streak tracking
- Practice coverage and accuracy tracked from new answers
- Progress export/import as JSON

### Study Mode
- Browse all wines organized by category
- View pronunciation, origin, and style descriptions
- Search wines, origins and styles without typing accents
- Mark wines as "known" or "need to study" and move through the matching wines with Previous and Next
- Start a style review from the study list or any filtered set of wines

### Settings
- Dark mode support
- Adjustable difficulty (3/4/5 options per question)
- Enable/disable specific quiz modes
- Configurable questions per session (5/10/15/20)
- Reset progress with confirmation

## Data Architecture

Wine data is loaded from JSON files in `/public/data/`. Publish changes to these files with the app.

- `wines.json`: Wine categories, varietals, origins, and descriptions
- `pronunciations.json`: Written guides, audio filenames, pronunciation notes, and backup speech settings

Progress is saved in this browser's localStorage. If the browser blocks storage or runs out of space, you can still play. Use **Export now** in the warning banner to save a backup before closing or reloading the page.

## Tech Stack

- **React 19** with hooks
- **Vite** for fast development and building
- **CSS** with CSS variables for theming
- **localStorage** for persistence

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run the test suite once
npm test

# Run tests with the coverage gate
npm run test:coverage

# Preview production build
npm run preview
```

## Validation

Run the full local validation set before opening a pull request:

```bash
npm run lint
npm test
npm run test:coverage
npm run build
```

Use `npm run test:watch` while developing. Coverage gates the quiz configuration,
session engine, progress migration, speech controls, and the UI paths changed by
the reliability work.

## Project Structure

```
wine-quiz-app/
├── public/
│   ├── audio/                  # Pronunciation clips and credits
│   └── data/
│       ├── wines.json          # Wine data
│       └── pronunciations.json # Pronunciation guides
├── src/
│   ├── components/
│   │   ├── App.jsx             # Main app component
│   │   ├── Navigation.jsx      # Bottom navigation
│   │   ├── Home.jsx            # Home screen
│   │   ├── QuizEngine.jsx      # Quiz controller
│   │   ├── QuizModeSelector.jsx
│   │   ├── QuizResults.jsx
│   │   ├── StudyMode.jsx
│   │   ├── ProgressDashboard.jsx
│   │   ├── Settings.jsx
│   │   └── SpeakButton.jsx     # Pronunciation playback button
│   ├── quizModes/
│   │   ├── CategoryMatch.jsx
│   │   ├── WineSelection.jsx
│   │   ├── QuickFire.jsx
│   │   ├── DescriptionMatch.jsx
│   │   ├── OddOneOut.jsx
│   │   └── OriginMatch.jsx
│   ├── hooks/
│   │   ├── useWineData.js      # Fetch and cache wine data
│   │   ├── usePronunciation.js # Look up a wine's pronunciation
│   │   ├── useProgress.js      # Manage localStorage progress
│   │   └── useSpacedRepetition.js
│   ├── utils/
│   │   ├── shuffleArray.js
│   │   ├── calculateMastery.js
│   │   └── speak.js            # Audio playback with speech synthesis fallback
│   ├── styles.css              # All styles
│   └── main.jsx                # Entry point
└── index.html
```

## Wine Categories Included

- **Sparkling**: Cava, Champagne, Lambrusco, Prosecco
- **Light-Bodied White**: Albariño, Grüner Veltliner, Muscadet, Pinot Gris, Sauvignon Blanc, Soave, Vermentino
- **Full-Bodied White**: Chardonnay, Marsanne Blend, Sémillon, Viognier
- **Aromatic White**: Chenin Blanc, Gewürztraminer, Muscat Blanc, Riesling, Torrontés
- **Rosé**: Rosé
- **Light-Bodied Red**: Gamay, Pinot Noir
- **Medium-Bodied Red**: Barbera, Cabernet Franc, Carignan, Carménère, Grenache, Mencía, Merlot, Montepulciano, Negroamaro, Rhône/GSM Blend, Sangiovese, Valpolicella Blend, Zinfandel
- **Full-Bodied Red**: Aglianico, Bordeaux Blend, Cabernet Sauvignon, Malbec, Mourvèdre, Nebbiolo, Nero d'Avola, Petit Verdot, Petite Sirah, Pinotage, Syrah, Tempranillo, Touriga Nacional
- **Dessert**: Madeira, Marsala, Port, Sauternes, Sherry, Vin Santo

## Updating Wine Data

Edit the JSON files in `/public/data/` to add or modify wines:

```json
// wines.json - Add a new wine to a category
{
  "id": "light-white",
  "name": "Light-Bodied White Wine",
  "wines": [
    { "name": "New Wine", "origin": "Country" }
  ]
}

// pronunciations.json - Add pronunciation
{
  "pronunciations": {
    "New Wine": {
      "simple": "NEW WINE",
      "lang": "en-US",
      "audio": "new-wine.mp3"
    }
  }
}
```

Match the wine name exactly, including accents. Choose a language tag for how the name is spoken, which may differ from the country of production. Add the matching MP3 in `public/audio/` and update the credits. Optional `tip` text appears in Study. Use `spoken` to clarify a name for backup speech, for example to spell out an acronym.

Listen to each new clip alongside its written guide. The current guides were cross-checked using [WikiPron](https://github.com/CUNY-CL/wikipron/tree/master/data/scrape), [ipa-dict](https://github.com/open-dict-data/ipa-dict), and [eSpeak NG](https://github.com/espeak-ng/espeak-ng) where applicable. Individual words may have multiple accepted pronunciations.

## Offline Support

Once the app has loaded, it can use a saved wine library from localStorage if data requests fail. An offline indicator appears when disconnected. Refresh the library from Settings when back online.

## Mobile First

Designed primarily for mobile use while reading a wine book, with responsive layout for larger screens.

## Deploying to Vercel

1. Go to [vercel.com](https://vercel.com) and import this repository
2. Vercel auto-detects Vite and configures build settings
3. Click **Deploy**

For the existing live site, a push to `main` triggers a production build in Vercel. Run the validation commands before pushing.

No environment variables required - the app uses static JSON files and localStorage.
