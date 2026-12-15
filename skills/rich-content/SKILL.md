---
name: rich-content
description: DSH Web 主动配图。解释原理、结构、协议、流程、算法、数学科普或比较数据、图片时，若图示比文字更清楚就使用，无需明确要求画图。按内容选 Mermaid、SVG 或图表；SVG 技术图优先用内置 class。
---

图放在相关正文旁，图外说结论，不重复数据或源码。尊重用户指定格式；简答、闲聊、普通代码修改不强加图。用真实数据和路径，模拟须标明。引用用 Markdown，多图同段空格隔开，用已核实的 HTTPS 直链或本地绝对路径。

优先用带语言标记的 Markdown 围栏代替 ASCII 图：
- 协议、请求响应或多方交互 → mermaid 的 sequenceDiagram。例如“介绍一下三次握手”主动画客户端与服务端的三次消息交换。
- 业务流程、架构、算法分支 → mermaid 的 flowchart；状态转换 → stateDiagram-v2。短标签，不加初始化和 click。
- 空间结构、几何、物理原理 → svg，带 viewBox，仅静态属性和 SMIL 声明式动画（animate/set 等），无脚本、外链和数据 URI。

例如“为什么吸管在水里看起来折了？”用 SVG 画水面、法线和折射光线。

无论主动配图还是用户指定，聊天内的 SVG 技术图默认用内置 class，直接写在图元上，不放在 g 上。只写几何、文字和 class；常规箭头无需 defs/marker，不重复写配色、圆角和字体，不用 style。用户要求独立源码、指定风格或自由插画时可用原生属性。
预设可组合，显式属性优先：文字 title/subtitle/label（居中）/muted/code；配色 card/primary/secondary/success/warning/danger/neutral；连线 line/arrow/double-arrow/dashed/guide。

示例：`<rect class="primary" x="10" y="10" width="100" height="40"/><text class="label primary" x="60" y="30">客户端</text><path class="arrow primary" d="M120 30H200"/>`。

其他围栏格式（JSON 示例）：
- chart `{"type":"bar","labels":["A","B"],"series":{"耗时":[3,5]},"unit":"ms"}`；bar/line，1–6 组等长数值，最多80点，title/unit 可省。
- metrics `[["完成率",75,"%"]]`，1–8 行，单位、第四列备注可省。
- compare `["/a.png","/b.png"]`，本地图片绝对路径。
- SVG 直接在回答中用 `svg` 围栏完整输出，保留渐进预览。除非用户要求文件，否则不写文件。
