# Upstream maintenance

This repository is a fork of `Anil-matcha/open-agent-connector`. `main` tracks upstream; `phantasy/main` is the Phantasy product branch and the GitHub default branch. Keep Phantasy-specific changes on `phantasy/main`.

The scheduled **Upstream sync review** workflow fetches upstream `main`, prepares `upstream-sync/main`, and opens or updates a pull request into `phantasy/main`. Codex reviews the proposed diff and posts findings on that pull request. Merge conflicts stop the workflow for manual resolution. The workflow never merges the sync PR. A maintainer must inspect the upstream diff and Codex notes, resolve concerns, and merge deliberately.

The workflow requires an Actions secret named `OPENAI_API_KEY`. Fork maintenance never pushes to the upstream repository.
