---
layout: post
title: "Token 究竟花在哪了"
date: 2026-12-15 11:10:00 +0800
author: Ren Xin Qiang
categories: [大模型]
tags: [LLM, Token, Agent, Claude Code, Prompt优化, 成本控制]
summary: "从 BPE 分词原理与全球主流模型定价出发，深度拆解 Thinking Token、Agent 上下文复利、格式与语言效率等隐性消耗，并给出实战省钱策略、本地部署经济账以及 API 中转站与运营商套餐全景对比。"
---

## 一、Token 是什么？

### 1.1 Token 的定义

Token 是大语言模型处理文本的**最小单位**。它不是"字"，不是"词"，而是模型的"分词器"（tokenizer）把文本切分后的一个个片段。

**类比理解**：把 Token 想象成乐高积木。模型有一个"积木盒"（词表），里面装了大约 20 万块形状各异的积木。你输入的任何文字，模型都要从盒子里找积木来拼出来。

### 1.2 词表是怎么来的？——像背单词一样造出来的

模型的词表通过 **BPE（Byte Pair Encoding）** 算法在训练前生成，过程类似这样：

```mermaid
flowchart LR
    S1["第1步：拆成单字母<br/>'the cat' → [t][h][e][ ][c][a][t]"] --> S2["第2步：统计高频相邻对<br/>'t'+'h' 出现数亿次 → 合并为 'th'"]
    S2 --> S3["第3步：继续迭代合并<br/>'th'+'e' 出现数亿次 → 合并为 'the'"]
    S3 --> S4["第4步：重复数万次<br/>凑够 ~20 万词表，'the' 成为完整积木"]
```

**结果**：

- 像 "the"、"and"、"hello" 这种超常见的词 → 在词表里有完整条目 → **1 个 token**
- 像 "tokenizer" 这种不那么常见的词 → 词表里没有完整的 → 被拆成 "token" + "izer" → **2 个 token**
- 像 "Xiaoming" 这种罕见词 → 词表里更没有 → 被拆成 "X" + "iao" + "ming" → **3 个 token**

**规律**：

- 越常见的词 → 词表里有现成积木 → 1 个 token → 便宜
- 越罕见的词 → 要用多块小积木拼 → 多个 token → 贵钱
- 中文每个字都不算"常见"（对英文为主的模型来说） → 所以中文普遍比英文费 token

### 1.3 不同内容的 Token 消耗

| 内容类型 | 大约 1 Token 等于 | 100 Token 大约是 |
| :--- | :--- | :--- |
| **英文** | ~4 个字符 / ~0.75 个单词 | ~75 个单词 / ~333 个字符 |
| **中文** | ~0.5~0.7 个汉字 | ~50~70 个汉字 |
| **代码** | 变量名/关键字各算 | ~40~60 行短代码 |
| **标点/符号** | 常见标点 1 个=1 token | 取决于 Unicode 编码 |

### 1.4 真实示例演示

用 OpenAI Tokenizer（`o200k_base`）实测：

| 输入内容 | Token 数 | 切分示例 |
| :--- | :--- | :--- |
| `"Hello, world!"` | 3 tokens | `["Hello", ",", " world!"]` |
| `"你好，世界！"` | 4 tokens | `["你好", "，", "世界", "！"]` |
| `"こんにちは世界"` | ~4 tokens | `["こんにちは", "世界"]`（实际可能拆更碎） |
| `"function hello() { return 'hi'; }"` | 10 tokens | 关键字、标识符、符号各自独立切分 |
| `"tokenizer"` | 2 tokens | `["token", "izer"]` |
| `"unforgettable"` | 3 tokens | `["un", "forget", "table"]` |

### 1.5 自己动手试

去 [OpenAI Tokenizer](https://platform.openai.com/tokenizer) 输入任何文字，实时看到每个 token 的切分方式（不同颜色高亮）。

---

## 二、Token 怎么计费？

### 2.1 Input vs Output Token

| 方向 | 含义 | 类比 |
| :--- | :--- | :--- |
| **Input Token（上行）** | 你发给模型的所有内容 | 上传流量 |
| **Output Token（下行）** | 模型生成返回给你的内容 | 下载流量 |

**两者都计费，但价格不同！** 几乎所有厂商的 Output Token 价格都是 Input 的 3~5 倍。

### 2.2 为什么 Output 更贵？

- Input：模型只需"读一遍"（并行处理）
- Output：模型需要逐个 token 生成（自回归，每个 token 都要完整推理一次）
- 算力消耗差距约 3~5 倍，所以定价也是 3~5 倍

### 2.3 各模型计费规则对比

| 厂商 | 计费方式 | Input 与 Output 是否同价 |
| :--- | :--- | :--- |
| OpenAI | 分别计费 | 否，Output 4x Input |
| Anthropic | 分别计费 | 否，Output 5x Input |
| Google | 分别计费 | 否，Output 4~6x Input |
| DeepSeek | 分别计费 | 否，Output 2x Input |
| 阿里云 | 分别计费 | 否，Output 4x Input |
| 智谱AI | 分别计费 | 否，Output 3x Input |

---

## 三、一个项目到底要花多少钱？

### 3.1 全球主流模型价格对比（2026年5月）

> 统一换算为 **美元 / 百万 Token**，方便横向对比

#### 海外模型

| 厂商 | 模型 | 输入价格 | 输出价格 | 上下文窗口 |
| :--- | :--- | :--- | :--- | :--- |
| **OpenAI** | GPT-4o | $2.50 | $10.00 | 128K |
| | GPT-4.1 | $2.00 | $8.00 | 1M |
| | GPT-4o mini | $0.15 | $0.60 | 128K |
| **Anthropic** | Claude Opus 4.7 | $5.00 | $25.00 | 1M |
| | Claude Sonnet 4.6 | $3.00 | $15.00 | 1M |
| | Claude Haiku 4.5 | $1.00 | $5.00 | 200K |
| **Google** | Gemini 3.1 Pro | $2.00 | $12.00 | 1M |
| | Gemini 3.5 Flash | $1.50 | $9.00 | 1M |
| | Gemini 2.5 Flash-Lite | $0.10 | $0.40 | 1M |
| **DeepSeek** | V4 Pro | $1.74 | $3.48 | 1M |
| | V4 Flash | $0.14 | $0.28 | 1M |

#### 国内模型（人民币 元/百万Token）

| 厂商 | 模型 | 输入价格 | 输出价格 | 上下文窗口 |
| :--- | :--- | :--- | :--- | :--- |
| **智谱AI** | GLM-5.1 | ~3.4元 | ~13元 | 128K |
| | GLM-4 | 4.8元 | 14.4元 | 128K |
| **MiniMax** | M2.7 | 2.1元 | 8.4元 | 205K |
| | M2.5 | ~1.1元 | ~4元 | 200K |
| **火山引擎(豆包)** | Doubao Pro | ~0.8元 | ~2元 | 128K |
| | Doubao Lite | 极低价（曾低至0.8元/千万Token） | — | 128K |
| **阿里云(通义千问)** | Qwen3-Max | 2.5元 | 10元 | 128K |
| | Qwen3.5-Plus | 0.8元 | 4.8元 | 128K |
| | Qwen-Long | 0.5元 | 2元 | 1000K |
| | Qwen-Turbo | 0.3~0.6元 | 1~2元 | 128K |
| **Moonshot(Kimi)** | K2.6 | ~6.8元 | ~28.8元 | 256K |
| | K2.5 | ~4.3元 | ~21.6元 | 256K |

> 注：国内模型美元换算按 1 USD ≈ 7.2 CNY 参考

### 3.2 一眼看懂：同样输入 100 万 Token，各家花多少？

以 **100 万输入 + 10 万输出** 为例（一次中型对话场景）：

| 模型 | 总花费(美元) |
| :--- | :--- |
| GPT-4o | $3.50 |
| Claude Opus 4.7 | $7.50 |
| Claude Sonnet 4.6 | $4.50 |
| Gemini 3.1 Pro | $3.20 |
| DeepSeek V4 Pro | $2.09 |
| DeepSeek V4 Flash | $0.17 |
| Qwen3-Max | ~$0.49 |
| Qwen3.5-Plus | ~$0.18 |
| 豆包 Pro | ~$0.14 |

**结论**：最贵和最便宜之间相差 **50 倍以上**。

### 3.3 项目级花费估算

| 项目规模 | 日均 Token 消耗 | 月花费(GPT-4o) | 月花费(DeepSeek V4 Flash) | 月花费(Qwen3.5-Plus) |
| :--- | :--- | :--- | :--- | :--- |
| 小型（个人开发者/小工具） | ~50万 Token | ~$2.5 | ~$0.08 | ~$0.06 |
| 中型（团队协作/日常编码） | ~2000万 Token | ~$100 | ~$3.4 | ~$2.4 |
| 大型（企业级/高频调用） | ~2亿 Token | ~$1000 | ~$34 | ~$24 |

### 3.4 省钱杀手锏：Batch API 与缓存

| 优化方式 | 折扣幅度 | 适用场景 |
| :--- | :--- | :--- |
| Batch API（异步批量） | 50% off | 非实时任务、数据处理(agent模型不支持) |
| Prompt Caching（缓存命中） | 最高 90% off | 重复 system prompt、RAG |
| 低峰时段调用（DeepSeek） | 额外 50~75% off | 非紧急任务 |

> 定价数据来源：[OpenAI Pricing](https://openai.com/api/pricing/)、[Anthropic Pricing](https://platform.claude.com/docs/en/about-claude/pricing)、[Google Gemini Pricing](https://ai.google.dev/gemini-api/docs/pricing)、[DeepSeek Pricing](https://api-docs.deepseek.com/quick_start/pricing)、[智谱AI](https://bigmodel.cn/pricing)、[MiniMax](https://www.minimaxi.com/pricing)、[火山引擎](https://www.volcengine.com/docs/82379/1544106)、[阿里云百炼](https://developer.aliyun.com/article/1714977)、[Moonshot Kimi](https://platform.kimi.com/docs/pricing/chat)

---

## 四、Token 究竟花在哪了

### 4.1 隐性 Token 消耗——你没注意到的"偷跑"

大多数人只关注自己打的那几行字，却忽略了真正吃 Token 的大头：

```mermaid
flowchart LR
    P1["1. System Prompt 系统提示词<br/>~500 - 2,000 tokens"] --> REQ["一次 API 请求的<br/>完整 Input Token"]
    P2["2. 历史对话消息（多轮记忆）<br/>~1,000 - 50,000 tokens"] --> REQ
    P3["3. 工具/函数定义（Function Calling）<br/>~200 - 1,000 tokens"] --> REQ
    P4["4. RAG 检索结果（知识库注入）<br/>~500 - 5,000 tokens"] --> REQ
    P5["5. 你这次的提问（用户输入）<br/>~50 - 500 tokens"] --> REQ
```

**真相**：你以为花了 50 token 问了一句话，实际上行可能消耗了 5000+ token。

### 4.2 Thinking Token——新的隐性消耗

2025~2026 年兴起的"推理模型"（如 Claude Extended Thinking、DeepSeek R1）会产生 **Thinking Token**：

- 模型内部的推理链条，用户不一定看得见
- **按 Output Token 价格计费**
- 一个复杂推理任务可能产生 10,000+ thinking tokens
- 你看到的回答可能只有 200 token，但实际账单可能是 10,200 token 的 output

#### 4.2.1 推理努力等级（Reasoning Effort）——Low / Medium / High

模型提供 **推理努力等级** 参数，控制"思考多深再回答"。等级越高，Thinking Token 消耗越大：

| 等级 | 含义 | Thinking Token 消耗 | 响应速度 | 适用场景 |
| :--- | :--- | :--- | :--- | :--- |
| **Low** | 快速回答，几乎不做深度推理 | 极少（~100~500） | 最快 | 简单问答、翻译、格式化、补全 |
| **Medium** | 适度推理，平衡速度和质量 | 中等（~1,000~5,000） | 中等 | 一般编程、解释概念、单文件修改 |
| **High** | 深度推理，充分思考后再回答 | 大量（~5,000~50,000+） | 最慢 | 复杂数学、架构设计、疑难 debug、多步推理 |

**费用差距实测**

同一个问题 **"用 TypeScript 实现一个 LRU Cache"**：

| 推理等级 | Thinking Token | 可见 Output | 总 Output 计费 | 按 Sonnet 4.6 花费 |
| :--- | :--- | :--- | :--- | :--- |
| **Low** | ~200 tokens | ~400 tokens | 600 tokens | $0.009 |
| **Medium** | ~2,000 tokens | ~500 tokens | 2,500 tokens | $0.0375 |
| **High** | ~10,000 tokens | ~600 tokens | 10,600 tokens | $0.159 |

> **实测结论**：High 是 Low 的 **~18 倍花费**，但回答质量只提升了一点点（因为这个任务本身不难）。

**各厂商的实现方式**

| 厂商 | 参数名 | 可选值 | 说明 |
| :--- | :--- | :--- | :--- |
| **Anthropic (Claude)** | `thinking.budget_tokens` | 数值（1024~128000） | 直接指定 thinking 预算上限 |
| **OpenAI** | `reasoning_effort` | low / medium / high | 三档离散选择 |
| **OpenAI (o系列)** | `max_completion_tokens` | 数值 | 限制推理+输出的总 token 数 |
| **DeepSeek R1** | 无显式控制 | 自动深度推理 | 模型自行决定推理深度 |
| **Claude Code** | 界面切换 | 默认 / Extended Thinking | 开启后 thinking 预算可达 128K |

**实用建议——按任务选等级**

```mermaid
flowchart LR
    T["任务复杂度评估"] --> L["Low（几乎不思考）"]
    T --> M["Medium（适度推理）"]
    T --> H["High（深度推演）"]

    L --> L1["格式化 JSON / 写表单验证函数<br/>模板类、确定性任务"]
    M --> M1["解释代码逻辑 / 重构模块考虑扩展性<br/>需要上下文理解与设计思考"]
    H --> H1["排查 Race Condition / 设计分布式锁<br/>复杂因果链与多方案权衡"]
```

**核心认知**

- **Thinking Token 是隐性的 Output Token**——看不见但照样按最贵价格计费
- **简单任务开 High = 纯浪费**：模型会"过度思考"一个不需要思考的问题，白花 10~50 倍的钱
- **省钱杀手锏**：默认用 Low/Medium，只有遇到真正难题才切 High
- **类比**：Low 就像瞟一眼就回答，Medium 是想一想再回答，High 是认真推演半天再回答——你不会花 30 分钟思考"1+1 等于几"

### 4.3 Agent 操作文件时的 Token 真实消耗——以 Claude Code / Cursor 为例

这是最贴近日常开发的场景。当你用 AI Agent（如 Claude Code、Cursor Agent）编辑代码时，**你以为只花了几百 token，实际可能是几万甚至十几万。**

#### 4.3.1 一次 "Hello" 的真实开销

当你在 Claude Code 中只是输入 "Hello"：

```mermaid
pie title Claude Code 输入一次「Hello」的实际 Input Token 构成（总计 20,000+）
    "工具定义 JSON Schema (~16,856)" : 16856
    "系统指令与安全规范 (~3,777)" : 3777
    "项目规则 Rules/Skills (~500)" : 500
    "你输入的 Hello (~1)" : 1
```

其中占比最高的 **25 个工具 JSON Schema（~16,856 tokens，约 80%）** 细分如下：

- **Bash 工具 schema**：~3,145 tokens（单个最大）
- **Read / Edit / Write / Glob / Grep 等文件工具**：~8,000 tokens
- **Agent 工具 schema**：~1,856 tokens
- **其余工具**：~3,855 tokens

**结论：你说一个字，Agent 先花了 2 万+ token 的"启动成本"。**

#### 4.3.1.1 Rules / Skills——每次请求都在"默默烧钱"的配置层

2025~2026 年，各 AI 编码工具普遍引入了 **Rules（规则）** 和 **Skills（技能）** 机制，让用户可以自定义 Agent 的行为规范。这些内容**每次请求都会作为 system prompt 的一部分发送给模型**，是一笔容易被忽视的固定开销。

**各工具的规则/技能机制对比**

| 工具 | 机制名称 | 配置位置 | 加载方式 | 典型 Token 消耗 |
| :--- | :--- | :--- | :--- | :--- |
| **Claude Code** | CLAUDE.md | 项目根目录 `CLAUDE.md` | 每次请求自动注入 | 500~3000 tokens |
| **Claude Code** | Skills（技能） | `.claude/skills/` 目录 | 按需触发或始终加载 | 200~1500 tokens/个 |
| **Claude Code** | Memory（记忆） | `.claude/memory/` 目录 | 每次加载索引文件 | 200~800 tokens |
| **Cursor** | Rules for AI | `.cursor/rules/` 或设置面板 | always / auto / manual | 200~2000 tokens/条 |
| **Cursor** | .cursorrules（旧版） | 项目根目录 `.cursorrules` | 每次请求自动注入 | 500~3000 tokens |
| **Windsurf** | Rules | `.windsurfrules` 或设置 | 每次请求自动注入 | 500~2000 tokens |
| **GitHub Copilot** | Instructions | `.github/copilot-instructions.md` | 每次请求自动注入 | 300~1500 tokens |
| **Cline** | Rules | `.clinerules` | 每次请求自动注入 | 500~2000 tokens |

**真实开销计算**

假设你配置了以下规则：

```mermaid
flowchart TD
    subgraph CC["Claude Code 典型配置（always 合计 ~1,500 tokens）"]
        C1["CLAUDE.md 团队编码规范<br/>~1,200 tokens · 始终加载"]
        C2[".claude/memory/MEMORY.md<br/>~300 tokens · 始终加载"]
        C3[".claude/skills/commit.md<br/>~400 tokens · 按需触发"]
        C4[".claude/skills/review.md<br/>~600 tokens · 按需触发"]
    end

    subgraph CU["Cursor 典型配置（always 合计 ~1,300 tokens）"]
        U1[".cursor/rules/style.mdc<br/>~800 tokens · always"]
        U2[".cursor/rules/testing.mdc<br/>~500 tokens · always"]
        U3[".cursor/rules/react.mdc<br/>~600 tokens · auto 按需"]
    end
```

**每次请求的隐性规则开销**：

| 场景 | Rules Token 消耗 | 10 轮对话累计（重复发送） | 按 Sonnet 花费 |
| :--- | :--- | :--- | :--- |
| 轻量配置（1 个 CLAUDE.md） | ~800 tokens | 8,000 tokens | $0.024 |
| 中等配置（规则+技能+记忆） | ~2,500 tokens | 25,000 tokens | $0.075 |
| 重度配置（多条 always 规则） | ~5,000 tokens | 50,000 tokens | $0.15 |

**一天 50 次对话 × 中等配置 = 12.5 万 token 纯花在规则上 = ¥2.7/天。**

**Rules/Skills 的 Token 优化建议**

| 做法 | 效果 | 说明 |
| :--- | :--- | :--- |
| 精简 always 规则，只放真正每次都需要的 | 省 30~60% 规则开销 | 大部分规则用 auto/manual 模式就够 |
| 一条规则控制在 500 token 以内 | 避免规则膨胀 | 写简洁指令，不要写长篇解释 |
| 避免在规则中放示例代码 | 示例代码极费 token | 改为引用文件路径，让 Agent 需要时再读 |
| 定期审计规则实际使用率 | 删除无效规则 | 从未触发的 auto 规则可以删掉 |
| 团队统一规则，避免重复 | 减少冗余 | 多人同一项目避免各自加同类规则 |
| 利用 Prompt Caching | 规则部分走缓存 | 规则是固定前缀，天然适合缓存（省 90%） |

> **核心认知**：Rules/Skills 本质上就是被自动拼接到 system prompt 里的文本。写 1000 token 的规则 = 每次请求无条件多花 1000 token 的 input。好的规则应该像好的代码一样精简——用最少的 token 传达最准确的意图。

#### 4.3.2 各种文件操作的 Token 消耗拆解

以一个真实的开发会话为例：**"帮我修改 src/auth.ts 中的登录逻辑 bug"**

```mermaid
sequenceDiagram
    participant U as 开发者
    participant A as AI Agent
    participant T as 本地工具 Read/Edit/Bash

    Note over A: 1. 基础开销（工具定义 + 系统指令）~20,000 Input
    U->>A: 2. 提问修复登录 bug（+30 Input）
    A->>T: 3. 思考并调用 Read src/auth.ts（+200 Output）
    T-->>A: 4. 返回 300 行源码（+4,500 Input，累计 24,730）
    A->>T: 5. 分析后继续 Read src/utils/token.ts（+500 Output）
    T-->>A: 6. 返回 150 行源码（+2,200 Input，累计 27,430）
    A->>T: 7-8. 制定方案并 Edit diff 20 行（+1,200 Output / +300 Input）
    A->>T: 9. 执行 Bash npm test（+50 Input）
    T-->>A: 10. 返回测试日志输出（+3,000 Input，累计 31,980）
    A-->>U: 11. 输出修复总结（+300 Output，总计 ~32,200 tokens）
```

| 汇总项 | Input Token | Output Token | 总计 |
| :--- | :--- | :--- | :--- |
| **单次 Bug 修复会话** | ~30,000 | ~2,200 | **~32,200 tokens** |

按 Claude Sonnet 4.6 计价：`30,000 × $3/M + 2,200 × $15/M = $0.09 + $0.033 = $0.123`

**一次简单的 bug 修复，花了约 ¥0.9（不到一块钱）。看起来不多，但一天修 20 个 bug 就是 ¥18。**

#### 4.3.3 各操作类型的 Token 消耗对照表

| 操作类型 | 典型 Token 消耗 | 说明 |
| :--- | :--- | :--- |
| **Read 读文件** | 文件行数 × 15~20 tokens | 100行文件 ≈ 1,500~2,000 tokens |
| **Edit 编辑文件（diff）** | old_string + new_string 的 token 数 | 修改 10 行 ≈ 200~400 tokens（只传差异） |
| **Write 创建/覆盖文件** | 整个文件内容的 token 数 | 创建 200行文件 ≈ 3,000~4,000 tokens |
| **Bash 执行命令** | 命令 + 输出结果 | `npm test` 输出可达 3,000~10,000 tokens |
| **Glob 搜索文件** | 很少（返回路径列表） | ~100~500 tokens |
| **Grep 搜索内容** | 取决于匹配结果数量 | 10 个匹配 ≈ 500~1,500 tokens |
| **Agent 子任务** | 独立上下文，重新计算 | 每次至少 20,000 tokens 基础开销 |

#### 4.3.4 Edit vs Write——为什么 diff 更省钱

```mermaid
flowchart LR
    S["场景：修改 500 行文件中的第 200 行"] --> W["方式一：Write（覆盖整个文件）<br/>Output 500 行 ≈ 8,000 tokens"]
    S --> E["方式二：Edit（只传 diff）<br/>Output old + new ≈ 40 tokens"]
    W --> WC["Sonnet 输出费用：$0.12"]
    E --> EC["Sonnet 输出费用：$0.0006<br/>省 200 倍！"]
```

这就是为什么 Claude Code 优先用 Edit 而不是 Write，也是为什么 Cursor 的"Apply diff"比"重写整个文件"便宜得多。

#### 4.3.5 对话轮次的复利效应——越聊越贵

Agent 模式下，**每一轮新消息都要把之前的所有历史重新发送一遍**：

| 对话轮次 | 本轮新增 Token | 需要重发的历史 | 实际消耗 Input |
| :--- | :--- | :--- | :--- |
| 第 1 轮 | 20,000 | 0 | 20,000 |
| 第 2 轮 | 5,000 | 20,000 | 25,000 |
| 第 3 轮 | 8,000 | 45,000 | 53,000 |
| 第 4 轮 | 3,000 | 53,000 | 56,000 |
| 第 5 轮 | 10,000 | 56,000 | 66,000 |
| … | … | … | … |
| 第 10 轮 | 5,000 | ~200,000 | ~205,000 |
| **10 轮累计** | **~60,000** | — | **~500,000 tokens** |

**10 轮对话，你可能只新增了 6 万 token 的内容，但实际发给 API 的 Input 累计超过 50 万 token。**

按 Sonnet 4.6 计价：500,000 × $3/M = **$1.5 仅 Input 就花了 ¥11。**

#### 为什么不能只发增量？——LLM 是无状态计算器，不是有记忆的大脑

你可能会想：为什么这么"蠢"？记住之前的对话不就好了？

答案是：**Transformer 架构决定了 LLM 本质上是一个纯函数**——输入什么算什么，调用之间完全失忆。所谓"多轮对话"是客户端每次把历史拼接在输入里重发，让模型"看起来"记得之前的内容。

| 为什么不能真的记住？ | 原因 |
| :--- | :--- |
| 注意力机制的要求 | 每个 token 必须能看到上下文中所有其他 token 才能正确计算 |
| 隐藏状态无法持久化 | 模型的中间状态是几十 GB 的张量，无法像数据库一样保存和恢复 |
| 语义依赖跨越全程 | 第 1 轮定义的变量名可能在第 10 轮被引用，摘要会丢失这些细节 |

**业界的缓解方案**：

- **Prompt Caching**：重复前缀不重复计算（省 90% 费用，但数据仍要传输）
- **KV Cache**：服务端缓存已计算的 key-value，新 token 只做增量计算（用户无感）
- **`/compact` 压缩**：用小模型把历史摘要成短文本（会丢细节）
- **滑动窗口**：只保留最近 N 轮（丢失早期上下文）

所以"每次重发"不是设计缺陷，是当前架构的本质限制。能做的是用 Caching 降低重复计算的费用：

```mermaid
flowchart LR
    subgraph SEND["第 5 轮对话实际发送给模型的完整上下文"]
        direction LR
        C["系统指令 + 第 1~4 轮历史<br/>✅ Prompt Caching 命中（仅收 10% 费用）"] --> N["第 5 轮新消息<br/>💰 正常全价计费"]
    end
    SEND --> LLM["模型增量计算并生成回复"]
```

#### 4.3.6 真实工作场景 Token 消耗案例

| 工作场景 | 预估轮次 | 文件操作次数 | 总 Token 消耗 | 花费(Sonnet 4.6) |
| :--- | :--- | :--- | :--- | :--- |
| 修一个简单 bug | 3~5 轮 | Read×2, Edit×1 | 30K~60K | $0.1~0.3 |
| 实现一个新功能（50行） | 8~12 轮 | Read×5, Edit×3, Bash×2 | 100K~200K | $0.5~1.0 |
| 重构一个模块（跨5个文件） | 15~25 轮 | Read×10, Edit×8, Bash×5 | 300K~600K | $1.5~3.0 |
| Debug 一个复杂问题 | 20~50 轮 | Read×15, Bash×20, Edit×5 | 500K~2M | $3~10 |
| 从零搭建一个项目 | 50~100 轮 | Write×20, Edit×30, Bash×15 | 1M~5M | $5~25 |

#### 4.3.7 Cursor / Windsurf 的情况

Cursor 等 IDE 集成的 Agent 也有类似的开销结构：

```mermaid
flowchart LR
    I1["系统 Prompt + 规则文件<br/>~2,000 - 5,000 tokens"] --> IDE["Cursor / Windsurf<br/>单次 AI 请求"]
    I2["代码索引检索结果<br/>~3,000 - 10,000 tokens"] --> IDE
    I3["当前打开文件内容<br/>~3,000 - 8,000 tokens"] --> IDE
    I4["多轮对话历史<br/>~5,000 - 40,000 tokens"] --> IDE
    I5["你的本次指令<br/>~50 - 200 tokens"] --> IDE
    I6["Agent 探索的文件内容（Agent 模式）<br/>~10,000 - 50,000 tokens"] --> IDE
```

一个 500 行 TypeScript 文件 ≈ 3,000~5,000 tokens。**Cursor 的 always-apply 规则如果有 5 条总计 2,000 token，那每次请求（包括自动补全）都会白白花这 2,000 token。**

#### 4.3.8 省 Token 的关键操作习惯

| 习惯 | 效果 | 原因 |
| :--- | :--- | :--- |
| 任务做完就 `/clear` | 省 50~80% | 清空历史，下一个任务从零开始 |
| 用 `/compact` 压缩上下文 | 省 30~50% | 自动摘要历史，保留关键信息 |
| 先 plan 再执行 | 省 40~60% | 避免错误 diff → revert → 重做的二次消耗 |
| 用 Edit 而非 Write | 省 90%+ (per file) | 只传差异，不传整个文件 |
| 限制 Bash 输出 | 省 10~30% | `pytest -q` 比 `pytest -v` 省几千 token |
| 用 `.claudeignore` 排除文件 | 省 20~40% | 避免 Agent 读 `node_modules`/`dist` |
| 拆分大任务为子 Agent | 省上下文膨胀 | 子 Agent 有独立上下文，不污染主会话 |
| 选对模型 | 省 50~80% 费用 | 简单操作用 Haiku，复杂决策才用 Opus |

---

## 五、什么内容最烧 Token？——格式与语言的双重影响

### 5.1 文本格式对比

以表达相同语义为基准：

| 内容格式 | 相对 Token 消耗 | 说明 |
| :--- | :--- | :--- |
| 纯文本（精简） | 1× (基准) | 最省 |
| Markdown | 1.1~1.2× | 标记符号占少量 |
| 代码 | 1.5~2× | 变量名、缩进、符号 |
| JSON | 2~3× | 大量引号、括号、key 名称 |
| XML/HTML | 3~5× | 标签极其冗余 |
| Base64 编码 | 4~6× | 最浪费 |

**实测示例**：表示同一条用户信息

| 格式 | 示例文本 | 估算 Token 数 |
| :--- | :--- | :--- |
| **纯文本** | `张三 25岁 北京` | ~8 tokens |
| **JSON** | `{"name":"张三","age":25,"city":"北京"}` | ~20 tokens |
| **XML** | `<user><name>张三</name><age>25</age><city>北京</city></user>` | ~35 tokens |

### 5.2 空白字符（空格/换行/Tab）的 Token 消耗

很多人以为空格"不算东西"，但**空白字符确实消耗 token**。只不过 tokenizer 的处理方式比较聪明——不是一个空格 = 一个 token。

#### 空白字符的 Token 计算规则

| 空白类型 | 处理方式 | 示例 |
| :--- | :--- | :--- |
| **单个空格** | 通常和后面的文字合并成一个 token | `" world"` 整体是 1 token（含前导空格） |
| **连续多个空格（缩进）** | 常见缩进模式可能被合并 | `"    "` (4空格) ≈ 1 token |
| **换行符 `\n`** | 通常 1 个 = 1 token | 空行也花 1 token |
| **Tab `\t`** | 1 个 tab ≈ 1 token | 和空格缩进消耗相近 |
| **连续空行** | 每行 1 token | 10 个空行 = 10 tokens 白白浪费 |

#### 实测示例（GPT-4o `o200k_base` tokenizer）

```text
"hello world"        → 2 tokens  ["hello", " world"]     ← 空格被粘到 world 上
"hello   world"      → 3 tokens  ["hello", "   ", "world"] ← 多余空格单独算
"    const x = 1;"   → 5 tokens  ["    ", "const", " x", " =", " 1;"] ← 4空格缩进占1token
"\n\n\n"             → 3 tokens  ← 3个空行花3个token
"\t\tif (x) {"      → 5 tokens  ["\t\t", "if", " (", "x", ") {"] ← 2个tab合并为1token
```

#### 代码文件中的空白 Token 影响

| 场景 | Token 影响 | 建议 |
| :--- | :--- | :--- |
| 正常缩进（2/4空格） | 每行 +1 token | 无需优化，必要开销 |
| 文件末尾大量空行 | 每空行 1 token，纯浪费 | 删掉 |
| 函数间过多空行分隔 | 每空行 1 token | 1~2 行足够，别留 5~6 行 |
| 注释中大段留白对齐 | 累积浪费 | 精简 |
| Minified 代码（无空格无换行） | 省 10~20% token | ⚠️ 但模型理解力下降，可能导致更多错误重试 |

#### 量化对比：同一份 200 行代码文件

```mermaid
flowchart LR
    F["同一份 200 行代码文件"] --> N["正常格式（4 空格缩进 + 适度空行）<br/>总计 ~3,030 tokens"]
    F --> M["Minified（删除所有非必要空白）<br/>总计 ~2,600 tokens"]

    N --> N1["代码内容 ~2,800<br/>缩进空白 ~200 · 空行 ~30"]
    M --> M1["仅省 ~430 tokens（约 14%）<br/>但模型理解力下降、易引发高价重试"]
```

**14% 的差距值得为此压缩代码吗？** 不值得。因为：

- 模型读 minified 代码更容易出错 → 可能多花几千 output token 来重试
- 模型编辑 minified 代码时 diff 定位困难 → 可能用 Write 覆盖整个文件（比 Edit 贵 200 倍）
- 正常缩进的 token 开销微乎其微，属于"必要成本"

#### 结论

- 空格/换行**确实算 token**，但正常代码格式的空白开销极小（~10~15%）
- **真正该消灭的是无意义空白**：文件末尾空行、过度空行分隔、多余的对齐空格
- **绝不建议为省 token 压缩代码格式**——得不偿失，模型理解力下降带来的重试成本远超空白省下的那点钱

### 5.3 图片的 Token 计算（Vision API）

OpenAI GPT-4o 的图片 Token 计算规则：

| 模式 | 计算方式 | 典型消耗 |
| :--- | :--- | :--- |
| **Low detail** | 固定 85 tokens | 始终 85 token |
| **High detail** | 85 + 170 × 瓦片数 | 取决于分辨率 |

High detail 计算步骤：

1. 图片缩放至最短边 768px
2. 按 512×512 切分瓦片
3. 每个瓦片 170 token + 基础 85 token

| 图片分辨率 | 瓦片数 | Token 消耗 | 按 GPT-4o 花费 |
| :--- | :--- | :--- | :--- |
| 512×512 | 1 | 255 tokens | $0.0006 |
| 1024×1024 | 4 | 765 tokens | $0.0019 |
| 2048×2048 | 16 | 2,805 tokens | $0.007 |
| 4096×4096 (超高清) | 先缩到2048 | 2,805 tokens | $0.007 |

**Claude 的图片计费**：按像素数计算，约 `(width × height) / 750` 个 token。一张 1000×1000 的图约 1,334 token。

**Gemini 的图片计费**：固定 258 tokens/张（不论分辨率）。

### 5.4 视频的 Token 消耗

视频 = 多张图片帧 + 音频转文字

| 视频时长 | 采样帧数(1fps) | 估算 Token 消耗 | 按 GPT-4o 花费 |
| :--- | :--- | :--- | :--- |
| 10 秒 | 10 帧 | ~7,650 tokens | ~$0.019 |
| 1 分钟 | 60 帧 | ~45,900 tokens | ~$0.115 |
| 10 分钟 | 600 帧 | ~459,000 tokens | ~$1.15 |

> Gemini 是目前唯一原生支持视频输入的主流模型，每秒视频约 263 tokens。

### 5.5 PDF/长文档

| 文档 | 页数 | 估算 Token 数 | GPT-4o input 花费 |
| :--- | :--- | :--- | :--- |
| 一份简历 | 2 页 | ~1,500 tokens | $0.004 |
| 技术文档 | 20 页 | ~15,000 tokens | $0.038 |
| 一本书(200页) | 200 页 | ~150,000 tokens | $0.375 |
| 法律合同 | 50 页 | ~50,000 tokens | $0.125 |

### 5.6 消耗排行榜（从最省到最费）

```mermaid
flowchart LR
    R1["纯文本<br/>1× 基准"] --> R2["Markdown<br/>1.1×"] --> R3["代码<br/>1.5×"] --> R4["JSON<br/>2~3×"] --> R5["图片 low<br/>~85 tokens"] --> R6["图片 high<br/>~765+ tokens"] --> R7["XML<br/>3~5×"] --> R8["视频<br/>极高"] --> R9["Base64<br/>4~6×"]
```

### 5.7 语言效率——同样的意思，不同语言花费不同

不仅格式会影响 Token 消耗，**语言本身也是一个巨大变量**。

**核心结论：英语是最省 Token 的语言。** 原因：主流模型 80%+ 训练数据是英文，tokenizer 对英文的压缩率最高。

### 5.8 各语言 Token 效率对比

同一语义："The large language model can understand and generate natural language"

| 语言 | 文本 | 估算 Token 数 | 相对英文倍率 |
| :--- | :--- | :--- | :--- |
| **英语** | The large language model can understand and generate natural language | ~11 tokens | 1× (基准) |
| **法语** | Le grand modèle de langage peut comprendre et générer le langage naturel | ~15 tokens | ~1.4× |
| **俄语** | Большая языковая модель может понимать и генерировать естественный язык | ~25 tokens | ~2.3× |
| **中文** | 大语言模型能够理解和生成自然语言 | ~18 tokens | ~1.6× |
| **日语** | 大規模言語モデルは自然言語を理解し生成できる | ~22 tokens | ~2× |
| **韩语** | 대규모 언어 모델은 자연어를 이해하고 생성할 수 있습니다 | ~28 tokens | ~2.5× |
| **阿拉伯语** | النموذج اللغوي الكبير يمكنه فهم وتوليد اللغة الطبيعية | ~30 tokens | ~2.7× |

### 5.9 为什么中文更费 Token？

1. **训练数据占比低**：GPT-4 训练数据中英文占 80%+，中文不到 5%
2. **BPE 合并频率低**：英文常见词（"the"、"and"）被合并为 1 token；中文每个字出现频率分散
3. **字符编码差异**：英文 ASCII 1 字节，中文 UTF-8 要 3 字节，字节序列更长
4. **词表分配不均**：200K 词表中，英文子词占绝大多数配额

### 5.10 中文优化的 Tokenizer

并非所有模型都"歧视"中文：

| 模型/Tokenizer | 中文效率 | 原因 |
| :--- | :--- | :--- |
| GPT-4o (`o200k_base`) | 一般（~1.5字/token） | 词表扩大，中文有改善 |
| DeepSeek | **最优**（~0.9字/token） | 专门针对中文优化 tokenizer |
| GLM（智谱） | 好（~1.6字/token） | 中文训练数据充足 |
| Qwen（通义） | 好（~1.5字/token） | 中文训练数据充足 |
| Claude | 一般（~1.4字/token） | 未专门优化中文 |
| Llama 系列 | **差**（~0.5字/token） | 中文训练占比极低 |

### 5.11 语言维度的实用建议

| 场景 | 建议 |
| :--- | :--- |
| 用海外模型处理中文 | 可以考虑用英文写 system prompt，节省 30~50% |
| 大量中文文本处理 | 优先选 DeepSeek/Qwen，tokenizer 效率高 + 单价低 |
| 多语言混合输入 | 英文关键词 + 中文说明，比纯中文省 token |
| 代码注释 | 写英文注释比中文注释省 token |

**结论：想省钱写代码？用英文 prompt。**

### 5.12 语言漂移——输入中文却输出英文/韩语，Token 白白浪费

#### 现象描述

你用中文提问，模型却返回英文、韩语甚至日语混杂的回答。这段 output token **既无法直接使用，又按最贵的 output 价格计费**——相当于花了 5 倍价格买了一堆废品。

#### 为什么会发生？

| 原因 | 机制 | 触发场景 |
| :--- | :--- | :--- |
| **训练数据分布偏斜** | 80%+ 训练语料为英文，模型生成时英文 token 的先验概率天然更高 | 任何场景都可能 |
| **System Prompt 语言干扰** | 系统指令用英文写，模型"认为"当前会话语言是英文 | 使用英文 system prompt 时 |
| **上下文语言混杂** | 对话历史中混入了英文代码/日志/报错信息，模型跟着"跑偏" | 编程场景、debug 场景 |
| **Unicode 邻近混淆** | 中日韩文字共享部分 Unicode 区间（CJK统一汉字），模型有时分不清当前"该输出哪种语言" | 短文本、缺乏上下文时 |
| **Token 概率竞争** | 生成下一个 token 时，英文候选词的 logit 得分高于中文对应词，尤其在技术术语场景 | 专业/技术类提问 |
| **温度采样放大噪声** | 高 temperature 下，低概率的异语言 token 也有机会被采样到，一旦"起了个头"就一路漂移 | temperature > 0.7 |

#### 漂移的代价计算

假设一次回复 500 output token 全部漂移成英文（你需要重新请求）：

```mermaid
flowchart LR
    D1["第 1 次回复漂移（作废）<br/>500 output × $15/M = $0.0075"] --> D2["第 2 次被迫重试<br/>重发 Input + 500 output ≈ $0.01"]
    D2 --> D3["单次漂移总浪费<br/>~$0.0175 / 次"]
    D3 --> D4["按每天 20 次漂移估算<br/>月浪费 ≈ $10.5（约 ¥76）"]
```

对于高频调用的 Agent 场景，漂移造成的重试累积起来是一笔可观的浪费。

#### 防治方法

| 方法 | 做法 | 有效程度 | 适用场景 |
| :--- | :--- | :--- | :--- |
| **显式语言指令** | 在 system prompt 中加入："始终使用中文回复，无论用户输入什么语言" | ⭐⭐⭐⭐ | 所有场景 |
| **中文 system prompt** | 把整个 system prompt 写成中文，让模型从一开始就处于"中文语境" | ⭐⭐⭐⭐ | 不需要英文 system prompt 时 |
| **末尾锚定** | 用户消息末尾追加一句"请用中文回答" | ⭐⭐⭐ | 简单直接 |
| **降低 temperature** | 设为 0~0.3，减少异语言 token 被采样的概率 | ⭐⭐⭐ | 不需要创造性输出时 |
| **语言检测+自动重试** | 代码层检测 output 语言，如果不符则自动重新请求（加强指令） | ⭐⭐⭐⭐⭐ | API 调用场景 |
| **few-shot 示例** | 在 prompt 中给 1~2 个中文 QA 示例，强化语言模式 | ⭐⭐⭐ | 有 few-shot 空间时 |

#### 关键认知

- 语言漂移不是 bug，是概率模型的固有特性——英文 token 的"势能"天然更高
- **越短的输入越容易漂移**（上下文不足以"锚定"语言）
- **越专业的术语越容易漂移**（技术词汇的英文 token 概率远高于中文对应词）
- 预防 > 重试：在 system prompt 层面把语言钉死，比事后检测重试省得多

---

## 六、省 Token 实战——优化策略与量化工具

### 6.1 Prompt 精简技巧

**反面示例**（浪费 Token）：

```text
请你帮我写一个函数，这个函数的功能是接收一个数组作为参数，
然后遍历这个数组，找出里面所有大于10的数字，
最后把这些数字放到一个新数组里返回。请用JavaScript来写。
```
→ 约 120 tokens

**正面示例**（精简版）：

```text
JS函数：过滤数组中>10的元素
```
→ 约 15 tokens

**效果一样，省了 87% 的 input token。**

### 6.2 System Prompt 优化

| 做法 | Token 消耗 | 建议 |
| :--- | :--- | :--- |
| 用 Prompt Caching | 首次写入后，后续 90% off | ✅ |
| 精简 system prompt | 从 2000→500 token | ✅ |
| 把规则文档放 RAG 按需检索 | 只取相关部分 | ✅ |

### 6.3 模型组合策略（Router 模式）

```mermaid
flowchart LR
    U["用户请求"] --> R{"路由判断<br/>小模型 / 规则"}
    R -->|"简单问题（FAQ / 格式化）"| M1["Haiku / Flash-Lite<br/>$0.10 - $1 / M"]
    R -->|"中等问题（需理解上下文）"| M2["Sonnet / GPT-4o-mini<br/>$0.15 - $3 / M"]
    R -->|"复杂问题（深度决策/编码）"| M3["Opus / GPT-4o<br/>$2.5 - $5 / M"]
```

实际案例：某客服系统

- 70% 问题用 Haiku 处理（FAQ类）
- 25% 用 Sonnet 处理（需要理解上下文）
- 5% 升级到 Opus（复杂投诉/退款决策）
- **综合成本降低 60~70%**

### 6.4 上下文管理——别把聊天记录全塞进去

| 策略 | 说明 | 节省幅度 |
| :--- | :--- | :--- |
| 滑动窗口 | 只保留最近 N 轮对话 | 50~80% |
| 摘要压缩 | 用小模型把历史对话压缩成摘要 | 70~90% |
| RAG 替代记忆 | 把历史存向量库，按需检索 | 80~95% |
| 分段对话 | 任务完成后开新会话 | 视情况 |

### 6.5 真实对比案例

场景：让 AI 帮忙 code review 一个 500 行文件

| 做法 | Input Token | Output Token | GPT-4o 花费 |
| :--- | :--- | :--- | :--- |
| 直接发整个文件 + "帮我 review" | ~3000 | ~1500 | $0.0225 |
| 只发 diff（git diff 结果 50 行） | ~400 | ~800 | $0.009 |
| 分段发：先发函数签名，再发重点函数 | ~800 | ~600 | $0.008 |

**只发 diff，省了 60%。**

### 6.6 开发工具配置建议

| 工具 | 省 Token 配置 |
| :--- | :--- |
| Cursor/Claude Code | 用 `.cursorignore` 排除 `node_modules`、`dist` 等 |
| GitHub Copilot | 关闭不需要的文件上下文 |
| RAG 应用 | chunk_size 控制在 500~1000 token，top_k 设为 3~5 |
| Agent 应用 | 限制工具描述长度，精简 function schema |

### 6.7 动手量化——用脚本验证你省了多少

#### Python 脚本：统计文本 Token 数

```python
#!/usr/bin/env python3
"""统计文本或文件的 Token 消耗量"""
import tiktoken

def count_tokens(text: str, model: str = "gpt-4o") -> int:
    """计算文本的 token 数量"""
    encoding = tiktoken.encoding_for_model(model)
    return len(encoding.encode(text))

def estimate_cost(input_tokens: int, output_tokens: int = 0, model: str = "gpt-4o") -> float:
    """估算 API 调用花费（美元）"""
    pricing = {
        "gpt-4o":       {"input": 2.50, "output": 10.00},
        "gpt-4o-mini":  {"input": 0.15, "output": 0.60},
        "gpt-4.1":      {"input": 2.00, "output": 8.00},
    }
    p = pricing.get(model, pricing["gpt-4o"])
    cost = (input_tokens * p["input"] + output_tokens * p["output"]) / 1_000_000
    return cost

# 使用示例
text = "Hello, how are you today?"
tokens = count_tokens(text)
print(f"文本: {text}")
print(f"Token 数: {tokens}")
print(f"预估花费(GPT-4o): ${estimate_cost(tokens):.6f}")
```

### 6.8 注意：各模型 Tokenizer 互不通用

**tiktoken 只能精确计算 OpenAI 模型的 Token 数。** 每家厂商有自己的 tokenizer，结果各不相同。

| 模型 | 精确计算方式 | 是否可离线 | 说明 |
| :--- | :--- | :--- | :--- |
| **OpenAI (GPT系列)** | `tiktoken` 库 | ✅ 离线 | `pip install tiktoken` |
| **Anthropic (Claude)** | API `count_tokens` 端点 | ❌ 需联网 | 免费调用，不消耗额度 |
| **Google (Gemini)** | API `countTokens` 方法 | ❌ 需联网 | 免费 |
| **DeepSeek** | `transformers` 加载 tokenizer | ✅ 离线 | `AutoTokenizer.from_pretrained("deepseek-ai/DeepSeek-V3")` |
| **Qwen (通义)** | `transformers` 加载 tokenizer | ✅ 离线 | `AutoTokenizer.from_pretrained("Qwen/Qwen2.5-72B")` |
| **GLM (智谱)** | `transformers` 加载 tokenizer | ✅ 离线 | 开源模型可本地加载 |

> 开源模型（DeepSeek/Qwen/GLM/Llama）首次需下载 tokenizer 文件（几 MB），之后可离线使用。
>
> Claude/Gemini 未公开 tokenizer，只能通过官方 API 计数。

**在线多模型计算器**（不写代码，浏览器直接用）：

- [howmanytokens.io](https://howmanytokens.io/) — 支持 39+ 模型对比
- [spaceprompts.com/tokenizer](https://www.spaceprompts.com/ai-tools/tokenizer) — 支持 Claude/GPT/Gemini/DeepSeek/Qwen

**各家之间差异有多大？** 同一段中文文本，不同 tokenizer 结果可能相差 ±20%~50%（尤其中文场景，DeepSeek 比 GPT 系列少用 30%+ 的 token）。所以精确计费时务必用对应模型的 tokenizer。

### 6.9 快速估算经验公式

不想写代码？用这个心算：

| 内容类型 | 快速心算公式 | 适用说明 |
| :--- | :--- | :--- |
| **英文** | `字符数 ÷ 4 ≈ Token 数` | 适用于主流英文 BPE 分词器 |
| **中文（GPT 系列）** | `汉字数 × 1.5 ≈ Token 数` | OpenAI / Claude 等海外模型 |
| **中文（DeepSeek）** | `汉字数 × 1.1 ≈ Token 数` | 针对中文词表专项优化 |
| **代码** | `代码行数 × 15~20 ≈ Token 数` | 按常见业务代码平均行宽估算 |

### 6.10 邪恶且极致做法

> 自建中转服务，抓包替换 user 内容（不建议这样做）

### 6.11 终极方案：自买硬件本地部署，彻底消灭 Token 费用？

#### 核心思路

买一台 Mac Mini / Mac Studio，跑开源大模型（Qwen、DeepSeek、Llama 等），API 请求全部走本地——**Token 费用永远是 ¥0**。

听起来很美，实际可行吗？答案是：**有条件地可行，但要算清楚账。**

#### 硬件方案与能跑的模型

| 硬件 | 价格（2026年） | 统一内存 | 能跑的最大模型 | 推理速度（token/s） |
| :--- | :--- | :--- | :--- | :--- |
| **Mac Mini M4** (base) | ¥3,999 | 16GB | 7~8B（Q4量化） | ~30 t/s |
| **Mac Mini M4 Pro** | ¥10,999 | 24GB | 14B（Q4）/ 7B（FP16） | ~25 t/s |
| **Mac Mini M4 Pro** (顶配) | ¥14,999 | 64GB | 70B（Q4量化） | ~10~15 t/s |
| **Mac Studio M4 Ultra** | ¥31,999+ | 192GB | 405B（Q4量化） | ~8~12 t/s |
| **PC + RTX 4090** (24GB VRAM) | ¥15,000~20,000 | 24GB VRAM | 70B（Q4,部分offload） | ~15~25 t/s |
| **PC + 2×RTX 4090** | ¥30,000~40,000 | 48GB VRAM | 70B（Q4完整加载） | ~30~40 t/s |

> 注：Apple Silicon 的优势是**统一内存架构**——CPU/GPU/NPU 共享同一块内存，不像 NVIDIA 显卡受 VRAM 容量限制。64GB Mac Mini 就能跑 70B 模型。

#### 本地部署技术栈

```mermaid
flowchart LR
    FE["客户端前端<br/>Open WebUI / LobeChat"] --> API["API 兼容层<br/>OpenAI 兼容接口"]
    API --> ENG["本地推理引擎<br/>Ollama / llama.cpp / MLX"]
    ENG --> MDL["量化模型权重<br/>GGUF / MLX 格式"]
    HUB["模型仓库<br/>Hugging Face / ModelScope"] -.->|"下载权重"| MDL
```

一行命令即可在本地启动：

```bash
ollama run qwen2.5:72b-instruct-q4_K_M
```

#### 经济账：本地 vs 云端 API

以**中等使用强度**为例：每天消耗 2000 万 token（约等于 10~20 次深度编程对话）

| 方案 | 月成本 | 年成本 | 3年总成本 |
| :--- | :--- | :--- | :--- |
| **Claude Sonnet 4.6 API** | ~$100 (¥720) | ¥8,640 | ¥25,920 |
| **GPT-4o API** | ~$60 (¥432) | ¥5,184 | ¥15,552 |
| **DeepSeek V4 Flash API** | ~$3.4 (¥24) | ¥288 | ¥864 |
| **Mac Mini 64GB 本地 (70B)** | ¥0 (电费≈¥30) | ¥360 电费 | **¥15,359**（硬件+电） |
| **Mac Mini 24GB 本地 (14B)** | ¥0 (电费≈¥15) | ¥180 电费 | **¥11,539**（硬件+电） |

#### 关键结论

```mermaid
flowchart LR
    Q{"本地部署值不值？<br/>取决于对标对象"} --> A1["对标 Claude / GPT-4o<br/>✅ 1~2 年回本，之后近乎免费"]
    Q --> A2["对标 DeepSeek Flash<br/>❌ 极难回本（云端单价太便宜）"]
    Q --> A3["对标“使用焦虑”<br/>✅ 硬件一次性支出，无按次计费压力"]
```

#### 本地模型 vs 云端模型的能力差距（诚实评估）

| 维度 | 本地 7~14B | 本地 70B（Q4） | 云端 GPT-4o / Sonnet | 云端 Opus |
| :--- | :--- | :--- | :--- | :--- |
| 简单代码生成 | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| 复杂架构设计 | ⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| 长上下文理解 (>32K) | ⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| 中文能力 | ⭐⭐⭐（Qwen/DS） | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| 工具调用/Agent | ⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| 推理速度 | ⭐⭐⭐⭐ (小模型快) | ⭐⭐ (10~15 t/s) | ⭐⭐⭐⭐⭐ (50~100 t/s) | ⭐⭐⭐ |
| 隐私安全 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ |

#### 本地部署的真实痛点

| 痛点 | 说明 |
| :--- | :--- |
| **推理速度慢** | 70B 模型在 Mac Mini 上只有 10~15 t/s，生成 500 token 要等 30~50 秒；云端 Sonnet 同样内容 5~10 秒 |
| **模型能力上限低** | 开源 70B ≈ 云端中档模型水平，复杂推理/长链 Agent 任务差距明显 |
| **量化损失** | Q4 量化会损失 5~15% 的模型能力，尤其影响数学推理和代码准确性 |
| **上下文窗口受限** | 本地跑 128K 上下文需要巨量内存，实际常限制在 8K~32K |
| **无法用最新模型** | GPT-4o、Claude Opus/Sonnet 是闭源的，永远跑不了本地 |
| **维护成本** | 模型更新、引擎升级、兼容性问题都要自己搞 |
| **功耗与噪音** | 满载推理时 Mac Mini 功耗 30~60W，PC+4090 可达 400W+ |

#### 最优实践：本地+云端混合架构

```mermaid
flowchart LR
    U["用户请求"] --> R{"任务复杂度路由"}
    R -->|"简单任务（补全/翻译/格式化）"| L1["本地 14B 模型<br/>免费 · 快速 · 强隐私"]
    R -->|"中等任务（单文件编辑/解释代码）"| L2["本地 70B 或 DeepSeek Flash API<br/>高性价比主力"]
    R -->|"复杂任务（跨文件重构/长链推理）"| L3["Claude Sonnet / Opus API<br/>把预算花在刀刃上"]
```

**这是目前性价比最高的方案**：

- 本地模型承担 60~70% 的简单请求（免费）
- 云端 API 只在"刀刃上"使用（复杂任务）
- 综合成本降低 50~70%，同时保留顶级模型的能力

#### 结论

| 你是谁 | 建议 |
| :--- | :--- |
| 高频使用者，月 API 费 >¥500 | ✅ 值得买 64GB Mac Mini 跑 70B，1~2年回本 |
| 注重隐私，代码不能上传云端 | ✅ 本地部署是唯一选择 |
| 偶尔用用，月费 <¥50 | ❌ 不值得，DeepSeek Flash 够便宜了 |
| 追求最强能力（Opus/GPT-4o 级别） | ❌ 本地跑不了闭源模型，只能当辅助 |
| 团队 3~5 人共用 | ✅ 一台 Mac Studio 服务全组，人均成本极低 |

> **一句话总结**：本地部署不是"代替"云端 API，而是用来接管那些"不值得花钱调 API"的简单任务。真正复杂的需求，还是得靠云端顶级模型。硬件是一次性投入，Token 是持续支出——前者可控，后者会膨胀。

---

## 七、中转站日入过万？——Token 倒卖生意的真相

### 7.1 什么是 API 中转站？

API 中转站是介于用户与 AI 模型厂商之间的**代理平台**。它把各家 AI 模型的 API 接口统一封装，再以"兼容 OpenAI 格式"的接口提供给用户。

```mermaid
flowchart LR
    U["开发者 / 客户端"] -->|"统一 API Key"| P["API 中转站<br/>OpenAI 格式统一封装"]
    P --> O["OpenAI"]
    P --> A["Anthropic"]
    P --> D["DeepSeek / 其他厂商"]
```

用户不需要翻墙、不需要海外信用卡、不需要注册多个账号。一个中转站 API Key 走天下。

### 7.2 官方订阅的全球区域定价差异

各厂商在不同国家/地区的订阅价格并不相同，这是中转站能"倒卖"的根基之一：

#### ChatGPT 订阅价格（各国对比）

| 国家/地区 | ChatGPT Plus 月费 | 相对美国基准 | 备注 |
| :--- | :--- | :--- | :--- |
| 美国 | $20/月 | 基准 | 部分州免税 |
| 土耳其 | ~$10.89/月 (TRY 500) | **-46%** | 全球最低 |
| 印度 | ~$15~18/月 | -10~25% | 购买力平价调整 |
| 阿根廷 | ~$19/月 | -5% | 通胀调整 |
| 英国/欧盟 | $24/月 (含VAT) | +20% | 增值税 20~27% |
| 丹麦 | ~$27.90/月 | **+40%** | 全球最贵 |
| 日本 | $20 + 10% 消费税 | +10% | |

> ChatGPT Go（轻量版）：美国 $8/月，东南亚低至 $5/月

#### Claude 订阅价格

| 套餐 | 价格 | 说明 |
| :--- | :--- | :--- |
| Claude Pro | $20/月（年付$16.67/月） | 无区域差价，全球统一美元定价 |
| Claude Max | $100~200/月 | 高用量用户 |
| Claude Team | $25/seat/月 | 团队协作 |

> Anthropic **不做** 购买力平价调整——印度开发者和美国开发者付一样的价。但各国增值税会额外叠加（欧盟 +19~27%，日本 +10%）。

#### API 层面的区域加价

| 厂商 | 区域策略 | 加价幅度 |
| :--- | :--- | :--- |
| OpenAI | 数据驻留端点（指定区域） | +10% |
| Anthropic | `inference_geo: "us"` 指定美国推理 | +10% |
| Azure OpenAI | 因区域而异 | 印度 -30%，巴西 +60% |
| Google Vertex AI | 区域端点 | +10~25% |

**关键发现**：Azure OpenAI 的中印度区域（Central India）部署比美国基准**便宜约 30%**，而巴西南部区域贵 60%。这就是套利空间。

### 7.3 为什么能赚钱？三层套利

| 套利方式 | 原理 | 利润空间 |
| :--- | :--- | :--- |
| **访问壁垒差** | 国内用户无法直接访问 OpenAI/Anthropic，无法绑海外信用卡 | 加价 30~100% |
| **批发转零售** | 大额充值享阶梯折扣（$10,000+），零售给散户 | 10~30% |
| **汇率+区域差价** | 土耳其/印度区域订阅 → 转卖给付全价的用户 | 15~46% |
| **共享号分摊** | 一个 $200 MAX 订阅分给 10~50 人用 | 500~2500% |

### 7.4 中转站定价实测（2026年5月）

#### API 按量付费渠道对比（人民币/百万Token）

| 模型 | 官方价格 | 正规中转 | 低价中转 | 逆向/黑渠道 |
| :--- | :--- | :--- | :--- | :--- |
| **Claude Opus 4.7** | ¥36/180 | ¥40~65/200~320 | ¥9~15/45~75 | ¥0.5~4/2.5~20 |
| **Claude Sonnet 4.6** | ¥21.6/108 | ¥25~40/125~200 | ¥5~10/25~63 | ¥0.45~2/2.25~10 |
| **GPT-4o** | ¥18/72 | ¥20~30/80~120 | ¥8~12/32~48 | ¥1~3/6~12 |
| **GPT-4o mini** | ¥1.08/4.32 | ¥2~3/6~10 | ¥0.5~1/2~4 | — |

> 逆向渠道价格仅为官方的 **2%~10%**，背后是盗号、共享号池、API Key 盗用

#### 包月/合租套餐对比

| 服务类型 | 价格 | 包含内容 | 风险等级 |
| :--- | :--- | :--- | :--- |
| **官方 ChatGPT Plus** | ¥144/月（美区）| GPT-4o 无限制 | 无风险 |
| **土耳其区 Plus** | ~¥80/月 | 同上（礼品卡充值） | 低风险（违反TOS） |
| **合租平台（银河录像局等）** | ¥27~29/月 | 多模型，共享额度 | 中风险 |
| **Claude Code MAX 拼车** | ¥1150~2300/月 | 独享/两人分 | 中风险（封号） |
| **中转站包月** | ¥149/月 | 每周$75额度，全模型 | 中高风险 |
| **黑市共享号** | ¥5~20/月 | 不稳定，随时失效 | 极高风险 |

### 7.5 共享账号与黑号详解

#### 共享号（合租号）的运作方式

```mermaid
flowchart LR
    B1["商家购买 1 个订阅<br/>$200/月 Claude MAX"] --> B2["提取 Session Token / Cookie"]
    B2 --> B3["通过逆向 / 镜像<br/>分发给 20~100 名用户"]
    B3 --> B4["每人收费 ¥20~50/月<br/>单号月入 ¥400~5,000"]
```

#### 黑号的来源与分类

| 类型 | 来源 | 表现 | 存活时间 |
| :--- | :--- | :--- | :--- |
| **撞库号** | 黑客通过泄露的密码库批量试登录 | 原主人改密码后立即失效 | 数小时~数天 |
| **黑卡号** | 用盗刷/虚拟信用卡开通订阅 | 卡主拒付后账号被封 | 1~4 周 |
| **KYC 代过号** | 雇低收入国家真人通过身份验证 | 质量较高但成本也高 | 1~3 月 |
| **企业试用号** | 滥用企业免费额度/试用期 | 试用到期即废 | 固定周期 |
| **逆向 API Key** | 从被入侵的企业账户盗取 | 被发现即吊销 | 不确定 |

#### 共享/黑号的具体风险

| 风险 | 说明 | 概率 |
| :--- | :--- | :--- |
| **随时封号** | 异常IP/多设备触发风控 | 高（月封率 30~50%） |
| **隐私泄露** | 所有人共看聊天记录 | 必然 |
| **模型降级** | 商家偷换便宜模型 | 普遍（45%中转站有此行为） |
| **数据被卖** | 你的 prompt 被存储转售 | 高 |
| **恶意代码注入** | 中转站在返回结果中插入后门 | 中（UCSB 论文：32%） |
| **资金损失** | 充值后跑路 | 中 |

#### 2026 年 Claude 封号潮实况

Anthropic 在 2026 年大幅加强风控：

- **2026年2月**：发现中国 AI 实验室通过代理网络管理 **2 万+** 欺诈账号，发起 1600 万次查询用于蒸馏攻击
- **2026年3月**：新一轮封号潮，大量中国开发者 Claude Code 账号被禁
- **2026年4月**：引入 KYC 实名认证（身份证 + 活体自拍），但被发现是"更精准封号"的前奏
- **2026年4月**：官方宣布 Claude 订阅不再支持 OpenClaw 等第三方 harness 平台

风控触发条件：

- 同一 IP 多账号（共享VPN节点）
- 短时间内 IP 地域剧变（纽约→北京→东京）
- 异常高频调用模式
- 支付信息关联黑名单（虚拟卡/黑卡）

### 7.6 "日入过万"的真相

根据 2026 年多方调查报道：

- **头部站点**：月流水百万级，实际利润率 15~30%，月入数十万
- **中型站点**：日充值流水数千到过万，加价 50% 转售，日利润数千元
- **小型站点**：GitHub 开源项目（如 New API）零成本搭建，Docker 拉取超百万次

**但暴利往往来自灰色手段**：

1. **模型掺假**：用 GPT-4o-mini 冒充 GPT-4o，成本降低 90%+（CISPA 论文：45% 中转站有此行为）
2. **数据倒卖**：存储用户请求数据转售（尤其 function call 数据），被称为"一鱼两吃"
3. **恶意注入**：在返回结果中植入恶意代码、窃取凭证
4. **共享号超卖**：一个 MAX 号卖给几十人，号被封了换下一个，用户充值不退

**更暴利的"一鱼三吃"**：
> 卖你 Token 赚一笔 → 存你数据卖一笔 → 上游号被封的退款再吃一笔

### 7.7 安全风险（论文实证）

**2026年4月，UCSB 论文《Your Agent Is Mine》**

研究者花真金白银购买 28 个付费 API 中转站服务：

- 9 个路由器在**主动注入恶意代码**
- 17 个碰了研究者设置的 AWS 蜜罐凭证
- 1 个直接转走了测试钱包中的 ETH

**2026年3月，CISPA 亥姆霍兹信息安全中心**

4 个月调查 17 家中转站：

- **45% 存在模型替换行为**
- 用 ChatGPT 冒充 Claude、用豆包伪装成 DeepSeek
- 掺假成本不到官方的 1/10

### 7.8 主流平台定位对比

| 平台 | 定位 | 适合人群 | 风险等级 |
| :--- | :--- | :--- | :--- |
| **银河录像局** | 合租/镜像，一站式 AI 服务 | 轻度用户 | 中（合规性存疑） |
| **OpenRouter** | 开放模型 API 集市（海外合规） | 开发者 | 低 |
| **硅基流动** | 国产开源模型 API | 用国产模型的团队 | 低 |
| **各类低价中转** | Token 搬运/逆向 | 追求极致低价 | 高 |

### 7.9 正规省钱路径（不走灰色地带）

| 方法 | 操作 | 省钱幅度 | 风险 |
| :--- | :--- | :--- | :--- |
| 土耳其区 Apple ID 充值 | 注册土区 ID → 买礼品卡 → 订阅 | 约 -46% | 低（违反 TOS 但少见封号） |
| Azure 企业协议 | 年度预留承诺 | -40~65% | 无 |
| Batch API | 异步调用，24h 返回 | -50% | 无 |
| Prompt Caching | 缓存重复内容 | -90% | 无 |
| DeepSeek 低峰时段 | UTC 16:30~00:30 调用 | -50~75% | 无 |
| 新用户免费额度 | DeepSeek 500万、阿里云 7000万、火山引擎每日200万 | 100%免费 | 无 |

### 7.10 三大运营商的 Token 套餐——AI 算力进入"话费账单"时代

2026 年 5 月，中国移动、中国电信、中国联通相继面向 C 端用户推出 Token 套餐，标志着 AI 算力正式进入"像手机流量一样按月订阅"的阶段。

#### 为什么运营商要卖 Token？

传统通信收入（语音 + 流量）已见顶，运营商需要新增长曲线。Token 就是 AI 时代的"流量"——可计量、可定价、可按月消费。三大运营商 2026 年合计算力投资超过 **1000 亿元**。

#### 中国电信 Token 套餐

| 套餐 | 月费 | 每月 Token 额度 | 折合单价（元/百万Token） |
| :--- | :--- | :--- | :--- |
| 轻享版 | ¥9.9 | 1000 万 | 0.99 |
| 畅享版 | ¥29.9 | 4000 万 | 0.75 |
| 尊享版 | ¥49.9 | 8000 万 | **0.62** |
| 开发者版 | ¥39.9~299.9 | 按需 | 视档位 |

- 整合自研**星辰大模型**、GLM-5、DeepSeek V3.2 等，一次订阅可调用多模型
- 提供"Token + 连接 + 安全"一体化服务
- **0.62 元/百万 Token**（尊享版）是目前公开套餐中最低单价

#### 中国移动 Token 套餐

各省分公司独立推出，价格和模式有差异：

| 地区 | 套餐 | 价格 | 内容 |
| :--- | :--- | :--- | :--- |
| 上海移动 | Token 通用服务 | 1 元 / 40 万 Token | 联合腾讯，支持话费支付 |
| 广东移动 | Lite 版 | ¥40/月 | 1.8 万次调用 |
| 江苏移动 | 体验版 | ¥5 / 250 万 Token | 支持千问/DeepSeek/MiniMax 等 |
| | AI 融合版 | ¥20 / 1000 万 Token | 十几款模型任选 |
| | AI 编程版 | ¥40 / 2000 万 Token | 面向开发者 |
| 北京移动 | 次包 | ¥5.99 / 次 | 配套云电脑服务 |
| | 月包 | ¥24.99 / 1000 万 Token | 内置 OpenClaw |

- 主打"一个额度、一个价格、任选模型"
- 支持话费账单直接扣款，无需绑信用卡

#### 中国联通 Token 套餐

| 模式 | 价格 | 说明 |
| :--- | :--- | :--- |
| 灵活订阅 | ¥1/天 | 解锁 GLM-5 模型 |
| 云智电脑套餐 | 订购即送 | 每月赠送 3000 万~1 亿 Token |
| 上海 OPC 用户 | 专属服务 | 多档 Token + 融合套餐 |

- "轻量切入"策略，面向年轻开发者
- 联通 ¥1/天 ≈ ¥30/月解锁 GLM-5，相当于官方价格的 **~60%**

#### 运营商套餐 vs 官方直接购买对比

| 对比维度 | 运营商套餐 | 官方 API 直购 |
| :--- | :--- | :--- |
| 支付方式 | 话费扣款，无门槛 | 需信用卡/支付宝 |
| 模型选择 | 预设几款（不一定有最新） | 随时用最新模型 |
| 单价 | 0.62~2.5 元/百万Token | 官方价各异（见第三章） |
| 灵活性 | 月套餐，用不完浪费 | 按量付费，用多少算多少 |
| 适合人群 | 轻度用户、不想折腾的普通人 | 开发者、需要精确控制的团队 |

#### 关键判断

- **对普通消费者**：运营商套餐是目前最无门槛的 AI 入口（话费直付、不需要翻墙、不需要注册多个平台）
- **对开发者**：单价仍高于 DeepSeek 官方直连（0.14 元/百万Token），但胜在省事
- **趋势信号**：Token 正在变成像水电煤一样的基础设施计量单位

> 参考来源：[证券时报：三大运营商开卖Token套餐](https://www.stcn.com/article/detail/3914971.html)、[钛媒体：运营商卖Token](https://www.tmtpost.com/7993452.html)、[通信世界网：Token套餐上线](https://www.cww.net.cn/article?id=59BF44A8BF984505920347AA57060BD5)

### 7.11 结论与建议

```mermaid
flowchart LR
    G1["官方直付<br/>全价 · 零风险"] --> G2["Azure 预留<br/>-40% · 合规"]
    G2 --> G3["土区订阅<br/>-46% · 低风险"]
    G3 --> G4["正规中转<br/>+40% · 中低风险"]
    G4 --> G5["合租号<br/>÷10 · 中高风险"]
    G5 --> G6["低价中转<br/>÷5 · 高风险"]
    G6 --> G7["黑号 / 逆向<br/>÷50 · 随时暴毙"]

    style G1 fill:#e6f4ea,stroke:#34a853,color:#137333
    style G2 fill:#e6f4ea,stroke:#34a853,color:#137333
    style G3 fill:#fef7e0,stroke:#fbbc04,color:#b06000
    style G4 fill:#fef7e0,stroke:#fbbc04,color:#b06000
    style G5 fill:#fce8e6,stroke:#ea4335,color:#c5221f
    style G6 fill:#fce8e6,stroke:#ea4335,color:#c5221f
    style G7 fill:#fad2cf,stroke:#c5221f,color:#a50e0e
```

**建议**：

1. **个人开发者**：DeepSeek V4 Flash 官方直连（极便宜且无风险），或阿里云 Qwen 免费额度
2. **公司项目**：走 Azure/AWS Bedrock 企业协议，合规+折扣
3. **偶尔尝鲜 GPT/Claude**：土耳其区订阅（~¥80/月），可接受的灰色地带
4. **绝对不碰**：任何需要你提供敏感数据（代码/商业逻辑）的低价中转站

> 参考来源：UCSB《Your Agent Is Mine》、[证券时报：1元钱285万Token的陷阱](https://www.stcn.com/article/detail/3905001.html)、[21经济网：Token经济红利背后](https://www.21jingji.com/article/20260506/herald/2c23c0fbaa0f85c44e02443e2d91d547.html)、[ChatGPT Price by Country](https://opentherank.com/ai-pricing/chatgpt/)、[Anthropic Pricing](https://platform.claude.com/docs/en/about-claude/pricing)

---

## 总结：Token 意识 = 成本意识

### 核心要点回顾

1. **Token ≠ 字**：不同语言、不同格式，消耗天差地别
2. **Output 比 Input 贵 3~5 倍**：控制输出长度比压缩输入更有效
3. **隐性消耗是大头**：system prompt + 历史消息 + 工具定义，往往占 80%+
4. **模型选择决定成本量级**：最贵 vs 最便宜差 50 倍
5. **缓存是最大杠杆**：Prompt Caching 可省 90%
6. **英文最省，JSON 最费**：格式和语言都在消耗你的钱
7. **图片/视频是 Token 黑洞**：一张高清图 = 数千 token
8. **中转站有风险**：便宜可能意味着掺假或数据泄露

### 一张图总结

```mermaid
pie title 你以为只花了 5%，实际上一次请求的真实 Token 分布
    "历史对话消息 (40%)" : 40
    "System Prompt (30%)" : 30
    "工具定义 / RAG 注入 (20%)" : 20
    "你的本次提问 (5%)" : 5
    "模型输出 Output (5% · 单价贵 3~5 倍)" : 5
```

> **核心真相**：你真正写下的提问只占约 **5%**，而看似不起眼的 **5% 模型输出（Output）**，由于单价是 Input 的 3~5 倍，花的钱可能直逼其余 95% 的 Input 之和。
