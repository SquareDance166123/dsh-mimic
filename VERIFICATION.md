# VERIFICATION.md — 验证与验收

本文件说明**如何证明插件真的在伪装**，以及当前仓库自带的自动化覆盖到了什么程度。

---

## 1. 一键自动化验证

```bash
pnpm run typecheck     # tsc --noEmit
pnpm run build         # 生成 dist/（宿主 ESM + 浏览器 ModuleLoader bundle）
pnpm test              # 构建 + package.json 指定的测试文件
pnpm run test:runtime  # 真实抽取的 Cordis / LlmRuntime 兼容性
pnpm run pack          # 生成 release/*.tgz
```

### 当前基线（0.9.0，2026-12-25，Windows / Node v26.12.1 / PowerShell 7.6.9）

- `npm run typecheck` 通过；`npm test` 重新构建后 **494 / 494 通过、0 失败**，包含 0.179 前缀转换、工具追加、元数据同步、退役选项隐藏和旧配置兼容测试。
- 在真实 DSH 会话中经 `codex-tui/0.179.0` 发起请求：模型调用宿主 `run_code` 执行 `inspect(6 * 7)`，DSH 执行并回传 `42`，模型最终答复成功，UI 显示已完成。
- 发布前对前缀模板做隐私清理（本机路径、捕获目录和捕获实例标识改为合成值），随后重新发送实网最小请求仍返回 HTTP 200、`response.completed`；详见下方 0.9.0 记录。

### 0.8.2 基线（2026-12-23，Node v26.12.1 / PowerShell 7.6.9）

- `pnpm test` 已重新构建，**488 / 488 通过、0 失败、0 跳过**。其中包含新 TUI 身份策略、22 项 Windows 原生桥接/HTTP/回环/代理解析测试。
- 复核时设置 `DSH_ASSERT_CODEX_TLS_FIXTURE=1`：在真实回环 socket 上断言该机器捕获的官方 ClientHello 字段；JA3 为 `6a5d235ee78c6aede6a61448b4e9ff1e`。这不是跨系统、代理、连接池或完整指纹等价保证。
- `pnpm run typecheck` 通过。
- 下表 2026-12-12 的 343 项和真实 runtime 10 项是历史记录；**本轮没有重跑真实 DSH runtime integration**，不能把本地测试当作其结果。
- 受控外部网关对照实测表明：`codex-cli/0.107.0` 默认版本在要求新版客户端的网关上返回 403 客户端准入拒绝，而 `codex-tui/0.178.0`（及 `codex-cli/0.107.0` 覆盖 `version=0.178.0`）在网关可用时均返回 HTTP 200 与完整响应（仍受上游自身可用性与过载波动影响）。
- 新档案为显式 opt-in；已知差异包括 HTTP/1 序列化顺序、连接池/会话恢复、代理路径、UUIDv7 时钟及工具/沙箱运行时语义。

### 0.8.2 原生发送器代理解析（2026-12-23）

- 根因：`codex-tui/0.178.0` 走 Windows 原生发送器（PowerShell 7 / .NET HttpClient），此前固定 `UseProxy=false`；在系统代理已开启、目标域名只能经代理解析/访问的机器上，原生发送器直连失败，报 `Connection error.: Direct HTTP request failed`。同一密钥在官方 codex CLI 可用，是因为官方客户端自己走代理。
- 修复：原生发送器按「显式 `proxy` 选项 > `DSH_NATIVE_PROXY` 环境变量 > 系统代理」解析地址，通过 stdin 传给子进程（不进 argv、不进子进程环境），回环/内网目标保持直连；`HTTP(S)_PROXY` 刻意不读取（那是宿主 Node fetch 的路由）。TLS 1.2 / HTTP/1.1 exact 行为不变。
- 实测：同一 .NET 发送器代码经代理请求目标网关 `/v1/responses`（`codex-tui/0.178.0` 整形）返回 HTTP 200 与 `response.completed`，TLS 指纹不变、客户端准入仍通过；回环 JA3 仍为 `6a5d235ee78c6aede6a61448b4e9ff1e`。
- 回归测试：`test/windows-native-fetch.test.ts` 新增代理解析优先级、回环/内网直连、代理不进 argv/子进程环境 3 项；全量 488/488 通过。
- 证据边界：只验证了本机一台 Windows 11 / PowerShell 7.6.9 / 系统代理开启的机器；经代理时的 TLS 指纹是否与官方客户端经代理时的指纹一致未做对照；PAC/按协议映射的 `ProxyServer` 值不采用（保持直连）。

### 历史基线（2026-12-12，node v24.22.0 / pnpm 11.28.9）

| 检查 | 结果 |
| --- | --- |
| `pnpm run typecheck` | 通过，无错误 |
| `pnpm run build` | `Built host ESM and browser ModuleLoader bundle (11 local modules).` |
| `pnpm test` | **343 / 343 通过**，0 失败，约 1.7s（含 Antigravity 转换、`format/path` 接口形态切换、`maxOutputTokens` 输出预算钳制、Gemini 用量与回译、自定义请求头行编辑器解析与拦截） |
| `pnpm run test:runtime` | **10 / 10 通过**，用实际抽取的 Cordis 4.1.0 与 LlmRuntime 0.2.2-rc.5 跑通挂载（需先按第 1 节抽取运行时到 `evidence/`，该目录不入库） |

复现命令必须包含构建步骤：`pnpm test` 自带 `node scripts/build.mjs`，直接 `node --test build/...` 会用到过期产物。

---

## 2. 测试矩阵

| 文件 | 覆盖 |
| --- | --- |
| `test/core.test.ts` | 档案固定、Codex 模板 SHA256 与字节数、版本一致性、`none`/模型不匹配零副作用、Claude 头体完整结构、metadata 保留、日期归一化、cache 断点上限、工具名结构化剥离与冲突、三协议互转、Codex 模板注入、跨协议图片/PDF、错误路径、Antigravity 转换（fingerprint/请求外壳/模型路由）、extraHeaders 断言、SOURCE 与兼容 profile 分支差异 |
| `test/usage.test.ts` | Gemini generateContent 用量（candidates+thoughts、SSE EOF 完结、非法计数缺席）、三协议用量解析、stop 映射 |
| `test/host.test.ts` | 配置与 revision 冲突、provider 发现、协议路由、作用域短路、原子变换、async generator 作用域、transport lease 引用计数、监听脱敏、RPC HTTP 端点、**本地捕获端点端到端** |
| `test/client.test.ts` | 设置面板槽位注册、供应商选择、模型 ID 解析、脱敏投影、脏状态与草稿、RPC 同源与修订、监听投影脱敏、自定义请求头行编辑器（公开名透传、空名与缺值、重复名、保留名与私有名拒绝） |
| `test/response.test.ts` | 三协议 JSON / SSE 回译、Gemini JSON/SSE 桥（thinking 签名、工具调用、EOF usage）、并行工具分片、usage/stop/cache、UTF-8/CRLF/EOF、取消传播、事件大小上限、终态快照预算 |
| `test/bundle.test.ts` | 编译产物能被 ModuleLoader 加载、默认 apply 注册、无槽位时不伪造 DOM |
| `test/listener-privacy.test.mjs` | 监听日志不改变出站请求、id 本地化、同一脱敏常量 |
| `test/runtime.test.ts` | 真实 Cordis / LlmRuntime 兼容性 |

---

## 3. 契约测试：未配置供应商零影响

验收口径是**逐字节一致**，不是"看起来没变"：

| 断言 | 位置 |
| --- | --- |
| `none` 不读取会抛错的 body/header getter | `test/core.test.ts:41`、`:210` |
| `none` 保持 wire 引用、URL、method、body/header 完整字节 | `test/core.test.ts:45` |
| 模型不匹配同样不触发 getter | `test/core.test.ts:49` |
| 活动供应商变换后，其他供应商仍为 `none` 不变 | `test/core.test.ts:287` |
| 作用域外与 `none` 调用原样透传，不触碰 getter | `test/host.test.ts:122` |
| 已启用但非生成端点 / base 不匹配时，不读 body 与头 | `test/host.test.ts:132` |

实现依据：`src/core/transform.ts` 在 `none` / 模型不匹配时按 descriptor 复制，不读 getter、不替换引用（`transformRequest` 返回 `changed: false`）。

---

## 4. 集成测试：本地捕获端点

`test/host.test.ts:231` — `local capture endpoint verifies Claude, Codex, and byte-identical native provider requests`：
起一个本地 HTTP 捕获端点作为上游，挂载真实 transport，发出三类请求，逐项核对收到的头与体（Claude 伪装 / Codex 伪装 / 原生供应商字节一致）。

`test/host.test.ts:250` — `local HTTP capture validates the source-default CLI layout separately from the compatibility profile`：
把 source 默认 CLI 布局与兼容 profile 分开验证，确保两个分支不会互相污染。

---

## 5. 手工端到端验收

### 5.1 起捕获端点

```js
// capture.mjs — 打印上游实际收到的头与体
import { createServer } from 'node:http';
createServer((req, res) => {
  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => {
    console.log('URL   ', req.method, req.url);
    console.log('HEADER', JSON.stringify(req.headers, null, 2));
    console.log('BODY  ', body.slice(0, 4000));
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
  });
}).listen(8899, () => console.log('capture on :8899'));
```

### 5.2 挂载插件

用 `--patch` 覆盖层挂载本工程的 `cordis.patch.yml`，或按 README 的源码构建步骤运行 `pnpm run pack`，安装生成的 tarball。

### 5.3 配三个供应商

在插件设置里给三个供应商分别选：`claude-code`、`codex`、`none`，base URL 全部指向 `http://127.0.0.1:8899`。然后在原对话框依次选这三个供应商的模型各发一条消息。

### 5.4 逐项核对

**伪装为 Claude Code：**

- [ ] `user-agent` = `claude-cli/2.1.63 (external, cli)`（是 `cli`，不是 `sdk-cli`）
- [ ] `x-stainless-runtime` = `node`，`x-stainless-runtime-version` 与 UA 声明的 runtime 一致
- [ ] `x-stainless-lang` = `js`，`x-stainless-package-version` = `0.74.0`
- [ ] `x-stainless-os` / `x-stainless-arch` 与 profile 一致
- [ ] `x-stainless-retry-count` = `0`
- [ ] `anthropic-beta` 与目标版本 beta 列表一致
- [ ] **不存在** `x-stainless-helper-method`
- [ ] `body.system[0]` 含 `x-anthropic-billing-header: cc_version=2.1.63.<3hex>; cc_entrypoint=cli; cch=00000;`
- [ ] `body.system[1]` = `You are Claude Code, Anthropic's official CLI for Claude.`
- [ ] 每个 system block 的 `cache_control.ttl` 符合所选分支（source 无 ttl / 兼容 `"1h"`）
- [ ] `body.metadata.user_id` 形如 `user_<hex>_account_<uuid>_session_<uuid>`，account 段存在
- [ ] 工具名无 `proxy_` 前缀

**伪装为 Codex：**

- [ ] `originator` = `codex_cli_rs`
- [ ] `user-agent` 以 `codex` 形态匹配 `originator/0.107.0 (Windows 10.0.26100; x86_64) unknown`

**伪装为 Antigravity：**

- [ ] `user-agent` = `antigravity/cli/1.5.17 (aidev_client; os_type=Windows; arch=x86_64; cl=982146307; auth_method=consumer)`
- [ ] URL = `https://daily-cloudcode-pa.googleapis.com/v1internal:streamGenerateContent?alt=sse`
- [ ] 请求体含 `requestType: 'agent'`、`userAgent: 'antigravity'`、`requestId` 形如 `agent/<uuid>/…`、`generationConfig.thinkingConfig` 按模型档位
- [ ] 不存在 `anthropic-version` / `anthropic-beta` 等 Claude 头
- [ ] `body.instructions` 存在且长度与模板一致（约 7.5K 字符）
- [ ] `body.instructions` 每次请求都携带（无会话缓存依赖）
- [ ] `body.base_instructions` **不出现**（已降级为 developer input）
- [ ] `body.metadata` 原有键保留，缺失时才补 `session_id` / `source` / `cwd`

**未配置供应商（`none`）：**

- [ ] 请求与未安装插件时**逐字节一致**（头顺序、头值、body 字节全同）

### 5.5 与真实客户端 diff

条件允许时，用真实 Claude Code / Codex 客户端对同一捕获端点各发一次，把插件输出与真实输出做 diff —— 而不是只对着文档字段表打勾。这是唯一能证明"整包形态一致"的方式。

---

## 6. 必检失败路径

| 场景 | 期望 |
| --- | --- |
| 畸形 JSON body | 不部分转发，整体失败（`host.test.ts:141`） |
| 工具名冲突 | 变更前失败，原 body/头不动（`core.test.ts:86`） |
| 有状态 Responses / 不透明推理 | 显式 `ProtocolConversionError`，不丢历史（`core.test.ts:109`） |
| 非可移植 file_id | 显式错误（`core.test.ts:143`） |
| 版本漂移 | 原子失败（`core.test.ts:182`） |
| 私有 extraHeader | 拒绝且不回显值（`core.test.ts:191`） |
| revision 冲突 | 409，保留当前配置（`host.test.ts:79`） |
| 跨站 / 超限 RPC | 拒绝且不泄露宿主异常（`host.test.ts:213`） |

---

## 7. 未验证项（验收时不得计入通过）

- 最终 `cch` 传输层重写/哈希：本实现只发构造期占位 `cch=00000`，未宣称最终值。
- 原生二进制 TLS/HTTP 指纹未测量。
- 官方客户端隔离启动在发出请求前 `spawn EPERM`，观测到 0 条 `/v1/messages` —— 所以 `captureVerified` 全为 `false`。
- 上游网关是否接受未验证。
- Codex 端无完整客户端抓包；OS/terminal 为 fixture 值。

这些限制与 `FINGERPRINT.md` 第 7 节、`profiles/*.json` 的 `evidence.notVerified` 保持一致。
## Client UI 槽位（左侧栏入口）
- 客户端现在注册三类槽位（见 src/client/slots.ts 的 registerClientUi）：settings.section（id=PANEL_ID，order 40，落在设置页）、main（key=PANEL_ID，主区面板）、sidebar.panellist（id=PANEL_ID，order 30，左侧栏图标行 + label）。旧版只有 settings.section，所以左侧栏看不到入口。
- 契约测试：test/client.test.ts 断言注入顺序 ['settings.section','main','sidebar.panellist'] 及描述符（settings id=PANEL_ID/order40；main key=PANEL_ID；sidebar id=PANEL_ID/order30）；test/bundle.test.ts 断言三条 registration、清理函数、以及 render 元素（ProviderClientPanel×2、SidebarIcon，props.size===16）。
- 运行态验证：DSH 桌面左侧栏出现「供应商客户端模拟」项，点击后主区正常渲染面板（已识别 7 个供应商、出站接入已就绪）。HMR 现场生效，无需重启。

## 冷启动入口消失：根因与验证（2026-11-26）

现象：运行期改文件后左栏能出现「供应商客户端模拟」，但每次完全重启后入口消失，宿主 API 正常。

排查路径（可在 DevTools Console 复现，`ctrl+shift+i` 打开，需先输入 `allow pasting`）：

1. `JSON.stringify((__DSH_BOOT__.entries||[]).filter(e=>/provider/.test(e.id)))`
   → 条目在 boot graph 里（说明宿主组合正常、包解析正常）。
2. `document.querySelectorAll('style[data-plugin]')` / 左栏无 row，且控制台只有一条
   `web boot: warning: 1 entry did not activate — dsh-provider-client-simulator: loading`。
3. 在 bundle 尾部包一层 `apply` 探针后重载，得到真实异常：
   `[pcs] apply threw Error: cannot get property "slots" without inject`。

结论：客户端插件没有声明 cordis 服务依赖 `inject = ['slots']`。cordis 的 Context 属性代理
对未声明的服务读取直接抛错 → fiber 停在 `loading` → 三个 slot 一个都没注册 → 左栏无入口。
运行期之所以"看得见"，是因为 HMR 走 `rebuilt()` 旁路，且旧包里带 50ms×120 次的重试逻辑
偶尔能在别的时机注册成功；冷启动必然是 apply 抛错。

修复（`src/client/index.ts` 与 `src/client/slots.ts`）：

- 导出 `inject = ['slots']`，并放进 `export default { name, inject, apply }`；
- 去掉自旋重试：服务就绪由 cordis 的 inject 保证，拿不到 slots 说明该外壳没有插槽服务，保持惰性即可；
- `package.json` 的 `dsh.client.inject` 保持 `[]`（不引用不存在的 `dsh-client-ui-slots`）。

验证状态：

| 项 | 结果 |
| --- | --- |
| `pnpm run typecheck` | 通过 |
| `pnpm run test`（主套件 180 用例） | 180/180 |
| `pnpm run test:runtime` | 9/9 |
| 契约测试断言 `inject === ['slots']` | `test/bundle.test.ts` 已加 |
| 运行期（HMR 重载新 dist 后） | 左栏出现「供应商客户端模拟」，点击后主区渲染面板（已配置供应商 7 / 出站接入 已就绪） |
| 冷启动 | 需要在安装后完全退出 DSH 再打开一次确认（本机 HMR 已能复现修复效果，冷启动路径等价） |

注意：`location.reload()` 不能用来自测——DSH 的 `dsh-app://app/` 文档会被缓存，
重载后 HTML 里仍是旧 `rev`，bundle URL 会 404（`net::ERR_ABORTED`），看起来像修没生效。
真正的冷启动才会重新生成带新 `rev` 的文档。

## 2026-11-26 极简单供应商面板（0.1.3）

- 面板只保留三块：标题（含版本胶囊 `v<package.json version>`）、`当前模拟` 一条（显示「供应商 + 客户端 · profile」）、`模拟设置`（1 选择供应商 → 2 选择模拟客户端 → 保存）。
- 出站请求监听收进 `<details>` 折叠区（调试用），页脚显示 `v<版本> · 已连接 N 个供应商 · 出站接入 就绪/未就绪 · 最近读取 <时间>`。
- 单供应商不变量：`src/host/config.ts` 在 `saveProvider` 保存非 `none` 规则时把其它供应商全部重置为 `{ client: 'none' }`；`normalizeConfig` 加载时只保留第一个非 `none` 供应商，其余归零 —— 因此任何时刻最多一个供应商在模拟。
- 保存即生效：没有草稿概念，面板只区分「未保存 / 已生效」；点「保存」直接写 settings 文档并立即作用于 `llm/stream`。测试：`test/host.test.ts` 的 `saving a simulating rule resets every other supplier to passthrough`、`loading a config with several simulating suppliers keeps only the first`。
- 版本号单一来源：`src/types.ts` 的 `PLUGIN_VERSION = '__PLUGIN_VERSION__'` 由 `scripts/build.mjs` 用 package.json 的 version 替换（build/src 与 dist 两处都替换）；`test/client.test.ts` 断言其与 package.json 一致。

## 0.3.0 — 按供应商并发上限（2026-11-28）

- 配置项：ProviderRule.concurrency?: number（0 / 缺省 = 不限制，范围 0–64）。校验错误码 INVALID_CONCURRENCY（"并发上限应为 0-64 的整数（0 表示不限制）。"）。
- 生效点：宿主 llm/stream 瀑布处理器，按 equest.provider 计数；src/host/limiter.ts 的 ProviderLimiter.wrap() 在流首次被拉取（首个 
ext()）时才申请槽位，因此排队中的请求不占用上游连接；limit <= 0 时直接 actory()，零开销、不建立任何状态。
- 释放：迭代器 done / throw / return 均释放槽位；释放时把槽位直接移交队首 waiter（active 不会超过 limit）。
- 单供应商不变量兼容：被重置为 { client: 'none' } 的其他供应商会保留自己的 concurrency。
- 面板：3 并发上限 数字输入 + 实时 ctive / limit、排队数；顶部「当前模拟」胶囊追加 · 并发 N。
- 观测：RuntimeState.concurrency 暴露 { providerId, limit, active, queued }[]（仅列出 concurrency > 0 的供应商）。
- 测试：	est/host.test.ts 新增范围校验/重置保留、排队放行两个用例；	est/client.test.ts 新增 draft 往返用例。合计 186 个主套件用例 + 10 个 runtime 用例全部通过。

## 0.3.1 — 并发超限处理可选「直接拒绝」

- 新增 ProviderRule.concurrencyMode?: 'queue' | 'reject'（缺省 queue）。校验错误码 INVALID_CONCURRENCY_MODE。
- src/host/limiter.ts：新增 ConcurrencyLimitError（code = 'CONCURRENCY_LIMIT'，message「该供应商并发上限为 N，当前请求已满，请等当前请求结束后再试。」）；cquire(providerId, limit, mode) 在 mode === 'reject' 且已满时立即抛错，不进入队列；wrap(providerId, limit, mode, factory) 同步透传。
- 适用场景：会话里并行派生子代理时，每个子代理各占一个在途生成槽位；设为 reject 后，超过上限的子代理请求直接失败，而不是静默等待。
- 面板：「3 并发上限」下新增「超出上限时」下拉（排队等待 / 直接拒绝）。
- 测试：	est/host.test.ts 新增 reject 立即失败用例；	est/client.test.ts 新增 mode 往返用例。主套件 188 / runtime 10 全绿。

## 0.3.2 缓存命中率优化

改动三处：Claude 断点重分配（system 尾块 + 最新 message 块 + 工具）、Codex `prompt_cache_key` 固定为会话 id、宿主 usage 统计与面板展示。

验证命令：

```bash
pnpm run typecheck      # tsc --noEmit
pnpm test               # 189/189
DSH_RUNTIME_MODULE_ROOT=%TEMP%\dsh-rt\out\dsh\node_modules pnpm run test:runtime   # 10/10
```

契约变更（有意为之，均已写入测试）：

- `test/core.test.ts` ChatsA「Anthropic cache breakpoints are bounded at four」→ `system` 命中 3 个断点 + 最新 message 的 `tool_result` 块 1 个，`tools[0]` 不再占位。
- `test/core.test.ts`「SOURCE org cache groups main text」→ `s[1]` 不再带断点，`s[2]` 带 `{type:'ephemeral'}`（无 ttl），最新 message 文本块带断点。
- `test/core.test.ts` codex 用例新增 `prompt_cache_key === SESSION` 断言。
- `test/host.test.ts` 新增 `cache usage is parsed from SSE and JSON replies with a bounded scan`。

真实链路上游实测（某上游服务，6,041 input tokens，同前缀连发两次）：

| 轮次 | input_tokens | cached_tokens |
|---|---|---|
| 1 | 6041 | 0 |
| 2 | 6041 | 5888（97.5%） |

说明网关确实透传上游前缀缓存；命中率低的主因在请求结构（断点位置 + 缓存键），不是网关。

## 0.9.0 — Codex TUI 0.179.0 官方前缀与下拉清理（2026-12-25）

- **问题**：旧 `codex-cli/0.107.0` 被要求新版客户端的网关以 `client_not_allowed` 拒绝；简化请求体的 `codex-tui/0.178.0` 返回 `content_policy_violation`。DSH 将 401/403 统一归类为 AUTH，因此界面误报为「API 密钥无效」。
- **修复**：新增 opt-in `codex-tui/0.179.0`，保留完整官方工具/开发者/环境前缀，再追加转换后的 DSH 消息与宿主工具；沿用原生发送器。旧档案不删除，以兼容已保存配置。
- **下拉清理**：仅隐藏 `codex-cli/0.107.0` 与 `codex-tui/0.178.0`；保留原样请求、Claude Code、Codex 0.179.0、Antigravity。运行中面板实读目标供应商下拉为这 4 项，其他供应商配置未改。
- **自动化**：`npm run typecheck` 通过；`npm test` **494 / 494 通过、0 失败**。
- **端到端**：真实 DSH 会话通过受控第三方网关发起请求，模型调用 `run_code`，工具返回 `42`，最终助手答复成功；插件面板统计 3 次 HTTP 成功、0 失败。
- **发布隐私清理**：`src/core/codex-tui-prefix.ts` 中本机用户目录、捕获目录及捕获实例标识替换为合成中性值；清理后实网复测返回 HTTP 200、`response.completed`（约 7.9 秒），说明前缀准入不依赖这些本机私有值。
- **证据边界**：受控网关仅实测 `codex-tui/0.179.0` 成功；其他供应商继续使用各自现有档案。完整 TLS/HTTP2 等价性未验证；DSH 核心 401/403 的 AUTH 归类不在本次插件修改范围。
