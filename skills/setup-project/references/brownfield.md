# Brownfield

Read this when the user confirmed brownfield mode in step 1.

## Inputs

The repo itself: package manifests, script definitions, CI config, git hooks, docs, and the git log.

## Finding checks

- Find checks by reading the script definitions and manifest, and the CI config and hooks when they exist. When the project's gate already classifies its checks, use that classification instead of reading every script. Do not decide that a check is missing because no file has a standard name.
- Record custom check scripts and aggregate gates as checks. Note what each one runs.
- When the project has its own gate command or a list of excluded checks, record both and follow them in step 4.
- A check with no CI and no hook runs only when someone remembers. Record that as a gap, not as a missing check.

## Existing docs

- Point to existing process docs, quality gates and bug or error registers. Do not rewrite or copy them.
- For Conventions, point to the file or section that already holds the project's coding conventions, or write "none". Do not summarize, extend or rewrite them.

## Glossary seed

- Collect only terms that conflict or are ambiguous across the README, specs and docs, about ten at most.
- Ask the user to confirm each term's definition in step 3. Write only confirmed terms.

## Outputs

Every file in [outputs.md](outputs.md). Baseline rows carry the status measured in step 4, and the gaps table lists every gap.
