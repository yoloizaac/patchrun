# Deep Freight playtest record

[Replay this run](https://yoloizaac.github.io/patchrun/?demo=1&v=4) · [Recorded data](evidence.js) · [Input grid](examples/freight.txt)

I built Patchrun solo for Daytona HackSprint Singapore. On 19 December 2026 I tested whether a designer could repair a blocked level without removing its main challenge. My brief favoured more crate pushes over a quick finish. The run began on revision [a161c11](https://github.com/yoloizaac/patchrun/commit/a161c115f7099f50ba10044f24768a2cccc1312d).

## One run through four products

| Step | Observed result | How it was checked |
| --- | --- | --- |
| Alook | I posted the brief at 15:48 Singapore time in a private playtest channel. The second post recorded G6, the winning inputs and SHIP. | Both messages remained after reload. I passed the brief to Qwen Cloud. |
| Qwen Cloud | An interactive Qwen 3.8 Flash session chose G6 from four legal changes. | Its reason and selected cell are in the record. This used the connected QwenCloud client. |
| Daytona | A 1 vCPU, 1 GiB CPU sandbox ran the independent Python search. The process exited 0. The sandbox ID starts with `185a6ae2`. | Python agreed with JavaScript on the original state count, valid edits, selected path and pushes. Creation through deletion took 2,537 ms. A subsequent listing found no Patchrun sandbox. |
| Nosana | At 15:53 Singapore time the hosted model `qwen/qwen3.8-27b` returned SHIP. The request ID starts with `5b3386b7`. | Its usage record returned HTTP 200, 235 input tokens, 432 completion tokens and 911,000 nano-dollars. The record marked the cost as metered and not estimated. |

Nosana hosted a second Qwen model. The models came from the same family. The independent check of solvability came from the two search implementations.

## What changed

| Removed wall | Shortest win | Pushes |
| --- | ---: | ---: |
| G3 | 13 moves | 6 |
| G2 | 17 moves | 8 |
| G4 | 17 moves | 6 |
| **G6** | **19 moves** | **10** |

The original board had 805 reachable states and no winning state. Four of 23 edits worked. G6 kept four more pushes than the shortest fix. The verified input sequence is `LDDRRURDDLDRRRDRUUU`.

## Verify the result

After the original run, local search exposed a losing branch at move 10 on G6. A second interactive Qwen Cloud review proposed marking F7 with a grate. **Trace the trap** shows why that tile matters. **Undo & rescue** previews the grate and recovers the original route. No human playtest data was used.

Run `node demo.mjs` to recompute the result. Run `npm test` to exercise failure cases and compare the recorded playtest with the game.

For an independent check, run this Python 3 command in the repository root.

```sh
python -c "from pathlib import Path; from verify import verify; print(verify(Path('examples/freight.txt').read_text().splitlines(), 1, 'G6'))"
```

The search should return 805 original states, 23 edits, four solutions and a 19-move route ending at the dock. The clone verifies those claims offline. Private messages and billing records require account access. This summary is a redacted record, not a provider-signed attestation.
