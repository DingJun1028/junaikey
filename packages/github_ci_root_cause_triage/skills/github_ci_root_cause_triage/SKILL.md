---
name: github_ci_root_cause_triage
version: 0.1.0-junaikey.1
description: Diagnose failing GitHub Actions checks by root cause before fixing or merging.
---

# GitHub CI root cause triage

## Establish what the failure belongs to

- Read the failing check output for the exact commit before naming a cause. Report an unverified cause as unconfirmed rather than guessing from the check name.

- Compare the same check on the base branch and on an unrelated recent pull request before attributing a failure to the pull request under review. Label the failure pre-existing only when that comparison shows the same failure without the change.

- Group simultaneous check failures by shared root cause before counting or reporting them. Eight red checks with one cause are one problem to fix and one item to report.

- Keep the commit each result belongs to with the group. Never report a result from before a fix as the result after the fix.

## Classify the root cause

- Check for lockfile and manifest desync first when installs fail, frozen installs reject the tree, or peer dependency strings in the lockfile no longer match the manifest. This cause recurs across repositories and blocks every check that installs dependencies.

- Check the workflow itself when a step names a script, path or action that does not exist in the repository, or when the workflow assumes a different operating system or shell than the runner provides.

- Separate external blockers from repository defects. Deployment keys, private code scanning authorization and third party services that were never configured for the repository are blockers to list for the user, not code failures to repair in the tree.

- Treat a failure as a code failure only after the install, workflow and external layers check out. Read the test or build output and reproduce locally where the repository allows it.

## Fix without faking green

- Regenerate the lockfile with the package manager and version the repository pins, then verify with a frozen install or the first CI run on the fix commit. Do not hand edit generated lockfile entries to silence a mismatch.

- Fix workflow defects in the repository when the route to edit workflow files is available. When it is not, prepare the corrected file content ready to paste and name the exact step the user must take.

- Never skip, disable or weaken a check to make a pull request look green. A check blocked on an external credential or authorization stays red and is listed as a blocker with what would unblock it.

- Ask for approval before each merge, push or deletion that needs it, even during a bulk cleanup round. One approval covers one item.

## Report the round

- Report each root cause once with the repositories and checks it affects, whether it predates the change under review, and the fix commit or blocker that resolves it.

- Name what remains red after the fix and why, distinguishing repository defects still being repaired from external blockers waiting on the user.

- State the verification behind every claim of fixed, such as the frozen install result, the test count or the first post fix CI result on the named commit.

## Token and dispatch pitfalls (2027-01-02)

- `GITHUB_TOKEN` inside Actions is an installation token: `GET /user` answers 403. Validating a token that way marks a usable token invalid and turns every private repo into a false 404. Validate by reading a private repo instead.
- Trigger workflows with `POST /actions/workflows/{file}/dispatches` (204 on success). `gh workflow run` goes through GraphQL and dies on TLS handshake timeouts; the REST call survives the same network.
- Before calling a check red, read job-level conclusions of the newest run for that branch. A first-run failure that turns green on the next run is a flake, not a root cause; report it as such instead of rewriting code.

## Available connectors

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for repositories, pull requests, checks and file contents.

- [GitHub upload preflight](~/workspace/custom-connectors/custom.github_preflight/CONNECTOR.md) for choosing a working route before uploading files or editing workflow files.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Alternatives for better results

- Audit several repositories in one pass when the same cause appears in more than one. A shared cause fixed once per repository beats rediscovering it pull request by pull request.

- Reproduce the failing install or test locally before pushing a fix when a checkout is available. A local pass on the exact command CI runs shortens the repair loop.

## PR Artifacts evidence
- Attach CI root-cause evidence to the PR Artifacts tab bound to the exact commit (see ~/workspace/custom-skills/github-pr-artifacts/SKILL.md); label pre-fix vs post-fix commit. Publishing is a per-item approved external write.
