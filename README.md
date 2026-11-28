# Lily Pad Legend

Lily Pad Legend is a Frogger-style arcade game by Joel John of Omnific Tech Labs. Guide a frog through traffic, ride logs and turtles across the river, and hop onto an empty lily pad before the clock runs out.

## Play locally

Download [Frogger_Legends.html](./Frogger_Legends.html) using GitHub’s **Download raw file** button, then open the saved file in a browser. Choose a difficulty and select **Start Hopping**. The HTML file contains the game, artwork, and sound generation. It runs without a build step or package installation and requests its typefaces from Google Fonts.

## Controls

| Action | Control |
| --- | --- |
| Hop one square | Arrow keys, WASD, the on-screen D-pad, or a swipe on the board |
| Pause or resume | P or the pause/resume button |
| Toggle sound | M or the sound button |
| Choose and activate a button | Tab to focus it, then press Enter or Space |
| Start, play again, or resume when no button has focus | Enter |
| Restart the current run at level one | Restart button |

You can queue one hop while airborne. The frog must survive its landing before the queued hop begins.

## Difficulty and scoring

| Mode | Empty pads needed per level | Starting speed |
| --- | ---: | ---: |
| Easy | 1 | 0.80× |
| Medium | 2 | 1.00× |
| Frenzy | 5 | 1.30× |

Each run starts with three frogs. A vehicle, open water, or a missed or occupied pad costs one frog. The next frog keeps the pads already filled and the time remaining. All frogs share **60 seconds of active play per level**. When the timer expires, the run ends, even if frogs remain.

Reaching new rows can earn points. Each empty pad earns **200 points**. Filling the last required pad adds **300 points**, plus **5 points per remaining second**, rounded up. Every 10,000 points earns an extra frog, up to six. Each new level resets the clock and adds 15% of the mode’s starting speed, up to 2.2×. The browser stores the best completed-run score and highest level reached locally.

## Development and tests

Edit [Frogger_Legends.html](./Frogger_Legends.html) and reload it in the browser. The inline script defines the lane layouts in `LANES`, difficulty settings in `MODES` and `PAD_TARGETS`, landing rules in `resolveLand()`, and frame updates in `update(dt)`.

Run the regression suite from the repository root with a current version of Node.js:

```sh
node --test frogger.test.cjs
```

[frogger.test.cjs](./frogger.test.cjs) runs the game logic with simulated input and frame timing. It checks buffered and unbuffered collisions, safe chained hops, timeout on the final pad, scoring, restart speed across all three modes, and keyboard handling. To check rendering, audio, or touch gestures, open the game in a browser.
