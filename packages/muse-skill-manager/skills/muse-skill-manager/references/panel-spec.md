# 技能管理面板规格（与作者面板一致）

装上本技能后，用户说「启用 / 盘点技能 / 做技能管理面板」时，按本规格生成 Muse 空间（Space）面板，手机和电脑都好用。数据来自 `scripts/inventory.py` 的真实盘点结果，绝不编造技能、使用频率或链接。

## 数据准备

1. 运行盘点脚本，结构化档案存 `~/workspace/skill-manager/inventory.json`：
   `python3 scripts/inventory.py --json ~/workspace/skill-manager/inventory.json --md ~/workspace/skill-manager/inventory.md`
2. 每条技能字段：name、category、source_type（system/custom）、intro（原文介绍）、intro_zh（中文介绍，映射见 references/intro-zh.json）、source_url（原仓库链接，映射见 references/source-urls.json，可为空）、health（green/yellow/orange/red + 原因）、call_example（可复制调用示例）、mentions_key_or_paid、skill_md_bytes、has_scripts/references/templates。
3. 新技能不在 intro-zh.json 里时，先为它补一条中文一句话介绍再生成面板；有公开原仓库且能核实链接时补进 source-urls.json，核实不了就留空，绝不编链接。

## 面板结构

- 顶部统计：技能总数、自定义数量、系统自带数量、健康分布（绿/黄/橙/红各多少）、功能重叠候选组数。
- 搜索与筛选：关键词搜索（能搜技能名、中文介绍、原文介绍）、分类筛选、来源筛选（全部/自定义/系统自带）。
- 卡片列表，每张卡包含：
  - 健康色标圆点 + 技能名；有 source_url 时技能名可点击跳转原仓库（新窗口打开），没有链接的保持普通文本。
  - 分类标签、来源标签（自定义/系统自带）、健康状态文字（如「绿 · 健康」）。
  - 介绍中英双语：intro_zh 中文主显示，原文 intro 作为次行小字；两者相同时只显示中文，避免重复。
  - 元信息行：说明文件大小、是否含脚本/参考资料、是否提及 Key/付费、使用记录（无调用记录时标「使用记录未知」，不编造常用/闲置）。
  - 可一键复制的调用示例（如「用 $技能名 帮我处理一下」）+ 复制按钮，复制后有「已复制」反馈。
  - 星标收藏（可切换、保存状态）、添加/编辑个人备注（保存状态）。
- 底部两个区块：
  - 功能重叠候选：同主题多技能分组列出，供人工确认，不自动判橙、不自动清理。
  - 附带盘点：Git 项目、定时任务文件、全局规则文件，只报名称与数量，不读内容、不报凭据。
- 「重新盘点」按钮：只读重扫技能目录、重新生成 inventory.json 并更新面板；星标和备注必须保留，不被刷新冲掉；刷新后报新增/消失/健康状态变化。
- 不默认装每日自动刷新定时任务；用户明确要求自动刷新时才加。

## 铁律（与 SKILL.md 一致）

只读盘点不改原技能文件；使用数据查不到标未知；不展示密码、Token、API Key；清理必须用户确认、先归档可恢复；每条健康标记带具体原因。
