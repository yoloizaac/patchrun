# Patchrun

A puzzle can load, animate and accept every input while being impossible to finish. Patchrun catches that failure, tries removing each barrier and hands a level designer a playable replay of every fix that works.

**[Play Patchrun](https://yoloizaac.github.io/patchrun/?v=4) · [Replay the HackSprint run](https://yoloizaac.github.io/patchrun/?demo=1&v=4) · [34-second video](https://yoloizaac.github.io/patchrun/demo.mp4) · [Run evidence](EVIDENCE.md)**

After cloning, double-click `index.html` or drag it into a browser. No server, install, sign-in or network connection is required.

![Deep Freight after a verified one-tile repair](playtest.png)

## Try the failure in 30 seconds

1. In **Deep Freight**, click the top left wall, **A1**. The solver rejects the edit. Opening that tile still leaves the dock unreachable.
2. Close the rejection and click **Verify & replay**. The original board has 805 reachable bot and crate positions. None delivers the crate.
3. Watch the bot finish in 19 moves and ten pushes after **G6** opens. Four of the 23 possible edits work.
4. Click **Trace the trap at move 10**. A downward push sends the crate to F7. All 54 positions reachable from there lose. Click **Undo & rescue** to see the winning alternative and preview the warning grate Qwen suggested.
5. Under **Compare edits**, choose **G3**. It takes only 13 moves and six pushes. The designer wanted a challenge, which is why the team picked G6.
6. Click **Patched** to take over. Move with arrows, WASD or swipes. Press Z to undo and R to restart. **View evidence** lists the winning inputs.

The trap detector tests alternative pushes along a winning route. In a follow-up review, Qwen suggested comparing the fraction of players who push down at F6 with and without a grate at F7. Track moves to delivery too. This is a proposed experiment. We have no player drop-off data.

## Reproduce from a fresh clone

With Node.js 22 or newer, run these commands from the repository root. No package installation is necessary.

```sh
node demo.mjs
npm test
```

The first command checks all three levels and replays the HackSprint proof. The second runs the game tests and offline integration tests. One test plays every winning route with a separate coordinate-based implementation. Provider responses in tests are fixtures.

## Check your own design

Click **Test your map**. Paste a grid or edit the example. Choose a repair and click **Export fix** after the replay. Paste the saved file back into the checker to confirm the repair.

The [sample map](examples/freight.txt) uses seven rows of eleven tiles. Use one robot (`R`), one crate (`C`) and one goal (`G`). A wall is `#` and open floor is `.`.

You can also check a level during a build. The first command below deliberately returns exit code 1 for the broken sample. The second prints the repaired map. The last confirms that the saved map is solvable.

```sh
node check.mjs examples/freight.txt
node check.mjs examples/freight.txt G6 > repaired.txt
node check.mjs repaired.txt
```

A solvable map returns 0, an unsolvable map returns 1, and invalid input or a rejected edit returns 2.

## What actually ran on 19 December

We ran one supervised playtest with all four products. The browser rechecks the [recorded result](evidence.js) locally. The private handoffs were manual. Provider access is unnecessary for replay.

| Product | What it contributes | Evidence |
| --- | --- | --- |
| Alook | The operator posted the challenge brief and the verdict in a private playtest channel. | Both posts checked after reload. No local Alook bot ran. |
| Qwen Cloud | Qwen 3.8 Flash used the brief in an interactive design session to choose between four repairs. | G6 preserved ten pushes. |
| Daytona | A CPU sandbox ran [a separate Python solver](verify.py) against the board and all single-wall edits. | The result matched JavaScript. Creation through deletion took 2,537 ms. |
| Nosana | The hosted Qwen 3.8 27B model reviewed the chosen route against the brief. | SHIP. The usage record showed 235 input and 432 output tokens, costing $0.000911 in credits. |

The [optional live runner](live.mjs) also supports automated Alook messages and a direct Qwen workspace API call. Those two adapters were tested offline. See [live setup](LIVE.md) for scopes and limits. **Load run** imports a JSON receipt. The browser recomputes the game proof, but cannot authenticate provider records.

## What the solver proves

[The engine](engine.js) uses breadth-first search over pairs of robot and crate positions. A move walks one cell or pushes the crate one cell into free space. There is no pulling, diagonal movement or wrapping. Revisiting the same pair cannot change subsequent legal moves.

Exhausting that finite graph proves failure under these rules. The solver then removes one wall at a time, keeps the robot, cargo and dock fixed, and verifies the shortest winning trace for each edit. A one-wall solution is minimal because the original has none. The check covers single-crate puzzles on an 11 by 7 board. It cannot tell you whether players will enjoy a level.

Built for Daytona HackSprint Singapore, December 2026. [MIT license](LICENSE).
