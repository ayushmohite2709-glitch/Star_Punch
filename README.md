# Star_Punch
Star Punch! — a retro 90s comic-style 3D pixel space shooter (Three.js + React + PWA). Endless waves, boss fights, 5 unlockable ships, touch + keyboard controls, installable and playable offline.

# Star Punch! 🚀

A retro 90s comic-style **3D pixel space shooter** built with **Three.js + React + Vite + Tailwind CSS**, packaged as an installable **PWA** that works offline.

![License](https://img.shields.io/badge/license-MIT-green) ![PWA](https://img.shields.io/badge/PWA-installable-blue) ![Three.js](https://img.shields.io/badge/Three.js-r160-orange)

## Features

- **Fixed flow:** Wave → Wave → Boss → repeat, endlessly. One boss at a time, alone.
- **Next-wave preview:** the coming wave drifts in from far behind while you fight.
- **No-pass combat:** enemies hold a fixed range and weave predictably — you must destroy every ship to advance.
- **5 selectable spacecraft** (NOVA, VIPER, FALCON, PHANTOM, TITAN) with unique liveries, unlocked by clearing bosses. Ships also repaint to each wave's theme and gain visible tier upgrades.
- **Item buffs** (stationary pickups you fly to): Health (+1 HP), AEGIS shield (wireframe bubble, 6s immunity), Wing (5-shot spread, 10s), Rapid Fire (+50%, 8s), Bomb (+1 inventory), Triple, Slow-Mo, 2× Score.
- **Detailed crosshair** with exact shot convergence.
- **8 living planet types** (Saturn, Jupiter, Earth, Neptune, Uranus, Venus, Mars, Mercury…) as pure background.
- **Chiptune music + SFX** synthesized with WebAudio, including a boss sting.
- **Mobile-first:** direct finger-follow controls (no joystick), fullscreen, wake-lock, safe-area HUD.
- **PWA:** installable, offline service worker, custom icon.

## Controls

| Action | Touch / Mouse | Keyboard |
|---|---|---|
| Move + fire | Hold anywhere (ship follows finger) | WASD / Arrows + Space |
| Bomb | 💣 button | B / X |
| Pause | ❚❚ button | P / Esc |
| Fullscreen | ⛶ button | F |
| Mute | 🔊 button | M |

## Run locally

```bash
npm install
npm run dev      # dev server
npm run build    # production build -> dist/
npm run preview  # preview the build

