# Live playtest

Use this path only with the account owner's explicit approval for provider usage and both Alook messages. It can consume credits. Local play, tests and receipt replay are free.

## Prepare one run

Use a private, empty Alook channel with no automatic triggers. The runner posts a short work order and then the test result as you. The two model roles use Qwen and Nosana directly. No local Alook bot is required.

Set these variables in the environment, or in an untracked local `.env` file. Quote the channel reference because it contains a hash sign. Never commit credentials.

| Variable | Value |
| --- | --- |
| ALOOK_ACCESS_CODE | A short-lived [Alook Automation](https://github.com/alookai/alook/blob/main/src/api/src/routes/automation/operations.ts) code with server.read and message.send. |
| ALOOK_CHANNEL | The exact channel reference, such as `"/patchrun#1234/general"`. |
| QWEN_API_KEY | [Singapore workspace key](https://docs.qwencloud.com/api-reference/preparation/api-key) for qwen3.8-flash. Individual Token Plan keys cannot be used here. |
| QWEN_FREE_ONLY | Set to `yes` only after confirming [Free quota only](https://docs.qwencloud.com/resources/free-quota) is on for this model. This is an operator confirmation. The script cannot change or inspect the setting. |
| DAYTONA_API_KEY | A [Daytona](https://www.daytona.io/docs/sandboxes) key for the daytona.io sandbox API, with permission to create, read, execute and delete a sandbox. |
| NOSANA_API_KEY | A [Nosana](https://learn.nosana.com/llm/) key with inference:use and credits:read. Optional NOSANA_MODEL pins a served model. |

Check local configuration without network calls.

```sh
node --env-file=.env live.mjs --check
```

Confirm sufficient promotional balances and turn off paid fallback before approving. One run requests two Alook posts, one Qwen call capped at 192 output tokens, one default Daytona CPU sandbox with a one-minute wall-clock limit, and one Nosana inference call. The runner estimates Nosana cost using the entire input window and at most 2,048 output tokens. It rejects estimates above US$0.05. It does not rent a GPU or subscribe to anything. The limits in the client cannot guarantee provider billing.

For one approved run, choose the brief `challenge`, `pacing` or `tutorial`.

```sh
node --env-file=.env live.mjs challenge --approve-one-run
```

If using environment variables directly, omit `--env-file=.env`. The runner never retries a paid request automatically. If a provider fails, check its dashboard before retrying. A failed run may already have consumed credits or posted the brief.

## Inspect the result

Open `index.html`, select **Load run** and choose the generated `run-*.json`. **View evidence** shows the recorded handoffs, choice, sandbox check and verdict. A HOLD opens the evidence without releasing the edit. The receipt contains provider identifiers and model output. Inspect it before sharing.
