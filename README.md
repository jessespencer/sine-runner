# Sine Runner

[Play Sine Runner](https://jessespencer.dev/sine-runner/)

The Hush stole the city's music. Milo, a kid with a perfect ear, can still hear it in the rooftops. Recover four cassette tapes across Sunset FM, Echo Heights, and Midnight Tower, then face the Hush and play an encore.

## Play locally

Open `index.html` in a modern browser, or serve the project from its root.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000) and select **Start Game** for the campaign or **Jam with Milo** to start the full band immediately, even if the campaign is muted. Tap the piano keys or press 1–8. Free play leaves your best score and campaign sound setting untouched. There are no packages, build steps, or remote assets.

Each jam and post-boss encore starts at 110 BPM. Use **Slower** and **Faster** to adjust the tempo from 60 to 180 BPM in steps of 5 without restarting the song. The campaign tempos stay the same.

| Action | Keyboard |
| --- | --- |
| Move | Left / right arrows or A / D |
| Jump | Space, W, up arrow, or Z. Hold for height. |
| Fire | Hold X or J |
| Dash | C or Shift |
| Pause or resume | Esc |
| Toggle sound | M |
| Play notes in the jam or encore | 1–8 |
| Slow down or speed up the jam or encore | − or + |

Touch controls appear as Milo learns each move. The title screen has instructions, sound, and display settings. The interface follows your system theme by default. The city changes color as you progress.

## Build the track

| Tape | Music | New move |
| --- | --- | --- |
| 1 | Drums | Shoot pulses. Shots fired on the gold flash deal double damage. |
| 2 | Bass | Jump again in the air. |
| 3 | Arpeggio | Dash across wide gaps, even in midair. Land to recharge. |
| 4 | Lead synth | Fire a three-way chord. |

Each gold note and each blue note left by a defeated enemy records a pitch into the current step of a repeating 16-step riff. The riff follows the chord changes. Every eight gold notes also restore one heart.

If Milo falls, he loses a heart and returns to a checkpoint. At zero hearts, choose **Try Again** to keep the tapes, notes, and riff. After the boss, use the on-screen keys or number row to jam over your track. The browser saves your best winning note count and display and audio preferences locally.

## Code

- `game.js` contains the fixed 60 Hz simulation, hand-built stages, controls, and menus.
- `art.js` draws the pixel sprites, type, and layered skyline on Canvas.
- `music.js` synthesizes the score and sound effects with Web Audio.
- `style.css` styles the controls, dialogs, and themes.

## Deployment

Merging to `main` runs the GitHub Pages workflow. It checks the JavaScript and publishes the game at `/sine-runner/` under the account's custom domain. Keep asset URLs relative and add any new runtime files to the workflow's copy step.
