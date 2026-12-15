# Kora — Small steps, daily rhythm

A modern, minimalist, mobile-first Habit Tracker built with **Expo (React Native + TypeScript)** for **iOS & Android** (with the original standalone web prototype preserved in `web-prototype/index.html`).

## Features

- **Warm Cream + Deep Emerald Design System** — Borderless cards (`20px` radius), warm cream Light Mode (`#FAF7F2`) + Dark Mode (`#0D1117`), soft 8% icon tints, and `Plus Jakarta Sans` with `tabular-nums`.
- **Vertical Progress Line Timeline (Today Screen)** — Habits flow along an animated progress line grouped into **Anytime**, **Morning**, **Afternoon**, and **Evening**, with a live **Now** indicator, 1-tap check-in, quantitative counters, and **Skip / Rest Day** streak protection.
- **Read-Only Future Dates** — Upcoming days show planned habits cleanly without check-in, increment, or rest-day actions.
- **Interactive Calendar** — Separate weekday labels, circular date buttons with semantic completion dots, week navigation arrows, and an expandable **Monthly Calendar** view.
- **Roaring Flame Streak Celebration & Per-Habit Cheers** — Native confetti bursts, floating habit completion banners, full-screen Streak Celebration overlay with animated multi-tongue flame, and `expo-haptics` tactile feedback.
- **Insights Screen** — 2×2 Bento summary cards, **Capsule Consistency Chart**, and a 4-level emerald **30-day Heatmap** (tap any day to open the full **Day Detail** sheet).
- **Minimalist Habit Creator** — Centered hero icon with floating pencil edit badge opening a unified Color & Icon drawer, borderless inline title, sliding segmented controls (white thumb + brand text), and weekday frequency selector.
- **Bilingual (VI / EN)** & Offline-first persistence via `AsyncStorage`, pre-populated with 5 habits and 30 days of realistic history.

## Branches

- **`main`** — Expo (React Native + TypeScript) source for iOS, Android, and Expo Web (`npm run web` or Vercel via `vercel.json`).
- **`web`** — Dedicated branch for instant web testing (static web build ready for GitHub Pages / Vercel preview).

## Getting Started

```bash
npm install
npx expo start
```

- Scan the QR code with **Expo Go** on iOS or Android to preview immediately on your phone.
- Run `npm run web` to test the Expo app in a desktop or mobile browser.
- Run `npx expo export --platform web` to generate a production static bundle in `dist/`.

## Publishing to Google Play & Apple App Store (EAS Build)

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform all
eas submit --platform all
```

> The original single-file HTML prototype is preserved at [`web-prototype/index.html`](./web-prototype/index.html).
