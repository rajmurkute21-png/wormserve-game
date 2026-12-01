# Wormsurve — Modern Arcade Edition

A polished 2D arcade survival game built with **HTML5, CSS3, Vanilla JavaScript (ES6 Modules), HTML5 Canvas, Web Audio API, and LocalStorage**, designed to demonstrate the **FIFO (First-In, First-Out) Queue** data structure in real time.

---

## Overview

In **Wormsurve**, your worm is modeled as a genuine FIFO Queue. Every movement tick enqueues a new head segment at the **REAR** and—unless food is eaten—dequeues the oldest tail segment from the **FRONT**. Survive dynamic obstacles, collect glowing food orbs, and watch the live FIFO Queue visualizer update on every step.

---

## Features

- **Genuine $O(1)$ FIFO Queue Engine:** Custom `Queue` class (`enqueue()`, `dequeue()`, `peek()`, `peekRear()`, `size()`, `isEmpty()`) using a head-index pointer with zero per-tick array copying.
- **Live FIFO Queue Visualizer:** Real-time display of `FRONT` (oldest tail), `REAR` (newest head), and `ENQUEUE` / `DEQUEUE` / `RETAIN` operations.
- **Multiple Food Varieties:** Gold (`+1`), Amber (`+1`), and Coral (`+2`) food orbs with pulsing highlights, burst animations, and safe replacement spawning.
- **Dynamic Safe-Zone Walls:** Obstacles spawn in escalating waves with a head safety buffer and BFS flood-fill anti-trap validation so the player is never unfairly boxed in.
- **Game Modes & Speeds:**
  - **60s Survival** (countdown timer) & **Endless Survival** (count-up timer)
  - **Chill**, **Arcade Standard**, and **Turbo** speeds
- **Desktop & Mobile Controls:**
  - Desktop: Arrow keys, `WASD`, and `Spacebar` (Pause / Resume) with a 2-step turn buffer to prevent illegal 180° reversals.
  - Mobile: Touch-friendly D-Pad and canvas swipe gestures that prevent accidental page scrolling.
- **Web Audio API Synthesizer:** Synthesized SFX (button click, food chime, collision impact) and optional background synth pulse—never autoplayed before user interaction.
- **LocalStorage Persistence:** Saves per-mode personal best scores and user settings locally.

---

## Technologies

- **HTML5** & **Canvas API**
- **CSS3** (Custom properties, Grid/Flexbox, responsive media queries)
- **JavaScript (ES6 Modules)**
- **Web Audio API**
- **LocalStorage API**

---

## Game Rules

1. The worm moves continuously across the `20×12` checkerboard arena.
2. Each step creates a new head segment and **enqueues** it to the **REAR** of the queue.
3. If no food is eaten, the oldest tail segment is **dequeued** from the **FRONT**.
4. If food is eaten, the tail is **retained**, increasing the worm's length and score, and replacement food spawns.
5. Direct 180° opposite turns are blocked.
6. Colliding with arena boundaries, dynamic walls, or your own body ends the game.
7. In **60s Survival**, surviving until `00:00` completes the run.

---

## FIFO Queue Explanation

A **Queue** follows the **First-In, First-Out (FIFO)** principle—just like a line at a ticket counter:

- **FRONT (Oldest Tail):** The first segment added is the first segment removed (`dequeue()`) when the worm moves forward without eating.
- **REAR (Newest Head):** Every new head position is inserted at the back of the queue (`enqueue(newHead)`).
- **Growth on Eating:** When the worm eats food, `dequeue()` is skipped for that tick, so the queue size grows by `1`.

---

## Installation & Running Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/rajmurkute21-png/wormserve-game.git
   cd wormserve-game
   ```
2. Open the folder in **VS Code** and launch **Live Server** on `index.html` (or run any static server, e.g. `python -m http.server 5500`).
3. Open `http://localhost:5500` in your browser.

---

## How to Play

- **Start / Pause / Resume:** Click **START GAME** (or press `Spacebar` during gameplay to pause/resume).
- **Steer (Desktop):** Use **Arrow Keys** or **WASD**.
- **Steer (Mobile):** Use the on-screen **D-Pad** or **swipe** on the arena.
- **Settings:** Click **Settings** in the header to switch between **60s Survival** / **Endless**, change speed, or toggle **Background Music**.

---

## Deployment on Vercel (Static Hosting)

This project uses pure static files (`index.html`, `css/`, `js/`) with relative ES module paths and requires no build step:

1. Push your branch to GitHub.
2. Import the repository in [Vercel](https://vercel.com/).
3. Keep the **Framework Preset** as `Other` and leave **Build Command** and **Output Directory** empty (root).
4. Click **Deploy**.
