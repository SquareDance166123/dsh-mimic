# 客户端模拟 · DSH Mimic 品牌资源

0.6.0 起，DSH Mimic 的标志从字母 **M** 改为一张**拟态面具**（domino mask）：插件让请求"戴上" Codex、Claude Code 等官方客户端的协议身份再发出，面具表达的就是"切换身份"。面具上沿保留了旧 M 标的节奏：两侧翼尖是两个峰，鼻梁处下凹成谷。图形为原创几何绘制，未使用 Claude、Codex、DSH 或浏览器隐身模式的现成标志。

![DSH Mimic 彩色标志](../assets/logo.svg)

## 资源

| 资源 | 用途 |
| --- | --- |
| [logo.svg](../assets/logo.svg) | 64×64 彩色方形图标：品牌青绿渐变圆角底 + 白色面具；用于面板标题（44px，窄容器 38px）和插件元信息。 |
| [logo-monochrome.svg](../assets/logo-monochrome.svg) | 无底 `currentColor` 单色标志；用于侧栏（16–24px，CSS mask）、紧凑按钮和深浅主题。 |
| [brand.ts](../src/client/brand.ts) | 导出 `LOGO_DATA_URI` 与 `MONO_LOGO_DATA_URI` 两个字符串；UTF-8 SVG 经 `encodeURIComponent` 编码，无资源请求、DOM 或 Node 依赖。 |

图形与宿主现有标题文字组合使用，不另附字标。`brand.ts` 中的两段 SVG 必须与两个资源文件逐字节相同（LF 换行），改动时三处同步。

## 几何

- 画布 `viewBox="0 0 32 32"`。单色版只有一条 `fill-rule="evenodd"` 填充路径：外轮廓加两个椭圆眼孔（镂空）。没有描边、透明度或渐变，CSS mask 下完全靠形状识别。
- 外轮廓以 `x=16` 左右对称，包围盒 `(2.72, 7.16)`–`(29.28, 25.00)`，垂直居中；16px 下约 13.3×8.9px。上沿谷点 `(16, 11.5)`，翼尖约 `(3.1, 7.2)` / `(28.9, 7.2)`，下沿鼻梁凹口顶点 `(16, 21.2)`。
- 眼孔为 `rx 3.7`、`ry 2.8` 的椭圆，中心 `(10.6, 16.3)` / `(21.4, 16.3)`，外眼角上扬 15°。
- 最细处：眼孔外侧壁 3.48 单位，两眼之间的鼻梁 3.45 单位，即 16px 下 **1.74px / 1.72px**，不低于 1.6px；16px 栅格化后两个眼孔保持完全镂空（中心像素 alpha 0）。
- 彩色版把同一面具以 `(16,16)` 为中心缩放 0.8 后放在 rx `8` 的圆角方底上，四周留白约 5.4 单位；单色版不缩放，以填满侧栏图标格。两版眼孔和凹口比例相同。

## 颜色

| 颜色 | 值 | 角色 |
| --- | --- | --- |
| 青绿（亮） | `#17A396` | 底板对角线性渐变起点（左上）。 |
| 青绿（深） | `#0B6A62` | 底板渐变终点（右下）；渐变中段接近面板品牌色 `#0f8177`。 |
| 白 | `#FFFFFF` | 面具；以不透明度 `.18` 做 1 单位内描边，在暗色背景上勾出底板边界。 |
| 继承文字色 | `currentColor` | 单色版唯一颜色，由使用位置的宿主主题决定。 |

对比度（WCAG 相对亮度）：白色面具与底板 3.13:1（浅端）至 6.46:1（深端），满足图形 3:1；底板最浅/最深端与 DSH 背景 `#ffffff` 3.13:1、`#f5f8f9` 2.93:1、`#18272e` 2.38:1、`#0e1418` 2.87:1。0.5.x 的浅薄荷底与白色面板之间几乎没有边界，新底板在亮暗背景上都有明确轮廓。渐变 id 为 `dsh-mimic-tile`；SVG 经 `<img>` 或 data URI 使用时是独立文档，不会与页面 id 冲突。

## 接入

彩色资源直接用于图片元素；旁边已有文字名称时（如面板标题），将图片视为装饰元素（`alt=""`）。独立使用时提供 `alt="DSH Mimic"`。

```ts
import { LOGO_DATA_URI, MONO_LOGO_DATA_URI } from './brand.js';

const headerImage = { src: LOGO_DATA_URI, width: 44, height: 44, alt: '' };
```

`<img>` 内的 SVG 是独立文档，其 `currentColor` 不继承图片父元素的 `color`。侧栏应把单色 URI 用作 **CSS mask**，并由 `backgroundColor: 'currentColor'` 继承宿主的文字色（选中态即品牌色）。以下样式适用于 React；图标旁已有标题时给承载元素设置 `aria-hidden`。

```ts
const sidebarMarkStyle = {
  display: 'inline-block',
  width: 16,
  height: 16,
  flexShrink: 0,
  backgroundColor: 'currentColor',
  maskImage: `url("${MONO_LOGO_DATA_URI}")`,
  maskPosition: 'center',
  maskSize: 'contain',
  maskRepeat: 'no-repeat',
  WebkitMaskImage: `url("${MONO_LOGO_DATA_URI}")`,
  WebkitMaskPosition: 'center',
  WebkitMaskSize: 'contain',
  WebkitMaskRepeat: 'no-repeat',
};
```

也可以直接内联单色 SVG，由外层文字色控制填充。保持正方形比例；留白已包含在画布内，无需额外描边或阴影。面具是填充图形，16px 时的视觉重量与 2px 线宽的线性图标相当，最小推荐显示尺寸为 16px。

## 交付约束与核对

资源为纯 SVG 几何：无外链、嵌入图片、字体、脚本、样式、滤镜、变换或第三方图形素材。彩色版只用上表的三种固定色；单色版只有一条 `currentColor` 路径。

核对脚本（先 `pnpm build`，在 `dsh-mimic/` 下运行）：

```sh
node evidence/brand-20261201/check-brand.mjs
```

它检查：两个资源文件为 LF 文本；`brand.ts` 的模板字符串与文件逐字节相同且不含转义或插值；`build/src/client/brand.js` 的两个 URI 解码后与文件相同，且模块只导出这两个名字；元素/属性白名单；单色版只含 `currentColor`、无透明度/渐变/描边；最细壁厚 ≥ 3.2 单位；16px 栅格化后眼孔镂空、壁面实心；白色面具与底板、底板与四种 DSH 背景的对比度。2026-12-01 结果 29/29 通过；彩色与单色 URI 长度分别为 1467、751 字符。

对比稿与渲染预览见 `evidence/brand-20261201/`：`contact-sheet.html`（由 `make-sheet.mjs` 生成：0.5.4 基线、三个方向与直接读取资源文件的最终交付行 × 16/20/24/32/46/64px × 四种 DSH 亮/暗背景，彩色 `<img>` 与单色 CSS mask）、`directions-round2.png`（方向对比，彩色版面具尚未缩放）、`final-icon.png`（0.5.4 与新标志对照，含 16px 8 倍像素放大）。浏览器截图由 `round-01.mjs`（ego-browser）生成到 `shots/`。

## 历史

- 0.5.x：两段 4 单位圆头描边组成的字母 M（Teal `#0D9488` 主轨 + 深蓝 `#17324D` 目标轨，浅薄荷底 `#E8F6F3`）。0.6.0 替换的原因：浅底在白色面板上缺少边界；M 字标与"身份切换"的含义关联弱；单色版在侧栏里和其他字母图标区分度低。
