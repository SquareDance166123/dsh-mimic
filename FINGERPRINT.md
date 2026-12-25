# FINGERPRINT.md — 版本对齐与常量清单

本文件记录当前实现**对齐到哪个客户端版本**、每个版本相关常量**在哪个文件哪一行**、以及哪些常量**必须成组一起修改**。

> 纪律：任何一处版本漂移都会直接暴露伪装。升级目标客户端版本时，按本文件"升级流程"逐条改完，再跑 `pnpm test`。
> 自动化守卫见 `test/core.test.ts:34`（`resolved overrides keep UA and billing versions coherent`）与 `test/core.test.ts:182`（`UA SDK runtime beta API session and entrypoint header drift fails atomically`）。

---

## 0.178.0 TUI 增量对照（2026-12-17）

- 新增显式选择的 `codex-tui/0.178.0`，保留原四档案顺序和 Codex 默认 `codex-cli/0.107.0`；不批量改现有供应商。
- 应用层对齐本机官方 TUI 的 `codex-tui` UA/originator、SSE、exclude/lite/beta 控制头；header/body 的 session、thread、turn、window、installation 与 turn-metadata 使用同一组关联值。
- 新档案把源指令保留为 developer 消息，不再注入旧 GPT-5.2 提示词；工具合同、业务 metadata 和显式预算保持原语义；原生 Responses 显式 effort 不改，跨协议输入仍遵循既有适配器（Anthropic max 目前会映射为 high），本轮不顺带改动该策略。不会伪造官方工具命名空间或沙箱/安全审核状态。
- 新档案在传输层选择 Windows 原生发送器（PowerShell 7 / .NET HttpClient、TLS 1.2、HTTP/1.1 exact）。本机回环观测的 ClientHello 密码套件/扩展顺序/签名算法/分组与官方 Rust 客户端相同，JA3 `6a5d235ee78c6aede6a61448b4e9ff1e`；Node 发送器不同。
- **证据边界**：这不是完整 native fingerprint 等价声明。HTTP/1 回环已观测到 .NET 把 Host 放在首项、内容头另行序列化，与官方保存的解析头顺序不同（未保存官方 raw casing）；连接池/会话恢复、代理路径、UUIDv7 时钟及自动标题/resume/subagent 生命周期也未证明等同；档案仍 `captureVerified:false`。原生发送失败不得悄悄回退 Node。
- 网关侧受控对照显示，校验客户端版本/标识的网关会拒绝旧版 `0.107.0` 与非交互式 `codex_exec` 前缀，并接受 `codex-tui/0.178.0`；但具体网关的校验规则可能随时间变化，离线测试与单次实测不构成长期准入保证。
- **0.8.2 代理路径（2026-12-23）**：原生发送器按「显式 `proxy` 选项 > `DSH_NATIVE_PROXY` 环境变量 > 系统代理」解析代理地址；回环/内网目标直连，`HTTP(S)_PROXY` 不读取。代理地址只经 stdin 传给子进程，不进 argv、不进子进程环境；TLS 1.2 / HTTP/1.1 exact 行为不变。实测同一 .NET 代码经系统代理请求要求新版客户端的网关仍返回 200，回环 JA3 `6a5d235ee78c6aede6a61448b4e9ff1e` 不变；但**经代理时的 TLS 指纹是否与官方客户端经代理时一致未做对照**，代理路径仍未证明等同官方。
## 1. 当前对齐目标

| 客户端 | profile id | 版本 | 分支 | 目标协议 | 证据级别 | captureVerified |
| --- | --- | --- | --- | --- | --- | --- |
| Claude Code | `claude-code/2.1.63-source` | 2.1.63 | 交互式 CLI / 一方 API-key / agentic | `anthropic-messages` | public-source | false |
| Claude Code | `claude-code/2.1.63` | 2.1.63 | 兼容规格（UUID + system 1h） | `anthropic-messages` | reference-specification | false |
| Codex CLI | `codex-cli/0.107.0` | 0.107.0 | 历史公开 GPT-5.2 Codex 模板；部分 0.169 对照不等于完整同版本抓包 | `openai-responses` | public-source + partial comparison | false |
| Codex TUI | `codex-tui/0.178.0` | 0.178.0 | 本机交互式 TUI 应用层回环观测；保留宿主工具语义 | `openai-responses` | observed-application-layer | false |
| Antigravity CLI | `antigravity/cli/1.5.17` | 1.5.17 | Gemini generateContent（agy，v1internal streamGenerateContent） | `gemini-generate-content` | reference-specification | false |

**唯一运行时版本源**：`src/core/profiles.ts:49-141`（`PROFILES` 常量表）。`profiles/*.json` 是证据记录，不是第二配置源。

---

## 2. Claude Code 2.1.63

### 2.1 单一版本字符串

`src/core/profiles.ts:51` — `version: '2.1.63'`

这一个字符串同时驱动三处对外可见的输出，改动即三处同步：

| 输出去向 | 生成位置 |
| --- | --- |
| `User-Agent: claude-cli/2.1.63 (external, cli)` | `src/core/transform.ts:75` |
| `x-anthropic-billing-header: cc_version=2.1.63.<3hex>` | `src/core/billing.ts`（`constructClaudeBillingHeader`） |
| 监听面板展示 | `src/host/listener.ts` |

### 2.2 必须同版本修改的常量清单

| # | 常量 | 位置 | 作用 | 漂移后果 |
| --- | --- | --- | --- | --- |
| 1 | `version: '2.1.63'` | `src/core/profiles.ts:59` | UA + 计费块版本 | UA 与体不一致，立即被识破 |
| 2 | `sdkVersion: '0.74.0'` | `src/core/profiles.ts:61` | `x-stainless-package-version`（`transform.ts:88`） | 头内 SDK 与 UA 版本不匹配 |
| 3 | `runtimeVersion` | `src/core/profiles.ts:61` | `x-stainless-runtime-version`（`transform.ts:90`） | 运行时版本与 UA runtime 声明冲突 |
| 4 | `beta: [...]` | `src/core/profiles.ts:62` | `anthropic-beta` 头 | beta 列表过期 → 降级/拒绝 |
| 5 | `betaMarkers` | `src/core/profiles.ts:63` | 按模型分支选择 beta | 模型标记与实际 beta 不一致 |
| 6 | `identity` | `src/core/profiles.ts:64` | `system[1]` 身份语 | 身份文本与目标版本不符 |
| 7 | `entrypoint: 'cli'` | `src/core/profiles.ts:67` | UA 的 `(external, cli)` 段 | 写成 `sdk-cli` 即暴露 |
| 8 | `billing{salt,sampleIndices,suffixLength,initialCch}` | `src/core/profiles.ts:68` | 计费块 `cc_version` 后缀与 `cch` | 后缀算法与版本不符 |
| 9 | `cache{type,maxBreakpoints,placement}` | `src/core/profiles.ts:69` | `cache_control` 断点 | 断点数量/位置与真实请求不同 |
| 10 | `headers{app,sessionRequestIds,acceptJson,dangerouslyAllowBrowser}` | `src/core/profiles.ts:70` | `x-app` / session 头 / Accept / browser-access | 头集合形态偏离 |
| 11 | 日期载体正则 `CARRIER` | `src/core/dates.ts` | system 日期归一化（擦除隐写信标） | 日期隐写残留 → 被识别为代理 |

### 2.3 头层生成规则（`src/core/transform.ts:75-91`）

- `:76` `user-agent`：`claude-cli/<version> (external, <entrypoint>)`
- `:73` 先删除 `anthropic-dangerous-direct-browser-access`，`:86` 再按 profile 重设 → 保证不会残留多余值。
- `:86` `anthropic-dangerous-direct-browser-access: true`（当 `headers.dangerouslyAllowBrowser`）
- `:87` `x-stainless-timeout`（仅当 `headers.timeoutSeconds` 有值；source 分支不设）
- `:88` `x-stainless-lang: js` + `x-stainless-package-version: <sdkVersion>`
- `:89` `x-stainless-os` / `x-stainless-arch`
- `:90` `x-stainless-runtime: node` / `x-stainless-runtime-version: <runtimeVersion>`
- `:91` `x-stainless-retry-count: 0`
- `X-Stainless-Helper-Method` 不发送（真实客户端不发送）。

### 2.4 体层结构（`claudeBody()`）

1. `system[0]` — 计费归因块：`x-anthropic-billing-header: cc_version=<version>.<suffix>; cc_entrypoint=<entrypoint>; cch=00000;`
   - suffix = `sha256(salt + 首条 user 首个 text block 的 UTF-16 code unit [4,7,20] + version).slice(0,3)`，缺失字符以 `'0'` 代替（`src/core/billing.ts`）
2. `system[1]` — 身份语：`You are Claude Code, Anthropic's official CLI for Claude.`
3. `cache_control` — source 分支 `{type:'ephemeral'}` 无显式 ttl，最多 2 个断点，billing 块不参与；兼容分支 `{type:'ephemeral',ttl:'1h'}` 最多 4 个断点。
4. `metadata.user_id` — `user_DEVICE_account_ACCOUNT_session_SESSION`，account 段不得缺失。

### 2.5 兼容 profile 的独立常量（`src/core/profiles.ts:88-107`）

| 常量 | 值 | 位置 |
| --- | --- | --- |
| `runtimeVersion` | `v22.16.0` | `:83` |
| `os` / `arch` | `Windows` / `x64` | `:83` |
| `maxTokens` | `4096` | `:83` |
| `beta`（fixed） | `claude-code-20250219`, `context-management-2025-06-27`, `prompt-caching-scope-2026-01-05` | `:84` |
| `accountPolicy` | `context-uuid` | `:85` |
| `cache` | `{type:'ephemeral',ttl:'1h',maxBreakpoints:4,placement:'compatibility-system'}` | `:86` |
| `sessionRequestIds` | `true` | `:87` |

两个 Claude profile **共享**同一 `version / sdkVersion / identity / billing / entrypoint`，因此升级 2.1.63 → 新版本时两者一起改。

---

## 3. Antigravity CLI 1.5.17（Gemini generateContent）

### 3.1 单一版本字符串

`src/core/profiles.ts:125` — `version: '1.5.17'`，`cl: '982146307'`（同上 `:127`）

这一个 `version` 字符串同时驱动 UA 与监听面板展示，改动即两处同步：

| 输出去向 | 生成位置 |
| --- | --- |
| `User-Agent: antigravity/cli/1.5.17 (aidev_client; os_type=<os>; arch=<arch>; cl=982146307; auth_method=consumer)` | `src/core/transform.ts:108` |
| `x-goog-api-client`（profile `xClient`，默认空则不设）；`client-metadata`（profile `aim`，默认空则不设） | `src/core/transform.ts:109-110` |
| 监听面板展示 | `src/host/listener.ts` |

### 3.2 必须同版本修改的常量清单

| # | 常量 | 位置 | 作用 | 漂移后果 |
| --- | --- | --- | --- | --- |
| 1 | `version: '1.5.17'` | `src/core/profiles.ts:125` | UA 版本段 + 面板展示 | UA 与目标版本不符，被网关识别 |
| 2 | `cl: '982146307'` + `os`/`arch` | `src/core/profiles.ts:127` | UA 的 `cl=` 段与 `os_type`/`arch` | 与真实 CLI 安装环境不匹配 |
| 3 | `authMethod: 'consumer'` | `src/core/profiles.ts:127` | UA `auth_method=consumer` | 认证方式与目标客户端不符 |
| 4 | `endpoint` + `path` | `src/core/profiles.ts:128-130` | URL `{origin}{path}`（`transform.ts:223-226`），可被 overrides `path`/`format` 覆盖 | 端点/路径与真实客户端不同 → 路由失败（中转站无 `/v1internal` 面时 404，见 3.5） |
| 5 | `thinking` | `src/core/profiles.ts:130` | 模型路由档位（`gemini.ts:9`）与 `thinkingConfig`（`gemini.ts:36`） | 思考预算/模型档位偏离 |
| 6 | `projectId`/`xClient`/`aim`（默认空串） | `src/core/profiles.ts:130` | `project` 字段与 `x-goog-api-client`/`client-metadata` 头 | 填入非空值即暴露自定义痕迹 |
| 7 | 路由表 `requestModelId` / `maxOutputTokensFor` / `thinkingConfigFor` | `src/core/gemini.ts:9-51` | 运行模型别名与 token/思考预算 | 模型名与真实 agy 路由不一致 |
| 8 | 请求外壳字段 `requestType/userAgent/requestId` | `src/core/gemini.ts:282-284` | `gemini.ts:250` `toGemini()` 构造的外壳 | 非 `agent`/`antigravity` 即暴露 |

### 3.3 头层生成规则（`src/core/transform.ts:104-111`）

- `:107` 先删除 `anthropic-version`，`:108-110` 再按 profile 重设 → 伪装 Gemini 时不残留 Anthropic 头。
- `:108` `user-agent`：`antigravity/cli/<version> (aidev_client; os_type=<os>; arch=<arch>; cl=<cl>; auth_method=<authMethod>)`
- `:109` `x-goog-api-client`（仅当 profile `xClient` 非空）
- `:110` `client-metadata`（仅当 profile `aim` 非空）
- 自定义 `extraHeaders` 走 `:112-116` `applyExtraHeaders`：身份清单名断言规范值、其他非私有 HTTP 头透传为自定义线头、私有凭证头永不上线。

### 3.4 体层结构（`src/core/gemini.ts` `toGemini()`，`:250-287`）

1. 请求外壳：`{project, model, requestType:'agent', userAgent:'antigravity', requestId:'agent/<uuid>/<ts>/<session>/<step>', request:{contents,generationConfig,…}}`（`:279-286`）
2. `request.generationConfig`：`temperature`（透传）、`maxOutputTokens`（`profile.maxOutputTokens ?? body.max_*`，再用 `maxOutputTokensFor()` 钳制，`:23-34`）、`thinkingConfig`（`thinkingConfigFor`，`:36-51`）
3. `request.labels`：`{last_step_index, request_id, trajectory_id, used_claude, used_non_gemini_model}`（`:274`）
4. `systemInstruction` 仅在有 system 文本时设：`{role:'user', parts:[{text}]}`（`:276`）

### 3.5 接口形态：Cloud Code 与 Gemini 原生

Antigravity 原生只走 Cloud Code 的 `/v1internal:streamGenerateContent`，但第三方中转（new-api 系网关等）通常只提供 Gemini 原生 `/v1beta/models/{model}:streamGenerateContent`，请求 `/v1internal` 直接 404（`Invalid URL (POST /v1internal:streamGenerateContent)`）。因此把「端点形态」做成供应商级 overrides：

| overrides | 默认 | 作用 |
| --- | --- | --- |
| `format` | `cloudcode` | `cloudcode` 用 `ANTIGRAVITY_PATHS.cloudcode`（`/v1internal:streamGenerateContent?alt=sse`）+ Cloud Code 外壳；`gemini` 用 `/v1beta/models/{model}:streamGenerateContent?alt=sse` + 纯 Gemini 体 |
| `path` | 空 | 显式覆盖路径，支持 `{model}` 占位符（替换为 `requestModelId()` 的结果）与绝对 `http(s)://` URL（打非标准中转路径） |
| `maxOutputTokens` | 空（用模型家族上限） | 单次输出预算（1–262144）；写入 `generationConfig.maxOutputTokens`，并钳制到 `maxOutputTokensFor()` 的家族上限——DSH 供应商的 `maxTokens: 128000` 不会原样透传 |

- 路径拼装在 `src/core/transform.ts:223-226`：`profile.path.replace(/\{model\}/g, encodeURIComponent(wireModel))`，绝对 URL 直接用，否则 `srcUrl.origin + path`；`wireModel` 取源请求 `body.model`（缺省回落到 `identity.modelId`）再经 `requestModelId()` 路由。
- `format:'gemini'` 时 `toGemini()` 提前返回 `{contents, generationConfig, tools?, toolConfig?, systemInstruction?}`，不写 `project/model/requestType/userAgent/requestId/request/labels/sessionId`——Gemini 原生 API 会拒绝未知字段。
- 头层不变：UA 仍是 `antigravity/cli/1.5.17 (…; cl=982146307; auth_method=consumer)`，中转侧看到的客户端指纹依然是 Antigravity，只是端点面不同。
- 校验三处同步：`src/host/config.ts`（`INVALID_OVERRIDES`）、`src/core/overrides.ts`（`ANTI` 集合 + `format`/`path`/`maxOutputTokens` 逐键校验）、`src/client/model.ts`（`parseOverrides` 白名单 `path`/`format`/`maxOutputTokens`）。

---

## 4. Codex CLI 0.107.0

### 4.1 版本与身份常量

| # | 常量 | 位置 | 作用 |
| --- | --- | --- | --- |
| 1 | `version: '0.107.0'` | `src/core/profiles.ts:101` | UA 版本段 |
| 2 | `originator: 'codex_cli_rs'` | `src/core/profiles.ts:103` | `originator` 头 + UA 前缀 |
| 3 | `instructions: CODEX_UPSTREAM_INSTRUCTIONS` | `src/core/profiles.ts:103` | 请求体 `instructions` 全文模板 |
| 4 | `os / osVersion / arch / terminal` | `src/core/profiles.ts:104` | UA 的 `(OS osVersion; arch) terminal` 段 |
| 5 | `CODEX_PROMPT_SHA256` | `src/core/codex-prompt.ts` | 模板完整性校验（被 `core.test.ts:31` 断言） |
| 6 | 模板正文 | `src/core/codex-prompt.ts` / `profiles/codex-0.107.0.prompt.md` | 与 SHA 必须同时改 |
| 7 | `betaFeatures: 'remote_compaction_v2'` | `src/core/profiles.ts:104` | `x-codex-beta-features` 头值；relay 判定“官方 Codex”的关键头之一（见 3.4） |

**UA 形态**：`originator/<version> (OS osVersion; arch) terminal` — OS/arch/terminal 是 fixture 值（`Windows` / `10.0.26100` / `x86_64` / `unknown`），不是抓包观测值。

### 4.2 体层结构（`codexBody()`）

- `request.body.instructions` = 完整 20K 级公开模板，**每次请求**都发送（`sendEveryRequest: true`），不依赖会话缓存。
- 原始 `instructions` 与内部 `base_instructions` 降级为 developer input，`base_instructions` **永不**作为 Responses 不支持的字段发出。
- `request.body.input[]` 保留用户/开发者消息；`request.body.metadata` 保留原有键，仅在缺失时补 `session_id` / `source` / `cwd`。
- 现有 `metadata` 键全部保留。

### 4.3 证据锚点

- 版本 tag `rust-v0.107.0` → commit `19f8797c0f62abecb347e817aac36d18c5fc554e`
- 模板：`codex-rs/core/gpt-5.2-codex_prompt.md`，`1b3dd697043a7f613c691a3721a450251626685b3e97ac3ad3d35ea62758a31e`，7589 UTF-8 字节 / 7563 JS 字符
- 头格式来源：`codex-rs/core/src/default_client.rs`

### 4.4 真实 Codex 0.169 抓包与 relay 判别头（2026-11-26 实证）

用本机 `@openai/codex@0.169.0` 对本地抓包端点复现真实请求（body 71667 字节，`/responses`），再把真实头/体复放到某上游 relay 做头消融，结论：

- **relay 的 “Codex official client” 闸门 = 请求中存在任意 `x-codex-*` 头**。`x-codex-beta-features` / `x-codex-window-id` / `x-codex-turn-metadata` 任一即可返回 200；全缺失则 403 `This account only allows Codex official clients`。`x-openai-*` 头与 `originator` 取值都不是关键。
- 真实 0.169 头：`x-codex-beta-features: remote_compaction_v2`、`x-codex-window-id: <sid>:0`、`x-codex-turn-metadata`(JSON)、`x-openai-internal-codex-responses-lite: true`、`session-id`、`thread-id`、`originator: codex_exec`、UA `codex_exec/0.169.0 (Windows 10.0.28000; x86_64) unknown (codex_exec; 0.169.0)`、`accept: text/event-stream`。
- 真实 0.169 体顶层键：model/stream/input/tool_choice/parallel_tool_calls/reasoning/store/include/prompt_cache_key/text/client_metadata（**无顶层 instructions**，指令内嵌 input）；本插件体（含 7563 字符 instructions）本身即被接受，只缺 `x-codex-*` 头。
- 本插件据此在 `src/core/transform.ts` 的 codex 分支强制写入 `session-id`、`thread-id`、`x-client-request-id`、`x-codex-beta-features`、`x-codex-window-id`。
- 拦截必须 `child.on('llm/stream', handler, { global: true })`（`src/index.ts`）：LlmRuntime 位于 host context，context-local 监听不会触发。

---

## 5. 跨客户端共享契约（改一端需复检另一端）

| 契约 | 位置 |
| --- | --- |
| 端点协议探测（`/chat/completions`、`/responses`、`/messages`） | `src/host/transport.ts` |
| 身份头白名单 `IDENTITY_HEADER` | `src/core/overrides.ts:5`、`src/host/config.ts:16`、`src/client/model.ts:41`（三处必须一致） |
| 私有头拒绝 `PRIVATE_HEADER`（auth/token/cookie/account/device） | `src/core/overrides.ts` |
| 监听可见头白名单 `visibleHeaders` | `src/host/listener.ts:5` |
| `none` 短路（不读 getter、不改引用） | `src/core/transform.ts`、`src/index.ts` |
| 工具名 `proxy_` 前缀结构化剥离与反向映射 | `src/core/tools.ts` |

---

## 6. 升级流程（照做即可）

1. **取证据**：新版本 npm tarball / GitHub tag 的 `cli.js` 或 `default_client.rs`；记录 SHA256 与字节数。
2. **改档案**：只改 `src/core/profiles.ts` 对应 profile 的常量块；Codex 同时更新 `src/core/codex-prompt.ts` 与 `profiles/codex-*.prompt.md`。
3. **同步证据 JSON**：`profiles/claude-code-*.json` / `profiles/codex-cli-*.json` 中的 `evidence` 与 `reference` 字段。
4. **校准计费后缀**：若 salt / sampleIndices / suffixLength 变化，改 `profiles.ts:60` 并补 golden vector 到 `test/core.test.ts`。
5. **跑测试**：`pnpm run typecheck && pnpm test`；`core.test.ts:34` / `:213` 会拦住头体版本漂移（Antigravity 用例在 `:327` / `:337`）。
6. **抓包对比**：按 `VERIFICATION.md` 的手工流程，把插件输出与真实客户端输出 diff。
7. **更新本文件**：改第 1 节的版本表与对应常量行号。

---

## 7. 已知未验证（不得宣称）

- Claude 侧最终 `cch` 传输层重写/哈希引擎与种子（本实现只发构造期占位 `cch=00000`）
- 原生二进制 TLS/HTTP 指纹
- 官方运行时默认分支的实际观测（隔离启动在发出任何 `/v1/messages` 前 `spawn EPERM`，观测到 0 条消息）
- 上游公益站/网关是否接受
- Codex 完整客户端抓包，以及当前 model-router 是否选中这个 model-specific 模板
- 兼容 profile 的 runtime/beta/header/cache 组合在真实抓包中的一致性
- Antigravity 端点 / `v1internal:streamGenerateContent` 的完整真实抓包（`fixture` 端点 `daily-cloudcode-pa.googleapis.com`，UA 家族证据来自 `agy.exe` 字符串）

`captureVerified` 全为 `false`：这些目标按**公开源码**对齐，不是抓包验证过的完整客户端。

## 客户端半侧必须声明 cordis `inject = ["slots"]`（冷启动入口消失的真正原因）

浏览器的插件模块不是"普通 JS 模块"，而是由 cordis 装载的插件对象，装载器取 `entry.default || entry`，
只认它导出的 `{ name, inject, apply }`。**`apply` 里读 `ctx.slots` 时，`slots` 必须在 `inject` 里声明**，
否则 cordis 在属性代理上直接抛：

```
Error: cannot get property "slots" without inject
    at apply (client.js)
```

后果是插件 fiber 永远停在 `loading`，DSH 前端只打一条 warning：

```
web boot: warning: 1 entry did not activate
  dsh-provider-client-simulator: loading
```

—— 左栏没有任何入口，而且**不报红色崩溃、不写日志**，所以此前一直误判成"宿主没加载"。

已对齐的写法（与 `dshmarket/client/client.js:25690` 同形）：

```ts
export const name = PLUGIN_NAME;
export const inject = ['slots'];          // 必须：cordis 服务依赖
export function apply(ctx: ClientContext): void { registerClientUi(ctx, {...}); }
export default { name, inject, apply };   // 装载器取 default，inject 必须在这个对象里
```

配套两条纪律（都已落实）：

1. `package.json` 的 `dsh.client.inject` 只能用**本版本真实存在**的包名。本 DSH 版本没有
   `@deepseek-ai/dsh-client-ui-slots`（asar 内 413 个包名逐条核对过），写它会让客户端 bundle
   在冷启动时因为"依赖永不满足"而不物化 → 改成 `[]`。
2. 客户端 bundle 走 `dsh.client` 声明 + `exports["./client"]`；宿主侧拦截只依赖 `main`，
   两者互不影响 —— 所以"宿主 API 有响应"不能证明"客户端入口已注册"。

## 面板与版本号（0.1.3 起）

面板不展示 profile / 模型覆盖 / 高级覆盖等字段，客户端指纹一律使用该 client 的内置 profile（`profilesForClient` 的第一项）。版本号来自 `PLUGIN_VERSION`，构建时由 package.json version 注入，展示在标题胶囊与页脚；升级版本只需改 package.json。

## 附录 A. 并发上限（0.3.0）

- 常量/字段集中在 src/types.ts（ProviderRule.concurrency、ConcurrencyStat、RuntimeState.concurrency），默认值语义固定为 **0 = 不限制**，上限 64。
- 闸门实现 src/host/limiter.ts：按 providerId 的 active 计数 + FIFO waiter 队列；槽位在流首次拉取时申请、在 done/throw/return 释放并直接移交队首，保证 active ≤ limit 且无饥饿。
- 修改并发相关行为时必须同步：src/host/config.ts 的 alidateRule 范围校验、
ormalizeConfig / saveProvider 的重置保留逻辑、src/index.ts 的 concurrencyStats() 与 limiter.wrap() 调用点、客户端 parseConcurrency 与 alidConcurrencyStats。

## 附录 B. 缓存断点与 prompt_cache_key（v0.3.2）

缓存是**前缀式**的：断点打在哪个块，就缓存到那个块为止。旧实现把所有断点都打在 `system` 上，等于每轮都把整段对话重算一遍。

现在的分配（`src/core/transform.ts` 的 `claudeBody()`）：

1. `system` 尾部块 —— 覆盖 billing + identity + 项目提示；`placement: 'source-org'` 时 billing（索引 0）不缓存。
2. 预算还剩 1 个时，落在**最新一条 message 的最后一个 `text` / `tool_result` 块**上 —— 这是让上一轮整段历史被复用的关键，断点随对话前移。
3. 再有余量才给 `tools` 最后一项。
4. 总数硬上限 4（Anthropic 超过即 400）；`image` / `document` 块不加断点，避免改动用户内容字节。

Codex 侧（`codexBody()`）：`prompt_cache_key` 统一写成本次会话的 `session` uuid。它既是 OpenAI 前缀缓存的分片键，也是中转站路由到同一上游的依据；逐请求随机会让缓存永远打不中。

`system` 前缀稳定性由 `billing.ts` 保证：`cc_version=<ver>.<sha256(salt + 首条用户文本 + <ver>)[0:3]>`、`cch=00000` 常量，同会话内不漂移。

可观测：`src/host/metrics.ts` 的 `CacheMetrics` 从上游 `usage` 里读 `cache_read_input_tokens`（Anthropic）与 `input_tokens_details.cached_tokens`（OpenAI），面板显示 `缓存命中 X%（最近 N 次：输入 A / 命中 B）`。挂钩点在 `src/host/transport.ts`：回复流 `tee()` 一路给调用方、一路给统计，不延迟主链路。

## 附录 C. Codex TUI 0.179.0 请求前缀（v0.9.0）

- 新增显式 opt-in 档案 `codex-tui/0.179.0`（`wirePolicy: 'tui-0.179-prefix'`），旧档案定义仅为兼容已有配置保留；面板下拉隐藏 `codex-cli/0.107.0` 与 `codex-tui/0.178.0`。
- 请求体保留官方 Codex CLI 0.179.0 的完整应用层前缀：`additional_tools` 中的工具命名空间声明、开发者指令和环境上下文。DSH 的 system 消息转换为 developer `input_text`，后续消息按原顺序追加，末尾附加 `configuration_update` 的 reasoning effort。
- DSH 宿主实际提供的函数工具追加到官方 `functions` 命名空间（`strict:false`）；重名或非函数工具直接报错，不静默丢弃。顶层采用 `parallel_tool_calls:false`、`reasoning.context:'all_turns'`、`text.verbosity:'low'`，会话/轮次元数据仍按请求动态生成。
- `codex-tui/0.179.0` 与 0.178.0 一样在 Windows 上走原生发送器。该策略只对齐应用层请求形状，不宣称 TLS/HTTP2/头顺序与官方客户端完整等价。
- 发布模板已做隐私清理：本机用户目录、捕获目录及捕获到的实例/轮次标识替换为合成中性值；保留官方指令、工具声明、环境上下文结构及静态模板关系，不包含凭据、个人路径或真实会话标识。清理后重新实网探测仍返回 HTTP 200 与 `response.completed`。
- 回归覆盖位于 `test/codex-tui.test.ts`（前缀保留、工具追加、动态元数据、重名/非函数拒绝、旧授权保留）与 `test/client.test.ts`（退役选项隐藏、旧配置仍可读取）。
