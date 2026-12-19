// Public fields from the supervised HackSprint run. No private channel links or tokens.
const hackSprintRun = {
  "analysis": {"recommendation":"Render F7 as a sealed grate so downward pushes read inert, without hinting the G6 route","measure":"DOWN-from-F6 first-move rate and mean moves to deliver, compared with/without cue"},
  "schema": "patchrun/1",
  "run": "a161c11",
  "at": "2026-12-19T07:48:38.124Z",
  "intent": "challenge",
  "alook": {
    "method": "private-channel",
    "start": "Brief sent",
    "end": "Verdict sent",
    "room": "playtest"
  },
  "qwen": {
    "model": "qwen3.8-flash(openai)",
    "method": "interactive",
    "cell": "G6",
    "reason": "G6 gives the most cargo pushes (10) and the longest detour (19 moves), matching the brief, at the cost of a slower route than G3's 13."
  },
  "proof": {
    "level": 1,
    "before": {
      "won": false,
      "states": 805,
      "path": "LDDRRDRU"
    },
    "tested": 23,
    "solutions": 4,
    "after": {
      "tile": 61,
      "cell": "G6",
      "won": true,
      "states": 972,
      "path": "LDDRRURDDLDRRRDRUUU",
      "pushes": 10,
      "crossed": true
    }
  },
  "daytona": {
    "sandbox": "185a6ae2 (prefix)",
    "ms": 2537,
    "cleanup": "deleted"
  },
  "review": {
    "model": "qwen/qwen3.8-27b",
    "verdict": "SHIP",
    "reason": "G6 is the best fit because it has the most crate pushes (10) and a longer, more satisfying detour, matching the brief’s preference for pushes over fewer moves.",
    "usage": {
      "input": 235,
      "output": 432
    },
    "ms": 8396,
    "costNano": 911000
  }
};
if (typeof module !== 'undefined') module.exports = hackSprintRun;
