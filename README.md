# ODESZA "The Comet" — Knockout Championship

A retro, 8-bit style boxing game made just for Odesza. A phone or tablet camera
watches her throw real punches, lean, duck and block, and the cartoon boxer on
screen does the same. It's an original game inspired by classic arcade boxing.

**Play it:** https://denversmallbizchamber-pixel.github.io/odesza-knockout/

## Quick start

1. Open the link on a phone or tablet in **Safari (iPhone/iPad)** or **Chrome (Android)**.
2. Tap **TAP TO START** and allow the camera.
3. Prop the device up at about chest height. Stand **6–8 feet back**, so the
   camera sees you from your head down to your waist.
4. Follow the **Camera Check** and the 8-step **Training** (about one minute).
   Training learns how *her* punches look, so detection works much better afterwards.
5. Fight! Beat each opponent to unlock the next. There are five, ending with
   the champion, Lyra "Lightning" Voltz.

Tip: on iPhone/iPad, tap Share → **Add to Home Screen**. It then opens fullscreen like a real app.

## How to fight

| Move | With the camera | Keyboard |
|---|---|---|
| Punch | Throw a punch straight at the screen | Z / X |
| Dodge | Lean left or right | ← / → |
| Duck | Bend your knees, dip down | ↓ |
| Block | Both gloves up in front of your eyes | ↑ |
| Star punch | One fist high in the air (needs a ★) | Space |

- Each opponent **winds up** before every attack, and the screen tells you
  whether to dodge or duck. Dodge, then punch right away while they're open.
- Punch **just as they start winding up** to earn a ★ star (max 3).
  Getting hit costs a star.
- In menus: left punch = up, right punch = down, fist high in the air = pick.

## Putting it on the TV

- **Best: a cable.** An HDMI adapter (Lightning/USB-C to HDMI) mirrors the
  screen to the TV with no delay.
- **Wireless:** AirPlay Screen Mirroring (iPhone/iPad → Apple TV or an
  AirPlay TV) or Chromecast / Cast screen (Android). Wireless mirroring adds
  a short delay, so turn on **Settings → TV MODE (WIRELESS)**. It gives her
  extra time to react.
- The game fills any screen shape. Keep the phone or tablet facing her, and
  look at the TV.

## Settings worth knowing

- **Punch sensitivity:** if punches get missed, set it to HIGH. If the game sees
  punches she didn't throw, set it to LOW.
- **Motion meters:** shows live bars for punch, lean and duck. Useful when tuning.
- **Announcer says:** how the announcer pronounces her name.
- **Retrain my moves:** run training again, for example in a new room or with a new camera angle.
- **Difficulty:** EASY / NORMAL / HARD.
- **My Boxer:** name, nickname, skin tone, hair, outfit, glove colour and coach name.

## Privacy

All motion tracking runs **on the device**, using Google's open-source
MediaPipe pose model, which is included in this repository. No video or images are
recorded, saved or sent anywhere. Progress is stored only in the browser
(localStorage) on that device.

## For tinkerers

Plain HTML + JavaScript with no build step. Any static web server works, but the camera
needs `https://` or `localhost`.

```
python3 -m http.server 8000   # then open http://localhost:8000
```

- `js/config.js`: default name, nickname, coach, colours
- `js/opponents.js`: the five opponents, with their moves, lines and stats
- `js/fight.js`: fight rules and timing
- `js/pose.js`: punch, lean, duck and block detection from the camera
- `js/art.js`, `js/gfx.js`: pixel-art drawing
- `js/audio.js`: chiptune music, sound effects, announcer voice

Characters, art and music are original. MediaPipe is © Google, Apache 2.0
(see `vendor/mediapipe/LICENSE`).
