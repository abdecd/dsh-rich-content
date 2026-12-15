<div align="center">

# DSH Rich Content

**让 DSH Web 的回答图文并茂。**

DSH Web 插件：把聊天里的 Mermaid、SVG、图表等代码块，渲染成可以直接查看和交互的图。

[![License: MIT](https://img.shields.io/badge/license-MIT-0d9488?style=flat-square)](LICENSE)
![Tested with DSH Web](https://img.shields.io/badge/DSH_Web-0.3.0--rc.1-3563e9?style=flat-square)
[![Mermaid 11](https://img.shields.io/badge/Mermaid-11-8b5cf6?style=flat-square)](https://mermaid.js.org/)

[安装](#安装) · [用法](#用法) · [支持格式](#支持格式) · [开发](#开发)

</div>

![左侧是 TCP 三次握手时序图，右侧是两周骑行里程对比柱状图](docs/screenshots/cover.png)

- **流式渲染**：Mermaid 和 SVG 随回答逐步绘制；语法暂时不完整时，保留上一张可用的图。
- **不只是看图**：图表可以切换系列、查看数据表；SVG 可以放大、切换样式、查看源码并下载。
- **自带统一风格**：SVG 图元加上 `class`，自动获得配色、圆角和箭头。
- **长图不反复占上下文**：回答完成后，后续发给模型的历史可用简短说明替代完整 SVG；界面和日志保留原文。

## 安装

**环境要求**：DSH Web `0.3.0-rc.1`、DSH CLI（底层使用 pnpm）、Node.js。从 GitHub 安装不需要本地编译。

先选一种方式安装插件。

### 方式一：从 GitHub 安装（推荐）

不需要修改源码时直接安装：

```sh
dsh plugin --profile web add github:abdecd/dsh-rich-content
```

### 方式二：本地克隆与开发安装

```sh
git clone https://github.com/abdecd/dsh-rich-content.git
cd dsh-rich-content
pnpm install
pnpm build
dsh plugin --profile web add link:.
```

`link:.` 是本地链接安装，请保留项目目录。修改源码后重新 `pnpm build`，并完整重启 DSH Web。

### 安装配套 Skill（必需）

插件负责渲染，助手是否主动配图由配套 [Skill](skills/rich-content/SKILL.md) 决定，需要与插件一起安装到 DSH 的 Skill 目录。

下面以用户级目录为例，实际路径取决于 DSH 配置；也可以放到项目 `.agents/skills` 或通过 Skill 管理器安装：

```sh
mkdir -p ~/.agents/skills
ln -s ~/.dsh/profiles/web/node_modules/dsh-rich-content/skills/rich-content ~/.agents/skills/rich-content
```

若目标位置已有同名 Skill，先确认是否指向旧路径。使用 `link:.` 安装时，软链接指向的 Skill 会随源码更新。

### 启动并验证

```sh
dsh web
```

新建会话并发送：

> 用 Mermaid 时序图解释 TCP 三次握手，并标出两端的状态变化。

回答完成后出现时序图即安装成功。如果只看到代码块或助手没有配图，见[常见问题](#常见问题)。

> [!IMPORTANT]
> 首次安装按上面的步骤重启即可。升级或卸载前请先停止 DSH Web，不要在活跃会话中热替换插件；否则已有会话可能报错 `session message projection "turn/end" was removed or replaced`，此时需要完整重启宿主并重新打开原会话，仅刷新浏览器无效。

### 卸载

先停止 DSH Web，然后执行：

```sh
dsh plugin --profile web remove dsh-rich-content
```

如果安装过 Skill，删除对应的软链接（例如 `~/.agents/skills/rich-content`）。完成后重新启动 DSH Web。

## 用法

直接用自然语言提需求：

- 「用图讲讲 TCP 三次握手。」
- 「为什么吸管在水里看起来折了？」
- 「把这两周的骑行里程画成柱状图对比一下。」
- 「对比这两张图片：`/path/before.png` 和 `/path/after.png`。」

需要精确控制格式时，也可以在提示里指定 `mermaid`、`svg` 或 `chart` 代码块。

## 支持格式

| 格式      | 适合展示                             | 可以做什么                       |
| --------- | ------------------------------------ | -------------------------------- |
| `mermaid` | 时序图、流程图、状态图               | 流式绘制、展开查看               |
| `svg`     | 结构、几何、光路、自由插图           | 放大、源码、复制、下载、内置样式、SMIL 动画 |
| `chart`   | 柱状图、折线图、趋势对比             | 切换系列、数据表、源码           |
| `metrics` | 关键数字、指标卡                     | 源码                             |
| `compare` | 两张本地图片前后对比                 | 拖动分界线                       |
| `gallery` | 图片集；可点击搜索 Wikimedia Commons | 查看大图、方向键切换             |
| `sources` | 参考资料链接卡片                     | 打开来源                         |

HTML 代码块当前保持 DSH 原生显示，不执行预览脚本。

各格式的完整语法、字段限制和 SVG 内置 `class` 说明见 [Skill 文档](skills/rich-content/SKILL.md)。

## 安全边界

- Mermaid 随插件本地打包，运行时不访问 CDN。
- SVG 经过白名单过滤，不执行脚本、外部资源或用户 CSS；支持 SMIL 声明式动画（`animate`、`set`、`animateTransform`、`animateMotion`），动画目标不允许指向链接、样式或事件属性。下载的是展开内置样式后的 SVG。
- `html` 和 `html-preview` 预览当前关闭，由 DSH 原生展示，不执行脚本。
- `compare` 使用 DSH 的文件访问权限读取本地图片；`gallery` 仅在点击后请求 Wikimedia Commons。
- 上下文优化缩短的是模型输入，不是安全审计或脱敏工具。

## 开发

源码在 `src/`，执行 `pnpm build` 生成 `client.js`，请勿直接修改构建产物。

```sh
pnpm test
# Chrome 不在默认路径时：
CHROME=/path/to/chrome pnpm test
```

测试覆盖组件渲染、流式更新、SVG 过滤、上下文投影和真实 SessionStore 恢复。浏览器测试通过 Playwright 启动独立 Chrome，使用模拟插槽，不连接日常使用的浏览器；真实登录会话建议再手动验证一次。更多说明见 [CONTEXT.md](CONTEXT.md)。

## 许可

本项目采用 [MIT 许可证](LICENSE)。构建产物内嵌 [Mermaid](https://mermaid.js.org/)（MIT），版权归其作者所有，详见 [MERMAID-LICENSE](MERMAID-LICENSE)。

