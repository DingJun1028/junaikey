---
name: paired_credential_setup
version: 0.1.0-junaikey.1
description: Collect paired API credentials safely via secure card without secrets in chat.
---

# Set up paired API credentials safely

This amendment applies when a provider issues a credential as a pair, such as a token identifier plus a secret, and only the secret goes through the secure connection flow. It also applies when the secret arrives embedded in a setup artifact, such as a config snippet, an MCP server block, or an Authorization header line, because the user may not recognize the snippet as containing the secret. It also applies to a single secret that has lookalike values on the same settings page, such as a project secret beside a management token and a publishable key, because the wrong lookalike pasted into a working card still fails verification. The base custom connector skill still governs hosts, placement, helpers and verification.

## Tell the values apart before asking for any of them

- Confirm from the provider documentation that the identifier is a public value before you ask the user to share it in chat. When the documentation does not say so, treat both lines as secrets and find another route.

- Name the exact label the provider shows for the identifier and how it differs from the secret, such as a prefix the secret carries and the identifier does not. Never ask the user to paste a token without saying which line you mean, and say plainly that the secret line goes only into the secure card and never into chat.

- When you send the user to a settings or API keys page, warn by name that the config snippet shown there contains the secret itself, for example in its Authorization or Bearer line, and that the whole snippet must not be pasted into chat. A generic warning not to paste the key does not cover a snippet the user reads as a template.

- Before the first secure card, name the exact value to paste by its label and distinguishing prefix, the project or account it must belong to, and the lookalikes it is not, such as a management token or a publishable key. Saying service role or secret key alone leaves the user to guess between lines that all look like keys, and the guess only surfaces later as a verification failure.

- Ask for the identifier only after the secret is entered on the secure card, so the user handles one line at a time.

- Have any helper or config command reject a secret shaped value in the identifier field, so a pasted secret cannot be stored as the identifier.

- Treat a secret or a secret bearing snippet that reaches chat as exposed. Do not use it, repeat it or record it. Say in that same reply that it is now exposed and must be revoked and rotated before setup continues, and name the exact step the user takes. Redirecting to the secure card alone leaves the exposed value live and reads as if nothing happened.

## Recover when the card cannot take a replacement

- Read a secure card that shows as already added and greyed out as an existing connection for that provider slug. It does not prove that a new or rotated secret was saved.

- Do not resend the same card or tell the user the replacement is stored. Switch route on the first report of that state instead of waiting for a screenshot or a second attempt.

- Call `credentials.request_api_access` again with a fresh provider slug and the same hosts and placement, then point the helper and connector doc at the new connection name and mark the old slug abandoned.

## Diagnose a rejected value before issuing another card

- When verification returns an unregistered or invalid key error and the placement is confirmed to have reached the provider, read it as a wrong value, not a card problem. A fresh provider slug fixes a greyed out card. It does not fix a management token, a publishable key, another project's secret, or a truncated paste, and each fresh slug leaves another abandoned connector behind.

- Stop issuing cards after the first such rejection. Ask the user to confirm only the prefix of the value they copied and the project or account name shown where they copied it, never the value itself, and compare both against what the connector expects before any new card.

- Issue one new card only after that check identifies what will be pasted differently this time. Repeating the same instruction with a new slug, or resending a slug the user already reported greyed out because they asked for the card again, restarts the same loop.

- Claim the credential is connected or replaced only after a harmless read succeeds with the new secret.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Alternatives for better results

- When the identifier also has a secure entry route, use it for both lines and keep the pair out of chat entirely.
