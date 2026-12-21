---
name: itchio_publish
version: 0.1.0-junaikey.1
description: itch.io HTML game 發布與驗證：上傳/取代/公開頁檢查，逐項核准。
---

# itch.io 發布與驗證

## 先驗證帳號與現況

- Run the connector profile and games reads first. Confirm the username, game id, title and public URL before changing anything.

- Read current uploads for the game id. Record filename, size and updated_at so a replacement can be proven, not assumed.

## 打包 HTML 遊戲

- Put `index.html` at the zip root. Keep every asset path relative and include every script, shard and art file the page loads.

- Serve the unzipped folder locally and check the entry page plus each referenced file returns HTTP 200. Check JavaScript syntax before upload.

- Keep images proportional. Crop or scale evenly and never stretch aspect ratio.

## 上傳取代

- Get the user's explicit approval for the publish or replacement before uploading. Preparation is not publication.

- Upload through the itch.io edit page in the browser, because the connector API here is read-only. Prefer the already signed-in device browser session when a cloud browser login is rejected or blocked by a bot check.

- After each zip upload, re-check the browser-play checkbox before Save. itch.io resets it on upload, and an unchecked file will not run in the browser.

- Keep visibility, pricing, description, cover, screenshots, viewport and AI disclosure as the user approved. Read the saved page back after Save.

## 發布後驗證

- Read uploads again through the connector. Confirm one current file with the new size and updated_at.

- Open the public page, run the game and check the changed feature on screen. Report only what was seen, and label untested parts honestly.

- Never put an itch.io API key in chat, a file, an environment variable or a command argument. The registered connector credential stays in the Secure Vault flow.

## Available connectors

- [itch.io](~/workspace/custom-connectors/custom.itchio/CONNECTOR.md) for profile, games and uploads reads plus release verification.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [itch.io API keys](https://itch.io/user/settings/api-keys) for generating or revoking a key in the browser. Never paste the key in chat.

- [itch.io server-side API](https://itch.io/docs/api/serverside) for endpoint and scope reference.
