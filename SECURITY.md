# Security policy

Please do not report a vulnerability in a public issue.

Use GitHub's private vulnerability reporting instead: open the repository's **Security** tab and choose **Report a vulnerability**, or go to <https://github.com/zsz1210/shirostack/security/advisories/new>.

Include:

- the skill or script, and the commit you used
- the agent tool and its version
- the steps to reproduce, what happened, and what you expected

Reports that matter most here are instructions that lead an agent to run unsafe commands, leak data, or follow instructions hidden in the content it reads, and defects in `skills/write-skill/scripts/check-skill.mjs`.

Only the latest commit on `main` gets fixes. One person maintains this project, so there is no guaranteed response time.
