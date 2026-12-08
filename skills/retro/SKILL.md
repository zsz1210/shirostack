---
name: retro
description: "Retrospective on closed tasks: group repeated mistakes and propose one fix per class."
disable-model-invocation: true
---

# retro

1. **Gather incidents.** Find where the project keeps its task records (its root docs name the place), then read the closed tasks (done or cancelled) in the requested range: must-fix findings, reproductions, rework, failed attempts, close and cancel reasons. Done when every incident is listed with its task id and one line. When the records are missing or cover little of the range, use the project's notes as well and name each source in the reply.

2. **Group into mistake classes.** A class is real once it has two incidents from separate attempts. An incident with no stated reason counts as evidence that the record lacked a reproduction. Done when every incident sits in a class or is listed as a one-off. When no class reaches two incidents, reply with the one-offs and "no repeated class", and end here.

3. **Name one owner per class:** the project's code or tests, the process that runs the work, or a skill. Done when every class has exactly one owner.

4. **Pick the highest lever:** architecture, then types or a lint whose message names the fix, then a behavior test, docs last. Done when each class names its lever and why the one above it does not work.

5. **Reply with proposals.** Per class, most frequent first: incident ids, owner, lever, and a draft fix task whose acceptance says the new check goes red on one past incident. The user approves and assigns each task; this skill ends at the proposal.
