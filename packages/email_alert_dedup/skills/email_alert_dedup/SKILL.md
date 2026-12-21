---
name: email_alert_dedup
version: 0.1.0-junaikey.1
description: Suppress repeat automated email alerts with same root cause during inbox triage.
---

# Deduplicate automated email alerts

This amendment applies when triaging automated notifications such as CI, code scanning and bot mail, especially on a recurring schedule. The base email skill still governs mailbox choice, search, drafting and sending.

## Group by root cause

- Group automated alerts by service, repository or project, pull request or thread, failing check and root cause before deciding whether to notify the user.

- Treat a new message about the same unfixed cause as a repeat even when it names a newer commit, a different bot or a different check that failed for that same cause.

- Keep the commit or version each alert refers to with the group so a result from before a fix is never reported as the result after the fix.

## Decide whether to alert

- Alert once for a new root cause, with what is blocked, what would unblock it and whether any action is needed from the user.

- Suppress later repeats of that cause from immediate alerts and fold a one line count of suppressed repeats into the next scheduled summary instead.

- Alert again only when the root cause changes, a check that was failing passes, the first result on a commit containing the fix arrives, a deadline or security issue appears, or the user asks for status.

- Follow the user's standing mute rules for bot and bulk mail. A muted category stays muted unless it carries a new action, deadline or security issue that the user's rules say to surface.

## Verify the cause before reporting

- Read the failing check output, the linked run or a local reproduction before naming a cause in an alert. When the cause is not yet verified, say the check failed and the cause is unconfirmed rather than guessing which change triggered it.

- Label every reported result with the commit it belongs to and whether that commit predates or contains the fix.

- When a fix lands, report the first post fix result once and close the group. Do not keep alerting on pre fix results that arrive late.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Alternatives for better results

- When the same cause keeps generating mail, fix or mute it at the source with a notification setting change that the user approves, instead of suppressing every message by hand.

- When several checks fail together, send one combined alert that names the shared cause and lists the affected checks.
