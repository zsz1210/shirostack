# GLOSSARY.md and ADRs

Read this in step 5.

## GLOSSARY.md (repo root)

Required. In greenfield it may hold only the header.

```markdown
# Glossary

<one or two sentences: what domain these terms belong to>

## Language

**<term>**: <one or two sentence definition>
_Avoid_: <aliases not to use>
```

## docs/adr/NNNN-slug.md

Zero or more. Each holds one to three sentences: context, decision, reason. Propose an ADR only when the decision is hard to reverse, surprising without context, and the result of a real trade-off. Create the `docs/adr/` folder only with the first ADR.
