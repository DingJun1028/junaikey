# Muse 技能管理中心（muse-skill-manager）

给 Muse 装了几十上百个 Skill，结果自己都忘了装过什么？

这个技能让 Muse 自己盘点自己：只读扫描已安装技能，分类整理、健康体检，再生成一个手机电脑都能看的可视化管理面板。以后装过的东西，全都一目了然。

![技能管理面板：统计、健康分布、搜索筛选与技能卡片](docs/screenshots/panel-overview.png)

## 它能做什么

- 📦 **自动盘点**：统计系统技能与自定义技能，按 AI 创作、视频制作、信息搜索、办公效率、编程开发、自动化等用途分类，并附带盘点 Git 项目、定时任务与全局规则文件
- 📊 **使用情况**：哪些天天在用、哪些装完吃灰——以实际调用记录为准，查不到就标未知，绝不编造
- 🚦 **健康体检**：🟢 健康 / 🟡 观察 / 🟠 重复冲突 / 🔴 建议清理，每条标记都写具体原因；同主题多技能列为功能重叠候选供人工确认
- 💬 **一键复制调用指令**：每个技能配中文介绍和调用示例，再不用翻聊天记录找触发词
- 🗂️ **安全清理**：闲置技能先归档、保留恢复路径，未经确认绝不删除
- 🔄 **持续更新**：装新技能同步更新面板，支持一键刷新对比变化

## 面板预览

装上后说一句「启用」，Muse 只读盘点全部技能，生成上面的管理面板。每张卡中英双语介绍，点技能名跳转原仓库，调用示例一键复制，还能星标收藏、写备注：

![技能卡片特写：双语介绍、原仓库链接、复制调用示例](docs/screenshots/card-detail.png)

手机上同样好用：

<img src="docs/screenshots/mobile.png" width="360" alt="移动端面板">

## 安全原则

- 全程只读盘点，不修改、不移动、不删除原有文件
- 不展示密码、Token、API Key，只标注是否需要 Key / 付费
- 使用数据查不到就标「未知」，不拿文件大小冒充 Token 消耗
- 清理必须经用户确认，先备份归档，可恢复

## 安装

把本仓库克隆到 Muse 自定义技能目录：

```bash
git clone https://github.com/zhenbai123/muse-skill-manager ~/workspace/custom-skills/muse-skill-manager
```

或用 skills CLI：

```bash
npx skills add zhenbai123/muse-skill-manager
```

## 使用

装好后直接对 Muse 说：

- 「盘点一下我装了哪些技能」
- 「给我做一个技能管理面板」
- 「哪些技能重复了、哪些在吃灰？」
- 「刷新技能面板」

也可以单独跑盘点脚本（零第三方依赖）：

```bash
python3 scripts/inventory.py --json inventory.json --md inventory.md
```

## 目录结构

```
muse-skill-manager/
├── SKILL.md                  # 技能正本：触发条件、工作流程、安全铁律
├── scripts/
│   └── inventory.py          # 只读盘点脚本（标准库，零依赖）
├── references/
│   ├── health-rules.md       # 四色健康体检规则
│   ├── panel-spec.md         # 管理面板规格（装上即生成同款面板）
│   ├── intro-zh.json         # 技能中文介绍映射
│   └── source-urls.json      # 技能原仓库链接映射
└── docs/screenshots/         # 面板预览截图
```

## 许可

MIT
