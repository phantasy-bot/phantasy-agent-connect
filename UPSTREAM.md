# Upstream maintenance

This repository is a fork of `Anil-matcha/open-agent-connector`. `main` tracks upstream; `phantasy/main` is the Phantasy product branch and the GitHub default branch. Keep Phantasy-specific changes on `phantasy/main`.

The scheduled **Upstream sync review** workflow fetches upstream `main`, prepares `upstream-sync/main`, and opens or updates a pull request into `phantasy/main`. It labels the PR `agent-review-required` and never merges it. If `OPENAI_API_KEY` is configured, Codex posts an advisory review. Otherwise, a maintainer reviews locally with a signed-in agent subscription and posts the findings before human review and merge. Merge conflicts stop the workflow for manual resolution.

`OPENAI_API_KEY` is optional and enables the GitHub-hosted Codex review; subscription-based local review needs no API key. Fork maintenance never pushes to the upstream repository.
