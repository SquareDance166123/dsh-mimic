# ANTIGRAVITY 0.7.0 设计书 — 为 dsh-mimic 增加 Google Antigravity/agy 伪装

> 用户目标（m02135/m02166）：客户端伪装插件升级，可伪装成谷歌 Antigravity（本机已装 agy 1.5.17 作参考）。
> 侦查证据来源：本机 agy.exe 1.5.17 strings 取证、npm 参考包 pi-antigravity 0.16.0 与 opencode-antigravity-auth 2.1.2 源码（.tmp/piag、.tmp/ocag）、插件 0.6.0 现有源码。

## 1. 目标与边界

- 新增 ClientKind 'antigravity'（跟随 agy CLI 的 Gemini 线），WireProtocol 增 'gemini-generate-content'（v1internal streamGenerateContent）。
- 同时允许现有 claude-code/codex 伪装不受影响；antigravity 与二者互斥（一个提供商标记一种客户端）。
- 模型目录：以 agy 1.5.17 二进制 strings 提取的模型名（gemini-2.5*/3*/3.1*/3.5-flash/4-argon/4-hydrogen、claude-opus-4*/5-5、claude-sonnet-4*/5-5、gpt-oss-120b 等）为静态超集，用户可配 modelIds 过滤。
- 认证头：Authorization: Bearer <token> 由用户在上游供应商填入；插件只负责在 wire 层仿 agy 的 UA/头/端点形态与请求体结构。

## 2. 类型与常量（src/types.ts）

```ts
ClientKind = 'none' | 'claude-code' | 'codex' | 'antigravity';
WireProtocol = 'anthropic-messages' | 'openai-responses' | 'openai-chat-completions' | 'gemini-generate-content';
// ProfileOverrides 增：
//   os?: string; arch?: string; cl?: string;            // UA 段 (os_type/arch/cl=)
//   thinking?: string;                                   // ThinkingEffort: off/minimal/low/medium/high/xhigh
//   projectId?: string;                                  // 显式 project；缺省 stableProjectId 派生
//   xClient?: string;                                    // X-Goog-Api-Client / Client-Metadata 模板覆盖
//   aim?: string;                                        // model_enum 兜底（非 model id）
```

## 3. 新 Profile 定义（src/core/profiles.ts，仿 CODEX 块）

- id: 'antigravity/cli/1.5.17'，client:'antigravity'，version:'1.5.17'，label:'Antigravity CLI'，evidence 文件 profiles/antigravity-1.5.17.md（含 agy.exe strings 端点/头部取证记录与 npm 包对照）。
- UA 模板（piag DEFAULT_USER_AGENT 1.5.5 形态 + agy 1.5.17 版本）：
  antigravity/cli/1.5.17 (aidev_client; os_type=Windows; arch=x86_64; cl=982146307; auth_method=consumer)
  os_type/arch 由 overrides.os/arch 覆盖，cl 由 overrides.cl 覆盖。
- 端点：DEFAULT_BASE_URL 'https://daily-cloudcode-pa.googleapis.com'（ENDPOINT_FALLBACKS 同 piag：[daily, 'https://cloudcode-pa.googleapis.com']）。
- 路径：/v1internal:streamGenerateContent?alt=sse；响应 usage 三计数 promptTokenCount/candidatesTokenCount/totalTokenCount（candidates 含 thoughtsTokenCount 计 output）。
- projectId 派生：explicit overrides.projectId → env ANTIGRAVITY_PROJECT_ID → stableProjectId('antigravity-default')（SHA1('antigravity:'+seed) 前16字节 UUIDv5，复用 transform.ts uuid() 同款算法）。

## 4. 请求变换（src/core/gemini.ts 新文件，参考 piag stream.ts convertMessages/buildRequest）

输入：antigravity 分支的 WireRequest（body 为原供应商请求 JSON，可能是 anthropic/chat/responses 之一）。
输出：AntigravityGenerateRequest（JSON body）：
```jsonc
{
  "project": "<projectId>",
  "model": "<runtime model>",
  "request": {
    "contents": [ { "role": "user"|"model", "parts": [...] } ],
    "systemInstruction": { "role": "user", "parts": [ { "text": "..." } ] },   // 可选；过长时 inline 折进首轮
    "generationConfig": { "temperature": n, "thinkingConfig": {...}, "maxOutputTokens": n },
    "tools": [ { "functionDeclarations": [...] } ],                            // 可选
    "toolConfig": { "functionCallingConfig": { "mode": "AUTO"|"NONE"|"ANY" } }, // 可选
    "sessionId": "<int64>",
    "labels": { "last_step_index": "n", "request_id": "<trajectory>-<idx>", "trajectory_id": "<uuid>", "used_claude": "false", "used_non_gemini_model": "false" }
  },
  "requestType": "agent",
  "userAgent": "antigravity",
  "requestId": "agent/<uuid>/<ts>/<trajectory>/<step>"
}
```
- role/part 规则：user→text（去 <skill> 块）/image inlineData；assistant→text / thinking {thought:true,text,thoughtSignature?} / functionCall {name,args,id?}；工具结果（tool_use→functionResponse）必须紧跟。
- 工具 id：仅 claude-*/gpt-oss-* 线需要（toolCallIdNeeded）；thoughtSignature 合法性校验 base64 4 倍数；gemini-3+ 模型 requiresSig；签名无效则丢弃工具调用。
- thinkingConfig 依模型族（piag getThinkingConfig 表）：claude→{includeThoughts,thinkingBudget:1024}、gpt-oss→8192、gemini-3.5-flash→1k/4k/10k、gemini-3.1-pro→1001/10001、argon/gemini-4→off 时 undefined、high/xhigh→-1（不限）、medium→4000、其余→1000；off→{false,0}。
- maxOutputTokens 兜底（piag getMaxOutputTokens）：claude-5→128000、claude→64000、gpt-oss→32768、gemini-4-neon/hydrogen→262144、gemini-3.1-pro/agent→65535、gemini→65536、else 8192。
- 系统指令：原供应商 system/instructions/identity 组装；长度超 126 部分或 shouldInlineSystem→inlineSystemInstruction 折进首轮，否则 wire-native。
- requestId 内 step=Math.max(1,contents.length)；request_id labels=<trajectoryId>-<requestIndex>。
- URL/headers：完整替换为 gemini 线 endpoint 形态：`${endpoint}/v1internal:streamGenerateContent?alt=sse`（endpoint 默认 daily-cloudcode-pa，fallback 链同 piag）；header 集合模拟 agy：Authorization 保留上游、Content-Type: application/json、User-Agent 模板、可选 X-Goog-Api-Client / Client-Metadata（GEMINI_CLI_HEADERS 形态）、X-Goog-Request-Reason: aicode（可选）。
- 参考文件：.tmp/piag/package/src/stream/stream.ts:1113 buildRequest；:300-600 convertMessages；:961 convertTools；models/models.ts:648 getThinkingConfig、:621 getModelEnum；utils/util.ts:63 stableUuid、:85 toInt64SessionId、:172 antigravityRequestEnvelope；types/types.ts GeminiContent/GeminiPart/GeminiGenerateRequest 形状。

## 5. 响应桥（src/host/response.ts 增 gemini 源）

- SourceEvents 增 'gemini-generate-content' 分支：逐行 SSE data; 跳过 [DONE]；JSON chunk.error→error 事件；模型/响应 id 取 response.modelVersion/responseId 或顶层；candidates[0].content.parts[]：text 且有 thought===true→thinking 块（带 signature），否则 text 块；functionCall→tool 块（sanitizeToolCallId）；candidate.finishReason→stop（STOP→stop、MAX_TOKENS→length、其余→error）+ 有 toolCall→toolUse；usageMetadata→usage 事件（promptTokenCount→input、cachedContentTokenCount→cached、candidatesTokenCount+thoughtsTokenCount→output、totalTokenCount→total）。
- TargetEvents/start/delta/end 无需改：错误帧/结束帧按各目标协议（anthropic/chat/responses）既有 emit 逻辑走。
- usage.ts：readUsage 增 gemini 分支（promptTokenCount 等映射）；usagePaths 增 sse gemini→['usageMetadata']、json→['usage']。
- transport.ts detectProtocol 增 /streamGenerateContent 路径识别 → 'gemini-generate-content'。

## 6. host/config.ts 与 overrides.ts

- validateRule client 白名单增 'antigravity'；profile 匹配 listProfiles 同 client。
- IDENTITY_HEADER 增 x-goog-[a-z-]+、client-metadata、x-goog-api-client；PRIVATE_HEADER 不变（Authorization/token 仍禁入 extraHeaders）。
- validateProfileOverrides：ANTI 专属 overrides 集合 {os,arch,cl,thinking,projectId,xClient,aim}（COMMON 之外），长度/选项校验。
- client/model.ts EDITABLE_OVERRIDE_KEYS / TEXT_OVERRIDES 相应扩充。

## 7. 前端（src/client）

- CLIENTS 数组增 { id:'antigravity', label:'Antigravity', short:'A', description:'Google Gemini generateContent' }；clientLabel 自动生效。
- 供应商行：伪装客户端下拉出现 Antigravity；profile 选择出现 'antigravity/cli/1.5.17'；并发/模型列表逻辑复用。
- hero 徽标：沿用 44px 面具 logo（brand.ts）；新增 Antigravity 品牌色徽标（蓝/青，如 #4285F4 系）仅作视觉区分。

## 8. 测试与文档

- test/core.test.ts 增：UA 模板成形（含 os/arch/cl 覆盖）、projectId 派生稳定性、antigravity 请求体组装（systemInstruction inline 分支）、SSE 解析（text/thinking/functionCall/usage/finishReason）、读回 usage 三计数。
- FINGERPRINT.md 增 antigravity 区块（版本源 profiles.ts、UA 生成点、端点/路径常量位置、成组修改清单）。
- docs/ANTIGRAVITY_0.7.0_DESIGN.md（本文）；README 0.7.0 更新说明。
- package.json version 0.7.0；pnpm test / pnpm exec tsc --noEmit 全绿后发包。

## 9. 里程碑（估算）

M1 类型+Profile+overrides/config 白名单（types.ts/profiles.ts/overrides.ts/config.ts/model.ts）→ 单测
M2 core/gemini.ts 请求变换（含 SSE 组装、sessionId/labels/requestId）→ 单测
M3 response.ts/usage.ts/transport.ts gemini 源 + 桥 → 单测
M4 前端 CLIENTS/表单/徽标 + FINGERPRINT.md/README + 0.7.0 版本 → 全量回归
M5 打包/发布（git tag v0.7.0 + Release 资产，参照 0.6.0 发布流程）