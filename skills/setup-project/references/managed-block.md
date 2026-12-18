# AGENTS.md managed block
Read this in step 5. When `AGENTS.md` does not exist, create it with only this block. When it exists, add the block outside every other marked block, or replace the content between these markers on a rerun. Write "none" for any pointer with no location. The Conventions pointer names where conventions live; never write convention rules into the block or any other output. Under Decisions, write the user's name exactly as they will sign, and one `Decision delegate:` line per delegate the user names (none: leave them out); record checks match these names exactly.
```markdown
<!-- shirostack:setup-project:begin -->
## Project
<one sentence: what this project is>

### Commands
| Purpose | Command | What it proves |
| --- | --- | --- |
| build | ... | ... |
| lint | ... | ... |
| test | ... | ... |
| gate | ... | Runs <every step, by script name, in order>; all must pass. |
| preflight-server | --setup "<make dependencies available in a fresh worktree>" --server "<local server or test runner on 127.0.0.1, port <free>>" | The local server starts in a fresh worktree; preflight.mjs takes these arguments before dispatch, in verify step 1 and in feedback (a Vite example: verify's references/packs/web-storage.md). |

### Specs
<location, and the spec format or a pointer to it>
### Glossary
GLOSSARY.md

### ADRs
<docs/adr/, or "none">

### Quality baseline
docs/quality-baseline.md

### Task records
<folder, or "none">: one subfolder per spec (index and tickets), and dated records (feedback, retro) directly in it

### Decisions
Decision owner: <the user's name>
Decision delegate: <name>: <answer-sq, accept-candidate> until <YYYY-MM-DD>

### Conventions
<location of the project's existing coding conventions, or "none">

When you add or remove a gate step, update in the same change the gate row above and the quality baseline: one row per step, no test counts, header `Date: <YYYY-MM-DD> · Commit: <sha> · Working tree: <clean | dirty: what>` (for uncommitted changes, the base sha and `dirty: <what>`).
<!-- shirostack:setup-project:end -->
```
