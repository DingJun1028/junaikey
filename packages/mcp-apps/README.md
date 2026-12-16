# @junaikey/mcp-apps

MCP Apps（io.modelcontextprotocol/ui，SEP-1865）原生實作：ui:// 資源宣告驗證、工具 _meta.ui.resourceUri/visibility 連結、host 能力協商 text-only fallback、工具結果 content/structuredContent 分流、核准表單承接（action+params SHA-256 綁定、人類核准、欄位 exact）。fail-closed；表單不是核准本身，高風險仍逐項核准。TypeBox，不用 Zod。未實際接任何 host 渲染，明說未驗證。
