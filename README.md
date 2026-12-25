# DSH 客户端模拟插件

给 DeepSeek Harness（DSH）加一个左侧栏面板：按需添加要模拟的供应商（最多 5 个），每行单独选择要模拟的客户端（**Claude Code / Codex / Antigravity / None**），点保存即生效。之后在原对话框里用该供应商的模型发消息，插件会在出站请求上同时改写**请求头**和**请求体**指纹。

- **按需添加**：面板默认不列任何供应商；点「新增供应商」从 DSH 已配置的供应商中选择加入，用「移除」退出面板。新增、修改、移除都只改草稿，点保存才写入并生效。每个供应商独立配置，可同时为多个供应商启用不同客户端，互不影响。
- **不改官方配置**：插件用自己的设置命名空间，不写 `llm-pi-ai` 等官方适配器的内部配置。
- **官方供应商不列**：`llm-deepseek*` 适配器（DeepSeek 官方 / 官方账号）本身不需要伪装，新增列表里不显示。
- **保存即生效**：未保存的更改保留在当前面板；保存后用于后续请求，面板明确显示「未保存 / 已生效」。
- **缓存统计**：按供应商、会话、模型 / 身份模板查看本次运行累计与最近 20 次 HTTP 尝试；显示 Token 总消耗、缓存命中、未命中、未知和命中率，并按次或按小时画柱状图；兼容三种协议的读缓存与写缓存用量，明确区分上游未报告、有效零命中、失败及取消。单栏卡片面板集中显示设置、运行概况与缓存指标。
- **按供应商并发上限**：可为每个供应商设置同时在途的生成请求数（0 = 不限制，1–64），超出后可选「排队等待」或「直接拒绝」（拒绝时新请求立刻报错，并行子代理不会被创建）。面板实时显示 active / limit 与排队数。

各版本更新说明与安装包请查看仓库的 [Releases](https://github.com/SquareDance166123/dsh-mimic/releases) 页面。

## 安装

环境：Node.js **22.17.0+**。本工程验证于 DSH LLM/settings/webServer `0.2.2-rc.5`、Cordis `4.1.0`。

### 方式一：安装打包好的 tgz（推荐）

从 [Releases](https://github.com/SquareDance166123/dsh-mimic/releases) 下载最新安装包 `dsh-mimic-<version>.tgz`（或通过源码构建，生成在 `release/` 目录），打开 DSH **插件 → 添加插件 → 安装现有插件**，包来源填 tgz 的**完整绝对路径**：

```text
<下载目录>/dsh-mimic-<version>.tgz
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
5. 在同一行填写「并发上限」（`0` = 不限制，范围 1–64）并选择超出时「排队」或「报错」，每个供应商独立生效。
6. 点顶部「保存更改」或「保存全部」。顶部「当前模拟」显示所有启用中的供应商，右侧同步展示运行概况及缓存指标。

## 模拟内容

- **Claude Code**：`User-Agent`（`claude-cli/<version> (external, cli)`）、`X-Stainless-*`、`Anthropic-Beta`、`X-App`、会话/请求标识；请求体 `system[0]` 计费归因块、`system[1]` 客户端标识、`cache_control` 断点、`metadata.user_id`（`user_<hex>_account_<uuid>_session_<uuid>`），以及结构性工具名映射。版本、Stainless runtime 版本、计费块 `cc_version` 必须同版本，任一漂移都会被网关识别。
- **Codex**：支持经典 `codex-cli/0.107.0` 档案（`codex_cli_rs` 头与模板 `instructions`）、交互式 `codex-tui/0.178.0` 档案，以及面向要求新版官方客户端的网关的 `codex-tui/0.179.0` 档案（`codex-tui` 控制头、原生 TLS 1.2 / HTTP/1.1 发送器、完整官方工具/开发者/环境请求前缀、追加的 DSH 消息与宿主工具，以及动态会话/轮次元数据）。为兼容旧配置保留历史档案定义，但面板下拉不再提供已失效的 `codex-cli/0.107.0` 与 `codex-tui/0.178.0`；其余 Claude Code、原样请求与 Antigravity 选项不受影响。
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

前台面板每 5 秒更新运行数据，保留未保存的配置草稿。面板将配置、运行概况与缓存统计整合为单栏卡片布局，后端统计、内存诊断及原有 RPC 接口保持可用。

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
- **`Direct HTTP request failed`（codex-tui 档案）**：该档案走 Windows 原生发送器以保持官方 TLS 指纹，0.8.2 起会自动读取系统代理（也可用 `DSH_NATIVE_PROXY` 环境变量或显式 `proxy` 选项覆盖）；回环/内网目标始终直连。若上游只能经代理访问，请确认系统代理已开启且可解析该域名。

停用/卸载会撤销 hook、恢复自有 `fetch` 包装并清空监听；官方供应商配置保持原样。本包无 postinstall，安装期不修改全局配置。

## 说明

本项目用于在自己的 DSH 上调整**出站请求的客户端身份字段**，便于使用只对官方 CLI 开放的第三方网关。上游网关的实际识别规则由其自行决定，本仓库的测试记录不等于任何第三方的验收结论。请只在你有权使用的供应商与账号上使用。

## 界面与品牌

设置面板采用 teal 品牌色与单栏卡片布局：自上而下为标题、当前模拟、供应商与模拟客户端表格、运行概况和缓存统计，跟随宿主的亮色 / 暗色主题。窄于 520px 时供应商表格改为卡片、运行概况与缓存指标改为两列；内容超出时可滚动。设置页中的嵌入面板使用设置页自身的滚动。

图标为原创的面具标记，表示请求以另一个客户端的身份发出。提供青绿渐变底的彩色版（面板标题），以及随宿主前景色变化的侧栏单色版。

品牌图稿、接入方式与色值见 [BRAND.md](docs/BRAND.md)，SVG 源文件位于 `assets/`。

## 许可证

MIT，见 [LICENSE](LICENSE)。Codex 相关提示词模板另附 [LICENSE.codex](LICENSE.codex) 与 [NOTICE.codex](NOTICE.codex)。
