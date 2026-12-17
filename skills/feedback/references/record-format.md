# Record format

Read this in step 6, and in step 1 on a rerun to find earlier records.

## Location and file name

Write one file per run, `<YYYYMMDD>-feedback.md`, at the Task records location, or in the scratch folder the user names. A second run on the same day is `<YYYYMMDD>-feedback-2.md`, and so on. If there is no Task records location and the user named nothing, ask once in the first round. If the project requires records to be created through a tool, hand the content to that tool instead of writing the file.

## Format

```markdown
# Feedback <YYYY-MM-DD>

Scope: <period or version> · Sources: <review / support / crash / analytics / other> · Items: <n> from <m> reports

| Item | Reports | Category | Reproduction | Severity | Status | Route |
| --- | --- | --- | --- | --- | --- | --- |
| I1 <short title> | F1, F3 | bug | reproduced (<short sha>) | major | ready for grill | grill |

## I1 - <short title>
- Reported: <reporter's point, anonymized> · Source: <kind, date> · Version: <version | unknown>
- Expected: <...> · Observed: <...> · Trigger and frequency: <...>
- Dedupe: <confident duplicate of ... | possibly related to ... | no match>; regression: yes | no; rejected before: <reason, location> | no
- Reproduction: <steps; observed; expected; full sha> | not reproduced (<steps tried; surface; full sha tested>) | insufficient detail | not run (<why>)
- Fixed: <version or commit; confirmed | unconfirmed> | no
- Status: <...> · Reason: <...>
- Questions for the reporter (needs info only): <specific questions>
- Reply draft (optional, not sent): <...>
- Read-back: <after a fix: the same steps, sha and result> | pending | not run (<why>)
```

- Every report appears in exactly one item's Reports cell. Severity is "-" for non-bug items; Reproduction is "-" for feature requests and question or feedback items.
- Keep headings and field names in English; write the content in the language of the project's documents.
- No personal data. Do not paste whole crash reports or logs; write a summary and the scratch path.
- Every reply draft is marked not sent. Never send it.
- Route "user": the user decides or acts on the item; nothing is sent automatically. Needs-info questions and reply drafts are sent only by the user, manually, if they choose.
- Fixed: written by this skill, or by the tick of the last ticket that fixes the item (break-down's [ticket-index.md](../../break-down/references/ticket-index.md) close-out) as `Fixed: <commit>; unconfirmed`; the next run reads that as fixed and fills the read-back.
- Read-back: pending: the item has not been fixed yet, or no rerun has repeated its steps after a fix. A rerun fills it with the same steps, the sha and whether the problem is gone.
- On a rerun, the new record repeats each earlier fixed item under its earlier record path and item ID (`<YYYYMMDD>-feedback.md I3`), with its Read-back filled, or "not run (<why>)" when the earlier steps are missing or cannot be repeated.
