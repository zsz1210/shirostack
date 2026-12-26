# grill design notes

For maintainers: where the method in [grill](../skills/grill/SKILL.md) comes from, and the reasons behind it that still hold. Agents do not read this file. If it differs from the skill, the skill wins.

## Sources

- [mattpocock/skills](https://github.com/mattpocock/skills), `grilling`: a design tree worked in rounds, the whole frontier asked at once, and a recommended answer for each question.
- [mattpocock/skills](https://github.com/mattpocock/skills), `domain-modeling`: sharpening terms against a glossary, and offering an ADR only for a decision that is hard to reverse, surprising without context and a real trade-off.
- [pstack](https://github.com/cursor/plugins/tree/main/pstack), `in-your-own-words`: restating the user's goal and getting confirmation before closing.

License notices: [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Design reasons

- **User-invoked.** The interview spends the user's time, so only the user starts it.
- **No tool names.** The project's AGENTS.md or CLAUDE.md says where specs go and in which format, so the skill works in any project.
- **Nothing is written before approval, by default.** The spec is the agreement on what the work is.
- **Continuous runs are opt-in.** When the user explicitly asks to continue without stopping, recommended answers stand in for the user's. The spec stays `draft` and the report lists those decisions, so approval is delayed and never assumed. One-way doors, missing acceptance criteria and matters of taste still stop the run, because a recommendation is a poor substitute there.
- **An explicit approved status.** Later steps read the status word, so an approved spec must not still say `draft`.
- **Stakes beside the door.** A change can be hard to undo and still cost little if it fails. Knowing both keeps a small setting from getting the checks meant for valuable data.
- **A conflicting-history table for absolute promises.** Two histories can look the same to an observer and need opposite actions. No implementation can keep such a promise, and finding this during the interview is cheaper than finding it over several review rounds.
- **A witness for numeric and "can happen" criteria.** It shows that the target can be met on the current code.
- **Product assumptions first.** For a large change to gameplay, controls, interaction or visual direction, a cheap early check can overturn the round before the full build.
- **Criteria state outcomes.** Process rules, such as a review round limit, live in one place in verify. Copies drift apart.
- **A decision and its spec edit land in one commit,** so no record waits for an edit that never comes.
