# DSH 客户端模拟插件

给 DeepSeek Harness（DSH）加一个左侧栏面板：按需添加要模拟的供应商（最多 5 个），每行单独选择要模拟的客户端（**Claude Code / Codex / Antigravity / None**），点保存即生效。之后在原对话框里用该供应商的模型发消息，插件会在出站请求上同时改写**请求头**和**请求体**指纹。

- **按需添加**：面板默认不列任何供应商；点「新增供应商」从 DSH 已配置的供应商中选择加入，用「移除」退出面板。新增、修改、移除都只改草稿，点保存才写入并生效。每个供应商独立配置，可同时为多个供应商启用不同客户端，互不影响。
- **不改官方配置**：插件用自己的设置命名空间，不写 `llm-pi-ai` 等官方适配器的内部配置。
- **官方供应商不列**：`llm-deepseek*` 适配器（DeepSeek 官方 / 官方账号）本身不需要伪装，新增列表里不显示。
- **保存即生效**：未保存的更改保留在当前面板；保存后用于后续请求，面板明确显示「未保存 / 已生效」。
- **缓存统计**：按供应商、会话、模型 / 身份模板查看本次运行累计与最近 20 次 HTTP 尝试；显示 Token 总消耗、缓存命中、未命中、未知和命中率，并按次或按小时画柱状图；兼容三种协议的读缓存与写缓存用量，明确区分上游未报告、有效零命中、失败及取消。单栏卡片面板集中显示设置、运行概况与缓存指标。
- **按供应商并发上限**：可为每个供应商设置同时在途的生成请求数（0 = 不限制，1–64），超出后可选「排队等待」或「直接拒绝」（拒绝时新请求立刻报错，并行子代理不会被创建）。面板实时显示 active / limit 与排队数。

## 0.8.0 更新说明

本次新增 **Codex 0.178.0 交互式档案（`codex-tui/0.178.0`）**、**插件独立直连出站**、**Windows 原生 TLS 1.2 / HTTP/1.1 发送器**、**`zstd` 流式响应解压**以及**受限上游错误摘要**，用于兼容校验新版 Codex 交互式客户端标识的上游网关。

- **新增 `codex-tui/0.178.0` 档案（可选，不改历史默认）**：
  - 使用实测官方 Codex 0.178.0 交互式控制头（`originator: codex-tui`、`User-Agent: codex-tui/0.178.0 ...`、`x-codex-*`）、关联动态会话/轮次元数据与 `developer` 消息策略；
  - 保留宿主工具、业务指令、输出预算与原生 Responses 显式思考等级；
  - 在 Windows 上自动走 PowerShell 7 原生 SChannel TLS 1.2 / HTTP/1.1 发送器，不启动 Codex CLI，凭证仅经子进程 stdin 传递，不进命令行或日志。
- **插件独立出站与 `zstd` 流式解压**：
  - 启用模拟的生成请求由插件自己的 HTTP(S) 发送器直连上游，不再走宿主原始 `fetch` 或 `/bili/` 转发；支持 `gzip` / `deflate` / `br` / `zstd` 流式解压；未启用模拟、None、模型过滤和非生成请求仍保持宿主原链路。
- **受限上游错误摘要（监听开启时）**：
  - 仅为非 2xx 响应记录最多 8 KiB 的脱敏错误码/类型/短说明，不保存完整响应正文，也不主动重试。
- **验证结果**：
  - TypeScript 检查通过，离线测试 **483/483** 通过；已完成受控网关实测验证并正常返回完整响应。

## 0.7.1 更新说明

- 修复：保存供应商配置失败时，面板只显示通用的「宿主操作未完成」。现在会先同步最新文档修订号，再透传底层真实原因（`HOST_SAVE_FAILED`），便于定位与重试。
- 新增回归测试：宿主写入抛普通错误时断言返回 `HOST_SAVE_FAILED` 且消息包含真实原因、无写入发生。
## 0.7.0 更新说明

本次新增 **Antigravity 伪装**（Google Antigravity / agy CLI，Gemini generateContent 协议），并支持为每个供应商配置自定义请求头。

**更新内容**

- 新增客户端 **Antigravity**（`antigravity/cli/1.5.17`）：将 Anthropic Messages / OpenAI Responses / Chat Completions 请求转换为 Gemini `v1internal:streamGenerateContent` 形态——`User-Agent: antigravity/cli/<version> (aidev_client; os_type=…; arch=…; cl=…; auth_method=…)`、请求体 `requestType: 'agent'` / `userAgent: 'antigravity'` / `requestId: agent/<uuid>/…`、`generationConfig` 与 `thinkingConfig` 按模型档位映射、模型别名路由（如 `gemini-3.5-flash` → `gemini-3-flash-agent` + 后缀），响应侧把 Gemini JSON/SSE 回译成原协议（含 thinking 块与工具调用）。
- **自定义请求头**：面板新增「自定义请求头」卡片，按行填写（左列名称、右列值，末尾「+ 添加请求头」增行、✕ 删行），随选中供应商的伪装请求逐字带上（`accept`、`content-type`、`host` 等传输保留名与凭证类私有名会被拒绝，最多 64 项）。
- **接口形态**：伪装为 Antigravity 时卡片顶部多一个「接口形态」选择——`Cloud Code · /v1internal`（原生 Antigravity 指纹，默认）或 `Gemini 原生 · /v1beta/models/{model}:streamGenerateContent`（第三方中转只提供 Gemini 原生接口时选它；请求体同时退化为纯 `contents/generationConfig`，去掉 Cloud Code 外壳）。
- **输出预算**：同处可填单次输出 token 预算（1–262144，留空用模型上限），写入 `generationConfig.maxOutputTokens`；DSH 供应商侧的 `maxTokens` 会按模型家族上限钳制，避免把 128000 这类超大额度原样发给按额度预扣的网关（常见表现是 `429 Resource has been exhausted`）。
- 修复：伪装为 Antigravity 后监听面板偶发「服务状态格式有误」——面板协议白名单补上 `gemini-generate-content`。
- 修复：第三方中转（如 new-api 系网关）没有 Cloud Code 的 `/v1internal` 面，伪装 Antigravity 时报 `404 no body`——新增上面的「接口形态」开关后可直接切到 Gemini 原生端点。

**验证结果**

- TypeScript 检查通过，离线测试 **343/343** 通过（新增 Antigravity 转换、接口形态切换、Gemini 用量与回译、自定义请求头用例）；`test:runtime` **10/10**。

## 0.6.0 更新说明

本次重做插件图标、面板整体样式和缓存统计模块。

**更新内容**

- 新图标：青绿底加白色面具，表示请求"戴上"另一个客户端的身份。侧栏单色图标改为实心剪影，16px 下更容易辨认。
- 面板样式：统一卡片圆角、间距和阴影；当前模拟和运行概况改为指标卡；供应商表格的行高、选中态、状态胶囊和按钮状态更清楚；亮色主题下品牌色文字的对比度提高到 4.5:1 以上；窄窗口按 760 / 700 / 520 / 420px 逐级换行。
- 缓存统计参考 CC Switch 的样式：4 个指标标签（总消耗 Tokens、缓存命中、未命中、缓存命中率）切换下方柱状图。「最近 20 次」按单次请求出柱，「本次运行累计」按小时出柱（最近 24 小时）。悬停柱子或用方向键可查看精确值，图表可折叠。
- 统计口径：总消耗 = 输入 + 输出；命中 = 读缓存；未命中 = 已报告缓存字段的输入 − 命中（Claude 写缓存也算未命中）；没有报告缓存字段的输入单列为「未知」，不算进未命中。
- 宿主新增输出 Token、按小时统计（最近 24 小时）和最近 20 次请求明细。插件只读取 usage，不改响应内容和计费数据。

**兼容**

- 0.5.x 宿主的统计报告仍能显示：宿主没有提供输出 Token，面板显示「输出 —」，此时总消耗只含输入；图表区提示重新加载插件后显示。

**验证结果**

- TypeScript 检查通过，离线测试 **329/329** 通过。

## 0.5.4 更新说明

本次修复「后台调用记录的推理强度始终是 medium」：在 DSH 里选 High / XHigh / Max，上游却只收到 `output_config.effort = "medium"`。

**更新原因**

- DSH 对 Claude Opus 5.5 的原生 Messages 请求会以固定预算形式携带 `thinking: { type: "enabled", budget_tokens: 16384 }`（宿主把 high / xhigh / max 统一折算成 16K 预算）。
- 旧版按预算反推档位的阈值是 ≥10000 → medium，于是 16K 被错误归为 medium，且所有高档位都落进同一档，看起来「选什么都是 medium」。

**更新内容与优化**

- 预算阈值对齐宿主默认档位（low 2048 / medium 8192 / high 16384）：> 8192 → high，> 2048 → medium，≥ 30000 → max，避免 16K 再被降级。
- 新增「客户端档位优先」：插件从 `llm/stream` 事件读取本次请求实际选择的推理强度，Claude Code 伪装下直接写入 `output_config.effort`（max / xhigh 原样保留，不再压缩成 high），经典模型则改写为对应 `budget_tokens`。
- 监听记录新增 `requestedEffort` 字段，可直接对照「客户端请求的档位」与「实际发送的 effort」。
- 新增回归用例：客户端 max 覆盖适配器 medium、16K 预算映射为 high、xhigh 保留且不丢 `output_format`。

**验证结果**

- TypeScript 检查通过，离线测试 **300/300** 通过。

## 0.5.3 更新说明

本次修复 Claude Opus 5.5 在原生 Anthropic Messages 请求下被上游 400 拒绝的问题，并让「新增 / 移除」也遵守保存生效的规则。

**更新原因**

- DSH 的原生 anthropic 报文会携带 `thinking: { type: "enabled", budget_tokens }`；旧转换对原生 Messages 直接原样转发，跳过了 adaptive thinking 归一化，Opus 5.5 于是返回 `400 claude-opus-5-5 requires adaptive thinking`。
- 上一版新增与移除会立刻写入配置，与「点保存才生效」的交互不一致，用户容易误操作后无法撤回。

**更新内容与优化**

- 原生 Anthropic Messages 请求也会做 thinking 归一化：Opus 4.5+/5.x、Sonnet 4.5+/5.x 的固定预算改为 `thinking.type=adaptive`，并按预算映射 `output_config.effort`（≥30000 → max、≥20000 → high、≥10000 → medium、其余 low）；`disabled` 直接移除；经典模型保持 `enabled + budget_tokens` 不变。
- 新增与移除供应商改为面板草稿：表格立即显示/隐藏该行，但只有点「保存更改 / 保存全部」才在一个 revision 内原子写入（新增、移除、各行规则一次提交）。
- 未保存的成员变更同样计入「未保存」，保存失败时草稿保留，可在刷新后重试。

**验证结果**

- TypeScript 检查通过，离线契约与集成测试 **299/299** 通过（新增原生 Messages thinking 归一化、草稿式增删、原子 commit 用例）。

## 0.5.2 更新说明

本次把并发上限从「高级设置」移到每个供应商行内，不同供应商可以各自设置。

**更新原因**

- 不同公益站/供应商的并发限制不同，集中在一个高级设置卡片里需要反复切换行才能修改，容易漏改。

**更新内容与优化**

- 供应商表格新增「并发上限」列：每行一个数字输入框（`0` = 不限制，范围 1–64）和「排队 / 报错」选择，随该行一起保存。
- 删除独立的「高级设置」卡片；行内修改与客户端选择共用「保存更改 / 保存全部」，未保存行显示黄色标记，非法数值标红并在保存时提示。
- 缓存统计在宽屏下改为自适应多列，筛选区限制最大宽度，避免整行拉伸。

**验证结果**

- TypeScript 检查通过，离线契约与集成测试 **297/297** 通过。

## 0.5.1 更新说明

本次更新继续打磨面板交互：供应商改为按需添加，并去掉不必要的 Profile 选择。

**更新原因**

- 旧面板一次性列出全部供应商，即使从未使用也会占满表格；用户希望默认空白，只在需要时添加。
- 高级设置里的 Profile 下拉暴露了实现细节，普通使用只需要选择客户端，不应再选版本档案。

**更新内容与优化**

- 面板默认不显示任何供应商；点「新增供应商」从 DSH 已配置的供应商中逐个加入，最多 5 个，可随时「移除」。新增与移除立即写入插件配置，不影响 DSH 原生供应商设置。
- 移除「客户端身份」区块与 Profile 下拉；选择 Claude Code / Codex 时自动使用对应的最新对齐档案；并发上限已在 0.5.2 移到每个供应商行内。
- 供应商表格新增「操作」列，窄屏自动换行；空列表、达到上限、无可添加项均有明确提示。
- 多供应商逐行配置与批量保存保持不变，其余供应商的规则不会被重置。

**验证结果**

- TypeScript 检查通过，离线契约与集成测试 **297/297** 通过（新增按需添加、移除、5 个上限与默认兼容档用例）。
- 某上游服务的 `claude-opus-5-5` 的 Claude Code 伪装与 adaptive thinking 修复沿用 0.5.0 的实现，本次未改动请求指纹。

## 0.5.0 更新说明

本次更新解决 Claude 模型在部分公益站无法调通的问题，并把供应商配置改成逐行编辑。

**更新原因**

- 新版 Claude 模型（Opus 4.5+ / Sonnet 4.5+ / 5.x）不再接受固定 `thinking.budget_tokens`，要求 `thinking.type=adaptive` + `output_config.effort`；旧转换会让上游直接 400。
- 宿主对支持 `reasoningEfforts: max` 的模型会发送 effort `max`，旧逻辑把它当成未知值，在本地就抛错，请求发不出去。
- 原面板一次只能编辑一个供应商，保存模拟规则还会把其他供应商重置为原样，无法逐行配置。

**更新内容与优化**

- Claude Code 转换按模型自动选择思维模式：adaptive 家族输出 `thinking:{type:'adaptive'}` 与 `output_config.effort`（`xhigh`/`max` 映射为 `max`），经典家族保持 `enabled` + 有界 budget；两者都与 JSON schema 的 `output_config.format` 合并。
- 面板改为「供应商与模拟客户端」表格：每个供应商一行，行内直接选择客户端，支持多行同时启用；新增「保存全部」与单行保存，保存时按最新 revision 逐个提交。
- 高级设置新增 Profile 选择（源码对齐 / 兼容档案），并保留按供应商并发上限；该下拉已在 0.5.1 移除。
- 取消「一次只能模拟一个供应商」的保存与加载限制。

**验证结果**

- TypeScript 检查通过，离线契约与集成测试 **293/293** 通过（新增 adaptive thinking、批量保存、多供应商共存用例）。
- 实测某上游服务 `claude-opus-5-5`：伪装后的 Messages 请求在 `low/medium/high/xhigh/max` 全部返回 200（含流式、工具历史、128K `max_tokens`、metadata/缓存字段）。

## 0.4.2 更新说明

本次相对 0.3.6 的更新，汇总缓存观测升级、受限高度下的滚动修复与桌面单屏布局整合。

**更新原因**

- 原有缓存数据只按供应商累计，部分协议的缓存字段与输入分母处理不完整，未报告字段容易与零命中混淆。
- 主面板受宿主固定高度裁切，底部内容不易到达；统计与调试区堆叠后，常用设置需要反复滚动查看。

**更新内容与优化**

- 统一 Anthropic Messages、OpenAI Responses、Chat Completions 的 JSON/SSE 用量解析，区分有效零命中、字段未知、用量异常、失败、取消和未完成；新增缓存字段覆盖率与写缓存统计。
- 支持最近 20 次 HTTP、本次运行累计与指定会话统计，按模型、身份档案、协议筛选；前台每 5 秒刷新运行数据，同时保留未保存的表单内容。
- 增加有界、仅在内存保留的 HMAC 前缀诊断，辅助定位系统指令、工具、参数和消息历史变化；保留后端接口。
- 将设置置于左栏，运行概况和缓存指标集中在右栏；移除顶部重复缓存摘要、底部运行时间与重置区、前缀诊断及出站监听区，常用桌面窗口一屏显示完整。
- 主面板使用独立的溢出容器，窄屏时自动纵向排列并保留滚动访问；设置页嵌入面板继续使用宿主滚动。
- 流式统计随调用方逐块读取，保留取消和背压行为，支持采集较长响应末尾的 usage；已到达协议终点的正常流不再误记为取消。

**验证结果**

- TypeScript 检查通过，离线契约与集成测试 **288/288** 通过。
- 单屏组件交互检查 **13/13** 通过；1366×768、1280×720、1024×768、1280×660 桌面视口均验证无需纵向滚动，窄屏和暗色布局已检查。
- 已在实际 DSH 页面验证 0.4.2 布局，并核对更新前后供应商配置一致。

本次改进统计准确性和页面使用体验，未调整请求指纹、身份模板、缓存键、缓存保留时间、断点或上游路由；不以观察到的命中率变化作为上游缓存效果提升的承诺。

## 安装

环境：Node.js **22.17.0+**。本工程验证于 DSH LLM/settings/webServer `0.2.2-rc.5`、Cordis `4.1.0`。

### 方式一：安装打包好的 tgz（推荐）

准备 `dsh-mimic-0.8.0.tgz`（源码构建后位于 `release/`；历史版本安装包已下架，可用对应标签的源码自行构建），打开 DSH **插件 → 添加插件 → 安装现有插件**，包来源填 tgz 的**完整绝对路径**：

```text
<下载目录>/dsh-mimic-0.8.0.tgz
```

装好后到左侧栏点「客户端模拟」即可。若宿主提示需要重启，重启**正在使用的那个 DSH 实例**（另开一个服务器不会更新原有 GUI）。

### 方式二：从源码构建

```bash
pnpm install --ignore-scripts
pnpm run typecheck
pnpm test
pnpm run pack
```

运行时依赖只有 `schemastery 3.19.0` 与 `cosmokit 1.9.0`。

## 使用

1. 在 DSH 原有「模型 / 供应商」设置里配置好供应商与模型。
2. 打开左侧栏「客户端模拟」，面板默认不列出供应商；点「新增供应商」从 DSH 已配置的供应商中逐个加入（最多 5 个）。
3. 在目标供应商所在行，把「模拟客户端」选为 `Claude Code`、`Codex`、`Antigravity` 或「原样请求」；可同时修改多行。
4. （可选）在「自定义请求头」卡片按行填写请求头（每行左侧填名称、右侧填值，「+ 添加请求头」增行），随选中供应商的伪装请求逐字带上；有错误时输入框标红并提示原因。模拟 Antigravity 时卡片顶部还能选「接口形态」：`Cloud Code`（默认）或 `Gemini 原生`（中转站无 `/v1internal` 面时用）。
4. 在同一行填写「并发上限」（`0` = 不限制，范围 1–64）并选择超出时「排队」或「报错」，每个供应商独立生效。
5. 点顶部「保存更改」或「保存全部」。顶部「当前模拟」显示所有启用中的供应商，右侧同步展示运行概况及缓存指标。

## 模拟内容

- **Claude Code**：`User-Agent`（`claude-cli/<version> (external, cli)`）、`X-Stainless-*`、`Anthropic-Beta`、`X-App`、会话/请求标识；请求体 `system[0]` 计费归因块、`system[1]` 客户端标识、`cache_control` 断点、`metadata.user_id`（`user_<hex>_account_<uuid>_session_<uuid>`），以及结构性工具名映射。版本、Stainless runtime 版本、计费块 `cc_version` 必须同版本，任一漂移都会被网关识别。
- **Codex**：`originator` / `User-Agent`（`codex_*`）、`session-id` / `thread-id` / `x-client-request-id` / `x-codex-beta-features` / `x-codex-window-id` 等头，以及 `instructions`（约 20K 字符的系统提示词，每次请求都带、可整体替换）。
- **Antigravity**：`User-Agent`（`antigravity/cli/<version> (aidev_client; os_type=…; arch=…; cl=…; auth_method=…)`）、Gemini `v1internal:streamGenerateContent`（或 `gemini` 形态的 `/v1beta/models/{model}:streamGenerateContent`）端点与 `requestType: 'agent'` / `userAgent: 'antigravity'` / `requestId: agent/<uuid>/…` 外壳、模型别名路由与 `thinkingConfig` 档位映射；响应侧把 Gemini JSON/SSE 回译成原协议（thinking 块、工具调用、用量）。
- **日期隐写擦除**：真实 Claude Code 在非官方 base URL 下会把日期信息以隐写方式嵌入 system prompt，作为「是否经过代理」的信标，插件会对这段日期载体做归一化。
- **None / 未配置供应商**：不读也不改 body/headers，不转换协议，原始 `fetch` 参数保持逐字节一致。

版本、证据等级（源码证据 / 兼容档案 / 实机抓包）见 [FINGERPRINT.md](FINGERPRINT.md)，测试矩阵与核对清单见 [VERIFICATION.md](VERIFICATION.md)。

## 为什么换协议也能在原聊天界面用

宿主在 `llm/stream` waterfall 里给出真实 provider/model/sessionId；插件用请求级 `AsyncLocalStorage` 绑定工厂创建与异步迭代（`next`/`return`/`throw`），在出站 `fetch` 上做头体变换，因此并发供应商、嵌套 None 请求不会串味。

原适配器的响应解析仍按原协议进行，插件负责把服务端 JSON/SSE 回译成原协议：文本增量、工具参数分片、用量、停止原因、取消都保留。只在工具定义 / tool choice / 调用与返回等结构位置映射工具名，用户文本和工具结果里的同名字符串不会被全局替换。

支持的原协议：Anthropic Messages、OpenAI Chat Completions、OpenAI Responses。伪装为 Antigravity 时目标协议为 Gemini generateContent（`gemini-generate-content`）。只处理生成 POST 端点；模型发现、上传、OAuth 等外部 `fetch` 直接走原调用。没有无损表达的 hosted tools / 状态引用 / opaque reasoning 会在出站前返回结构化错误，而不是丢字段硬发。

## 缓存统计与前缀诊断

面板的缓存统计区默认显示最近 20 次完成的 HTTP 尝试，也可切换本次插件运行累计、最近活动会话，并按模型 / 客户端档案 / 协议筛选。顶部 4 个指标为总消耗 Tokens、缓存命中、未命中、缓存命中率，点击切换下方柱状图。命中率只使用上游明确返回读缓存字段的有效样本计算；缺少该字段的输入记为「未知」，不算未命中。底部「数据质量」一栏列出缺 usage、字段未知、用量异常、首次观测、会话回退、同轮多次 HTTP 的次数。

前台面板每 5 秒更新运行数据，保留未保存的配置草稿。0.4.2 将配置、运行概况与缓存统计整合为桌面单屏布局，移除了顶部重复摘要、运行周期信息、重置按钮、前缀诊断和出站监听区域。后端统计、内存诊断及原有 RPC 接口保留。

统计口径、字段覆盖、窗口边界和后端诊断细节见 [CACHE_DIAGNOSTICS.md](docs/CACHE_DIAGNOSTICS.md)。本次界面整合不改变请求头、系统模板、缓存保留时间、缓存断点或路由。

## 开发调试

后端保留进程内脱敏监听与 HMAC 诊断接口；主面板不再提供这些调试区域。监听默认关闭，不写磁盘；HMAC 诊断仅在内存保存有界指纹、结构长度和枚举，密钥每次加载随机生成。

## 工程结构

```text
src/index.ts             宿主生命周期、依赖注入、独立配置命名空间
src/core/                档案常量、日期归一化、工具映射、三协议请求转换
src/host/                配置/RPC、供应商发现、传输隔离、SSE/JSON 回译、监听
src/client/              侧边栏图标 + React 面板 + 纯状态模型（无宿主依赖）
profiles/                版本档案与来源摘要
scripts/build.mjs        TypeScript 编译 + 最小宿主 ESM 依赖集 + 浏览器单文件 bundle
cordis.patch.yml         可安装 bundle 的标准挂载配置
test/                    契约 / 集成 / 响应回译 / 真实 Cordis 运行时测试
```

仓库中的 `dist/` 用于 GitHub 直接安装，只保留宿主入口实际引用的 JavaScript 模块和 `dist/client.js` 浏览器 bundle。类型声明、Source Map 与客户端中间模块保留在本地 `build/`；每次构建会重新生成精简的 `dist/`，清除过期产物。源码、测试、锁文件、版本档案和第三方许可继续纳入版本控制，本地配置、调试记录及安装包由 `.gitignore` 排除。

## 测试

```bash
pnpm test          # 离线契约、用量解析、诊断与集成测试
pnpm run test:runtime  # 真实提取的 Cordis/DSH LLM 运行时兼容套件（10 项）
```

`test:runtime` 需要已提取的 DSH 运行目录，可用 `DSH_RUNTIME_MODULE_ROOT` 指定；它使用真实 Cordis/LLM 模块和本地响应，不发起真实上游模型调用。

离线测试同时加载实际发布的宿主入口，检查运行依赖完整、浏览器 bundle 可执行，并确认 `dist/` 不含孤立模块、重复客户端产物、声明文件或 Source Map。

## 常见问题

- **左侧栏没入口**：客户端半侧必须声明 `export const inject = ['slots']`（cordis 在未声明时读取 `ctx.slots` 会抛 `cannot get property "slots" without inject`，fiber 停在 loading，所有 slot 注册被静默丢弃）；确认插件已启用并刷新/重启。
- **供应商列表为空**：先到 DSH 模型设置注册供应商；面板只显示运行时已注册、可配置的第三方供应商。
- **不生效**：核对对话框选的供应商 ID、是否保存、是否选了 None；显示名称不是路由依据。
- **转换报错**：先给该供应商保存 None 恢复原请求，再看面板状态与脱敏监听定位。

停用/卸载会撤销 hook、恢复自有 `fetch` 包装并清空监听；官方供应商配置保持原样。本包无 postinstall，安装期不修改全局配置。

## 说明

本项目用于在自己的 DSH 上调整**出站请求的客户端身份字段**，便于使用只对官方 CLI 开放的第三方网关。上游网关的实际识别规则由其自行决定，本仓库的测试记录不等于任何第三方的验收结论。请只在你有权使用的供应商与账号上使用。

## 界面与品牌

设置面板采用 teal 品牌色与单栏卡片布局：自上而下为标题、当前模拟、供应商与模拟客户端表格、运行概况和缓存统计，跟随宿主的亮色 / 暗色主题。窄于 520px 时供应商表格改为卡片、运行概况与缓存指标改为两列；内容超出时可滚动。设置页中的嵌入面板使用设置页自身的滚动。

图标为原创的面具标记，表示请求以另一个客户端的身份发出。提供青绿渐变底的彩色版（面板标题），以及随宿主前景色变化的侧栏单色版。

品牌图稿、接入方式与色值见 [BRAND.md](docs/BRAND.md)，SVG 源文件位于 `assets/`。

## 许可证

MIT，见 [LICENSE](LICENSE)。Codex 相关提示词模板另附 [LICENSE.codex](LICENSE.codex) 与 [NOTICE.codex](NOTICE.codex)。
