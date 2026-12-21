# Meta Model（custom.meta-model）

狀態（2026-12-22 補完）：文件已依實有 helper 補完；**live verification 未通過／未宣稱連通**。先前 live-verify 受 proxy 403 阻擋（見記憶），本輪未重跑模型呼叫（非免費層、避免計費）。不得標免費。

- `custom.meta-model` 經已註冊 `api_key` 憑證呼叫 `api.meta.ai`（Responses API）。憑證由 Muse 連接層保管，文件與 helper 不含金鑰值。
- Helper：`~/workspace/custom-connectors/custom.meta-model/bin/live_verify.py`，驗證 tool_choice、json_schema strict、prompt_cache_key（模型 `muse-ember-1.1`，`store: False`，禁 redirect）。

## Connect

- 註冊細節：provider `meta-model`、auth_scheme `api_key`、api_hosts `["api.meta.ai"]`。placement 未在既有文件留存，不得臆測；重連時以安全卡流程重新確認。
- 重連用 `credentials.request_api_access`（reconnect），金鑰只進安全卡，絕不貼對話。

## Credentials

- Helper 經 `/opt/muse/skills/custom-connector-setup/bin/dynamic_credentials.py` 取得 surrogate，僅對已註冊 host 換入真憑證。
- 不把 key/token/password/cookie 寫入文件、helper、參數、環境變數或 log；authenticated request 禁 redirect。
- 401/403 先查憑證是否附上、host 是否註冊、placement 是否相符；確認後仍被拒才走 reconnect。

## Live verify（未驗證）

```bash
python3 ~/workspace/custom-connectors/custom.meta-model/bin/live_verify.py
```

- 會實際呼叫模型（可能計費），執行前需 DingJun 逐項核准；429 硬停不換帳號。
- 預期輸出逐項 ✓/✗ 與通過數；403 先查 proxy/placement，不宣稱連通。

## Limits

- 非免費層，不入 free_router 白名單；額度/價格未查證，不宣稱。
- 除 live_verify 外無其他已驗證操作；未驗證操作不得捏造端點。

## Related skills

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
