# stxmath (by stxedu)

A friendly, fast, web-based math fluency app for **Grade 1** and **Grade 2** — inspired by XtraMath's timed fluency sprints, but warmer, more adaptive, and with visual models that actually help.

Built with **SolidJS + TypeScript + Vite**. Scores and progress are stored **100% locally on the device** (IndexedDB with a localStorage mirror + JSON backup export/import) — no accounts, no backend, no tracking.

## Run it

```bash
npm install
npm run dev        # start dev server at http://localhost:5175 (auto-picks next free port if busy)
npm test           # run unit tests (curriculum generators + progress/mastery/storage)
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build locally (http://localhost:4173, auto-fallback)
```

> **Ports & LAN access:** stxedu defaults to port **5175** (not Vite's crowded 5173) with `strictPort: false`, so if 5175 is busy it automatically moves to 5176, 5177, etc. — always open the exact `Local:` URL printed in the terminal. By default it binds to `localhost` so other apps using IPv4/IPv6 loopback (like another Vite project on 5173) can't hijack the URL. To test on your phone over Wi-Fi, run `npm run dev -- --host`.

> If `npm install` skips postinstall scripts (npm allowScripts policy) and `vite` complains about `esbuild`, run `node node_modules/esbuild/install.js` once.

## What's inside

### Curriculum (12 topics + Daily Mix)
- **Grade 1:** Adding to 10, Subtracting within 10, Adding to 20, Subtracting within 20, Place Value (tens & ones), Missing Numbers / Number Bonds.
- **Grade 2:** Adding within 100, Subtracting within 100, Place Value (hundreds, tens & ones), Skip Counting, Intro Multiplication, Word Problems.
- **3 adaptive difficulty bands** per topic. Difficulty steps up after a streak of fluent correct answers and steps down quickly after repeated misses.
- **Daily Mix** blends a grade's 6 topics, weighted toward topics with lower mastery and avoiding back-to-back repeats of the same skill.
- **Fact Mastery Maps** (interactive grids for addition/subtraction to 10 and 20 and multiplication facts) track every fact individually: *Not tried → Practicing → Mastered* (and flags *needs review* if a mastered fact is missed later). Kids can practice just their unmastered or tricky facts ("Focus practice").

### Time-based fluency loop
- **1, 3, or 5-minute session countdowns** (default configurable per learner / in Grown-ups settings).
- **Fluency pacing:** a per-question fluency bar (default 8s, adjustable to 5s or 12s). Answering correctly within the target without a hint earns a fluency star (+2 stars; other correct answers +1) and builds Fact Mastery. Using the visual-model hint never blocks learning — it just pauses the fluency star for that question.
- **Smart retries:** missed questions re-enter the queue 4–6 questions later (up to twice) so kids get the win of a second-try success. Getting one right later marks it resolved in the session summary.
- **Countdown 3-2-1 start**, wall-clock session timer that auto-pauses when the tab is hidden or the pause dialog is open (Esc / Enter shortcuts), and full keyboard support (number keys, Backspace, Enter, Space, Esc) alongside a tactile on-screen keypad.
- **Missed-question review** with friendly step-by-step tips on the post-session Summary screen.
- **Read-aloud** (`speechSynthesis`) and gentle **Web Audio chimes** (toggleable sound, reduced-motion friendly animations).

### Progress, learners & grown-ups
- **Mastery % and 5 levels per topic** (Explorer → Builder → Achiever → Star → Champion), plus grade-level progress.
- **Daily practice goal ring** (default 10 min/day, adjustable 5–20 min), daily streak tracking, total stars, badges, and recent session history.
- **Multiple learner profiles** on one device (each with their own grade, progress, fact mastery, sessions, and daily goal), instant switching, and add/delete/rename.
- **Grown-ups report:** 14-day activity bar chart, per-topic mastery and fact-map shortcuts, recent sessions with accuracy/fluency/best streak, and missed-fact insights.
- **Local-first persistence:** IndexedDB (`stxedu-db`) mirrored to `localStorage`, `pagehide` sync flush, session history capped at 160 per learner. **Download backup (.json)** and **Restore backup** in Grown-ups → Settings & backup, plus a two-step "Erase all data" control.

## Project structure

```
src/
  App.tsx                  # Root store (Solid createStore + produce), routing, modals, persistence
  types.ts                 # Domain types (Learner, Question, TopicProgress, SessionRecord, ...)
  curriculum.ts            # 12 topic definitions, 3-band procedural generators, fact grids, tips, visuals
  progress.ts              # Mastery scoring, levels, fact mastery rules, streaks, formatting helpers
  storage.ts               # IndexedDB + localStorage persistence, sanitization, JSON import/export
  sound.ts                 # Web Audio chimes and speechSynthesis read-aloud
  curriculum.test.ts       # Property-style tests: 90,000 generated questions verified across all bands
  progress.test.ts         # Unit tests: mastery math, fact mastery, streaks, backup validation
  components/
    Dashboard.tsx          # Main learner dashboard, Daily Mix hero, topic cards, stats & badges
    TopicModal.tsx         # Session length picker, band path, focus/unmastered practice entry
    FactMatrix.tsx         # Interactive Fact Mastery Map grid + targeted practice
    PracticeSession.tsx    # Timed session engine, adaptive bands, retries, hints, keypad, pause
    Summary.tsx            # Post-session metrics, level-ups, mastered facts, missed-question review
    ParentModal.tsx        # Grown-ups progress report, settings, backup & learner management
    Onboarding.tsx         # First-run welcome and learner profile switching / creation
    VisualModel.tsx        # Ten-frames, base-10 blocks, arrays, number lines, compare bars, groups
    Icon.tsx               # Inline SVG icon set and brand mark
  index.css                # Complete design system, responsive layouts, reduced-motion rules
```

## Future ideas (stxedu umbrella)
- **Reading & Science** subjects (currently shown as "coming soon" tabs in the header and onboarding).
- Optional cloud sync / parent PIN gate later if multi-device sync is wanted, keeping local-first storage as the offline default.
