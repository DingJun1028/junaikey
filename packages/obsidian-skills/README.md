# @junaikey/obsidian-skills

DingJun 指示「加入 JunAiKey」（2026-12-18，Feed：Obsidian skills 教 agent 用開放格式）。

## 查證
- 上游 `obsidianmd/obsidian-skills` 官方 repo，MIT，commit `43d0e1f`（2026-12-18 查證）。
- 七技能：obsidian-markdown、obsidian-bases、json-canvas、obsidian-cli、obsidian-headless、defuddle、knap。技能本體為 SKILL.md 指示文字（Agent Skills 規格），無 runtime 程式碼。
- 官方 README 明載：**Muse 在 Meta 雲端運行，`obsidian-cli` 在雲端不可用**；Obsidian Headless 在雲端使用等於在 Meta 雲端登入並同步 vault。

## 安全子集裁決
| 技能 | 裁決 | 理由 |
|---|---|---|
| obsidian-markdown | 採用格式 | wikilink/embed/callout/properties，純格式 |
| obsidian-bases | 採用格式 | `.base` views/filters/formulas，純格式 |
| json-canvas | 採用格式 | JSON Canvas 1.0 開放規格 |
| obsidian-cli | 雲端不可用 | 需本機桌面 app，VM 連不到裝置，明標不宣稱 |
| obsidian-headless | 付費閘門 | Sync/Publish 訂閱，逐項核准、登入親自完成 |
| defuddle / knap | 只借模式 | 外部 CLI 本體不裝 |

## 實作（原生，不安裝上游）
- `SKILL_REGISTRY` / `evaluateSkill`：七技能裁決登錄，未知技能拒絕。
- `validateObsidianMarkdown`：properties/wikilink/embed/callout/tags 統計，密鑰形狀拒絕。
- `validateBase`：views 必備、view type 合法性。
- `validateCanvas`：TypeBox schema、node id 唯一、edge 引用完整、尺寸為正。
- `gateVaultWrite`：格式通過＋逐項核准才可寫 vault，AI 自核無效。

## 邊界
只操作 DingJun 指定 vault（`~/workspace/obsidian-vault/`）；不讀未授權 vault、不碰 `.obsidian/`、不寫密鑰/證件/財務入筆記。分工：Twos 捕捉、Blue 派工、Obsidian 知識層、Supabase SSOT、JunAiKey 核准門。

## 驗證
`npm test`（node strip-types，9 tests）；`npm run typecheck`。

## 技能安裝同步（2026-12-20）
DingJun 指示安裝 `obsidianmd/obsidian-skills`；上游 v1.2.4（MIT，commit `43d0e1f`，與 12-18 查證相同）。
七技能已適配安裝為 Muse custom skills（版本 `1.2.4-junaikey.1`），本目錄 `skills/` 為同步副本：
obsidian-markdown / obsidian-bases / json-canvas 為可用格式技能；
obsidian-cli（雲端不可用）、obsidian-headless（付費訂閱＋登入，未啟用）、
defuddle / knap（只借模式、不裝本體）為邊界/模式技能。
上游 scripts/workflows 為 release 維護用，未複製未執行；無 hooks。
邊界不變：指定 vault、寫入逐項核准、刪移 `.trash`、機密不入筆記、未授權 vault 不讀。
