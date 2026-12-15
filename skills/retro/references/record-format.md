# Record format

Read this in step 1 to find earlier records, and in step 7 to write the record. Write one file per run, `<YYYYMMDD>-retro.md`, at the Task records location, or in the scratch folder the user names; a second run on the same day is `<YYYYMMDD>-retro-2.md`, and so on. If there is no Task records location and the user named nothing, ask once in the first round. If the project requires records to be created through a tool, hand the content to that tool instead of writing the file.

```markdown
# Retro <YYYY-MM-DD>
Scope: <period, version or task list> · Sources: <task records / verify / ship / feedback / trials / PRs / notes / session log> · Previous retro: <path> | first run
Events: <n> · Classes: <n> · One-offs: <n> · Severe one-offs: <n>

## Events
| Event | Where (task / PR, attempt, candidate) | What happened | Root cause | Found at | Source |
| --- | --- | --- | --- | --- | --- |
| E1 | <...> | <...> | <...> \| reason not recorded | <review / test / verify / ...> | <file:line or commit> |

Record gaps: reason not recorded: <events> · repro missing: <events> · not reproducible: <events> · field missing (older format): <events>
Record-keeping finding: <gap, events, proposed fix> | none · Cancelled by product decision: <tasks> | none

## Classes
Guardrails: <checks, hooks and CI found, and whether each runs> | none (finding)
| Class | Events | Mechanical or judgement | Owner | Fix level | Why not higher | Existing guardrail |
| --- | --- | --- | --- | --- | --- | --- |
| C1 <short name> | E1, E4 | mechanical | project code or tests | lint | <reason> | none \| exists but unwired: <check> |

Severe one-offs: <event, why severe, suggested early action> | none · One-offs: <events> | none · no repeated class (only when there is no class)

## Proposals
### C1 - <short name>
- Behavior delivered: <what the fix makes impossible or caught> · Covers: C1 (E1, E4) · Expected write paths: <files>
- Acceptance check: <check> goes red on <past event, commit>, green after the fix · Proof: <throwaway worktree: command, result> | unproven
- False positives: <cases> | none known · Risk: Door <one-way | two-way>, Blast radius <...> · Review date: <date> · Route: fix task | grill first (<decision needed>)

## Follow-up on earlier proposals
| Earlier proposal | Status | Recurred | False blocks | Suggestion |
| --- | --- | --- | --- | --- |
| <retro date, class> | adopted \| rejected (<reason>) \| undecided | yes (<events>) \| no \| cannot tell (<why>) | <count> \| none | keep \| relax \| remove |
```

- Keep headings and field names in English; write the content in the language of the project's documents. Write summaries and scratch paths, not pasted logs. Every proposal is a draft; none is opened as a task.
- Recurred: a later incident in this run's scope has the same root cause as the adopted proposal's class. False blocks: correct work the adopted check stopped. Review date: when a rerun should check both. On the first run, the Follow-up section holds the single line "first run".
