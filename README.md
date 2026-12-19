# Patchrun

A puzzle can load, animate and accept every input while being impossible to finish. Patchrun catches that failure, tries removing each barrier and hands a level designer a playable replay of every fix that works.

**[Open the game](index.html)** after cloning. Double-click the file or drag it into a browser. No server, install, sign-in or network connection is required.

![Deep Freight after a verified one-tile repair](playtest.png)

## Try the failure in 30 seconds

1. In **Deep Freight**, click the top left wall, **A1**. The solver rejects the edit. Opening that tile still leaves the dock unreachable.
2. Click **Run playtest**. The original board has 805 reachable bot and crate positions. None delivers the crate.
3. Watch the bot remove **G3** and finish in 13 moves. Four of the 23 possible edits work.
4. Under **Other edits**, choose **G6**. It takes 19 moves and ten pushes. A designer can preserve a challenging detour even when a shorter fix exists.
5. Click **Patched** to take over. Move with arrows, WASD or swipes. Press Z to undo and R to restart. **View evidence** lists the winning inputs.

## Reproduce from a fresh clone

With Node.js 22 or newer, run these commands from the repository root. No package installation is necessary.

```sh
node demo.mjs
npm test
```

The first command checks all three levels and prints the winning routes. The second runs the game tests and offline integration tests. One test plays every winning route with a separate coordinate-based implementation. Another runs the exact JavaScript sent to the sandbox locally. Provider responses in tests are fixtures.

## Run with all four sponsors

[The live runner](live.mjs) uses one design brief to connect the four products. The browser starts in local mode so a visitor never spends credits.

| Product | What it contributes | Evidence |
| --- | --- | --- |
| Alook | Carries the work order and release decision in a designated team channel through its Automation API. Both messages use the operator's identity. | Two acknowledged message sequence numbers |
| Qwen Cloud | Chooses among verified edits according to a design brief. | Chosen cell and a reason |
| Daytona | Executes the game solver again inside a short-lived CPU sandbox. A mismatch with the local result blocks release. | Sandbox ID, elapsed time and replay |
| Nosana | An open model reviews the chosen route against the designer's brief and can put a release on hold. | Serving model, verdict and reason |

See [live setup](LIVE.md) for scopes, cost limits and the opt-in command. **Load run** imports a JSON receipt. The browser recomputes the proof before playing it. It does not authenticate provider records. A local playtest alone proves no sponsor usage.

## What the solver proves

[The engine](engine.js) uses breadth-first search over pairs of robot and crate positions. A move walks one cell or pushes the crate one cell into free space. There is no pulling, diagonal movement or wrapping. Revisiting the same pair cannot change subsequent legal moves.

Exhausting that finite graph proves failure under these rules. The solver then removes one wall at a time, keeps the robot, cargo and dock fixed, and verifies the shortest winning trace for each edit. A one-wall solution is minimal because the original has none. This claim applies to the supplied single-crate puzzles. It says nothing about how enjoyable a level is.

Built for Daytona HackSprint Singapore, December 2026. [MIT license](LICENSE).
