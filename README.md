# Patchrun

**Patchrun checks whether a warehouse puzzle is solvable and tests one-wall repairs.** I built it solo for Daytona HackSprint Singapore 2026. I wanted a level designer to see how much of the challenge each fix would keep.

[Play Patchrun](https://yoloizaac.github.io/patchrun/?v=4) · [Replay the HackSprint run](https://yoloizaac.github.io/patchrun/?demo=1&v=4) · [Watch 34 seconds](https://yoloizaac.github.io/patchrun/demo.mp4) · [Inspect the evidence](EVIDENCE.md)

[![Deep Freight after the G6 repair. The robot delivers the crate in 19 moves.](docs/showcase/cover.png)](docs/showcase/delivery.png)

## Why keep the longer route?

On **Deep Freight**, the robot and crate can reach 805 different positions together. None puts the crate on the dock. Opening a single wall solves the puzzle in four of the 23 places tested.

| Wall removed | Shortest win | Crate pushes |
| --- | ---: | ---: |
| G3 | 13 moves | 6 |
| G2 | 17 moves | 8 |
| G4 | 17 moves | 6 |
| **G6** | **19 moves** | **10** |

I asked for a harder delivery. In the recorded playtest, Qwen Cloud picked **G6** because it keeps four more crate pushes than G3. You can compare the routes in the browser or check the [input grid](examples/freight.txt) and [winning sequence](EVIDENCE.md).

## Try the losing move

1. Open the game and select **Verify & replay** on Deep Freight. The browser checks the recorded run locally.
2. Choose **Trace the trap at move 10**. A downward push strands the crate on F7. The solver explores another 54 states without finding a win.
3. Choose **Undo & rescue** to try the other move. Use **Compare edits** to inspect G3, or take over with the arrow keys, WASD or swipes.

![The move-ten dead end with the crate stuck at F7 and the Undo and rescue action available.](docs/showcase/trap.png)

The warning grate is a design proposal. Testing whether people spot the danger earlier would require a player study.

## Check your own board

Open [index.html](index.html) directly in a browser. Select **Test your map**, edit the example and use **Export fix** after a successful replay. The checker accepts an 11 by 7 grid with one robot (`R`), one crate (`C`), one goal (`G`), walls (`#`) and floor (`.`).

For a repeatable check, use Node.js 22 or newer from the repository root. No package installation or provider credentials are required.

```sh
node demo.mjs
npm test
```

The first command recomputes all three levels and checks the HackSprint record. The tests include an independent replay of the winning inputs. To use the checker in a build:

```sh
node check.mjs examples/freight.txt
node check.mjs examples/freight.txt G6 > repaired.txt
node check.mjs repaired.txt
```

The original sample deliberately exits **1** because it is unsolvable. The repaired board exits **0**. Invalid input or a rejected edit exits **2**.

## What the solver establishes

[The JavaScript engine](engine.js) searches pairs of robot and crate positions breadth first. A move walks one square or pushes the crate into a free square. With no pulling, wrapping or diagonals, revisiting a position cannot add legal moves. Exhausting the graph proves that the original board has no solution under these rules. A successful one-wall repair is therefore minimal.

### Daytona HackSprint Singapore · 19 December 2026

I ran the playtest and moved the results between tools by hand. I posted the brief in Alook, passed it to Qwen Cloud and checked its choice with a [separate Python solver](verify.py) in a Daytona sandbox. A second model on Nosana reviewed the result.

The browser replays [recorded data](evidence.js) and checks the game logic. It cannot authenticate provider records.

[Run record and limitations](EVIDENCE.md) · [Optional live runner](LIVE.md) · [MIT license](LICENSE) · [Project notes](https://yoloizaac.com/projects/patchrun/)
