# still. — A little space to focus.

<p align="center">
  <a href="https://still-coral-ten.vercel.app/">
    <img src="https://img.shields.io/badge/✦_LIVE_DEMO-Visit_still.-20201E?style=for-the-badge" alt="Live Demo" />
  </a>
</p>

<p align="center">
  A quiet little corner of the internet to slow down, breathe, and get things done.
</p>

<p align="center">
  <a href="https://still-coral-ten.vercel.app/">Live Website</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/soorbu/still">GitHub Repository</a>
</p>

---

## ✦ The idea

We spend so much time trying to be productive that sometimes we forget to simply focus.

**still.** is a minimal, distraction-free Pomodoro timer designed to make focused work feel a little more peaceful.

Choose how long you want to focus, pick an ambient environment, press start, and let everything else wait.

No accounts. No dashboards. No productivity scores. Just you and the task in front of you.

## Features

- **Minimal Pomodoro Timer** — Start, pause, and reset your focus sessions.
- **Flexible Durations** — Choose from 15, 25, 45, and 60-minute presets or create your own custom duration.
- **Ambient Environments** — Set the mood with four immersive backgrounds:
  - Beach
  - Fireplace
  - Forest
  - River
- **Ambient Audio** — Matching background sounds with mute controls and looping playback.
- **Light & Dark Themes** — Switch between calm light and dark appearances.
- **Fullscreen Mode** — Remove distractions and give your timer the entire screen.
- **Screen Wake Lock** — Helps prevent your display from sleeping during an active focus session when supported by the browser.
- **Focus Completion Alarm** — An audio notification when your session ends.
- **Custom Time Picker** — Set hours and minutes using a scrollable picker.
- **Responsive Interface** — Designed to work across desktop, tablet, and mobile screens.

## ✧ Design philosophy

still. is built around a simple idea: **less interface, more intention.**

- No unnecessary features.
- No sign-up or user profile.
- No productivity tracking.
- No database.
- No cookies or analytics deliberately added by the application.
- Timer logic runs locally in your browser.

Your focus session should belong to you.

*Note: The hosting provider and browser may still process standard technical request data.*

## Built with

| Technology | Purpose |
|---|---|
| Next.js | React framework and application routing |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling and responsive layouts |
| Lucide React | Interface icons |
| HTML5 Audio & Video | Ambient environments and sound |
| Browser APIs | Fullscreen, Screen Wake Lock, and timer functionality |
| Vercel | Deployment and hosting |

## Getting started

Want to run still. locally?

### Prerequisites

- Node.js (v20 or later recommended)
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/soorbu/still.git
cd still
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the development server

```bash
npm run dev
```

### 4. Open the application

Visit [http://localhost:3000](http://localhost:3000) in your browser.

That's it. Take a breath and get started.

## Project structure

```text
still/
│
├── public/
│   ├── audio/
│   │   ├── alarm/
│   │   ├── beach/
│   │   ├── fireplace/
│   │   ├── forest/
│   │   └── river/
│   │
│   ├── images/
│   │   └── backgrounds/
│   │
│   └── videos/
│       ├── beach/
│       ├── fireplace/
│       ├── forest/
│       └── river/
│
├── src/
│   └── app/
│       ├── icon.svg
│       ├── globals.css
│       ├── layout.tsx
│       └── page.tsx
│
├── package.json
├── package-lock.json
└── README.md
```

## Media credits

The ambient background videos and visual assets are sourced from [Pexels](https://www.pexels.com/).

A little appreciation to the creators whose work helps make still. feel like a peaceful place to be.

Audio assets are credited to their respective sources and are subject to their individual licensing terms.

## Deployment

still. is deployed using [Vercel](https://vercel.com/).

Every deployment can be connected to the GitHub repository for continuous deployment.

**Live:** https://still-coral-ten.vercel.app/

## A final note

This project was created with the belief that productivity doesn't always have to be loud.

Sometimes, all you need is a little space, a little time, and the permission to slow down.

**Take your time. You're doing fine.**

---

<p align="center">
  Made with care, and a little bit of stillness. ♡
</p>

<p align="center">
  <sub>still. © 2026</sub>
</p>
