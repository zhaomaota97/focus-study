<p align="center">
  <img src="https://raw.githubusercontent.com/zhaomaota97/focus-infra/main/docs/assets/banner-ecosystem.png" alt="Focus Suite" width="100%" />
</p>

# focus-study · 知行

<p align="center">
  <b>输入一个概念，AI 现做一套可交互的教学演示</b><br/>
  <sub>Next.js 14 · TypeScript · AI SDK + 内部 LLM 网关 · Sandpack · Zustand · Logto · Capacitor</sub>
</p>

<p align="center">
  <a href="https://github.com/zhaomaota97/focus-study/actions/workflows/deploy.yml"><img alt="ci" src="https://github.com/zhaomaota97/focus-study/actions/workflows/deploy.yml/badge.svg?branch=main" /></a>
  <a href="https://github.com/zhaomaota97/focus-study/commits/main"><img alt="last commit" src="https://img.shields.io/github/last-commit/zhaomaota97/focus-study?color=3da639" /></a>
  <img alt="stack" src="https://img.shields.io/badge/stack-TypeScript-1f3a5f" />
  <img alt="license" src="https://img.shields.io/badge/license-MIT-3da639" />
  <a href="https://github.com/zhaomaota97/focus-infra/blob/main/docs/ECOSYSTEM.md"><img alt="ecosystem" src="https://img.shields.io/badge/eco-Focus%20Suite-6f42c1" /></a>
  <a href="https://github.com/zhaomaota97/focus-study/stargazers"><img alt="stars" src="https://img.shields.io/github/stars/zhaomaota97/focus-study?style=social" /></a>
</p>

> **本仓库是 [Focus 生态](https://github.com/zhaomaota97/focus-infra/blob/main/docs/ECOSYSTEM.md) 的一部分**：
> 统一账号（focus-auth）· 统一部署（focus-infra）· 统一分发（OSS + CDN）· 统一 AI 能力（focus-llm）。
>
> 📚 生态总览 → [ECOSYSTEM.md](https://github.com/zhaomaota97/focus-infra/blob/main/docs/ECOSYSTEM.md)

---

## ✨ 特性

- **从「一个概念」开始**：首页只有一个输入框（内置 42 个跨学科概念的打字机提示词球），输完回车即进入教学流程，不需要选模板、选难度。
- **递归前置诊断**：进入会话先自动摸底——先问「理解它要先懂什么」，再由学习者逐条标记「懂 / 不懂」；标记为不懂的前置会被**继续下钻**（最多 3 层），最终长成一棵按依赖排序的知识树。
- **知识树即课程**：树是 DAG（同一概念可挂在多个父节点下），节点状态只有 `unknown` / `known`；「下一节点」永远挑**最深且未掌握**的叶子，保证先补基础。
- **两段式生成**：先让模型产出**教学设计 JSON**（学习目标、直觉界定、常见误区、预测题、要实时可视化的「看不见的量」、2~4 个参数、目标导向挑战、结尾回忆题），再据此生成一个 React 组件，不是一个可以直接拖的玩具。
- **完整学习闭环**：生成的组件必须按「预测 → 探索 → 挑战 → 检测 → 完成」组织，由预制的 `Lesson / Screen` 框架串联，支持就地追问与「我懂了」回报宿主。
- **术语即入口**：讲解里的关键名词用 `[[ ]]` 标注，点击即在知识树上新建/聚焦该概念的节点，学习路径可以自己长出来。
- **内容可被质疑**：对讲解有疑问时可发起「严格复核」，模型被要求只认事实与逻辑、**不得为了迎合而承认不存在的错误**。
- **流式可视化**：生成过程逐字回显（先 `design` 再 `build` 两阶段进度），代码抽取后进 Sandpack 沙箱运行，报错可回传给模型自修复。
- **会话本地持久化**：`zustand/persist` 写 `localStorage`（键 `focus-study-sessions`），最近学习列表可恢复、可删除，刷新不丢进度。
- **桌面 + 移动双布局**：窄屏自动跳 `/m`，用移动端知识树 + 全屏讲解；另有 Capacitor 壳可打包成安卓应用。

## 🧭 生态位

整套系统长这样（本仓库用 **粗体** 标出）：

```mermaid
flowchart LR
    C["浏览器 / Android 壳"] --> T["Traefik<br/>focus-infra"]
    T --> S["<b>focus-study<br/>Next.js App Router</b>"]
    S -- "只用网关 key<br/>X-Gateway-Key" --> L["focus-llm<br/>LLM 网关 + 计费"]
    S -- "可选登录（PKCE）" --> A["focus-auth<br/>统一账号"]
    S --> B["浏览器 localStorage<br/>会话与知识树"]
    S -. 静态资源 .-> CDN["CDN"]
```

| 仓库 | 职责 | 与本仓库的关系 |
|---|---|---|
| [focus-auth](https://github.com/zhaomaota97/focus-auth) | 统一账号（Logto + 短信桥） | 可选登录用它签发的 token；**不登录也能完整使用** |
| [focus-db](https://github.com/zhaomaota97/focus-db) | 共享 PostgreSQL | 无直接依赖（学习会话存在浏览器本地） |
| [focus-infra](https://github.com/zhaomaota97/focus-infra) | Traefik 边缘 + 可复用部署流水线 | 容器与路由的生态标准流水线（本仓库当前用自带 workflow） |
| [focus-updates](https://github.com/zhaomaota97/focus-updates) | 自建 OTA 更新服务 | 无直接依赖 |
| [focus-llm](https://github.com/zhaomaota97/focus-llm) | 统一 LLM 网关 + 积分计费 | **所有模型调用都走它**，上游 key 不在本仓库 |
| [caixin-app](https://github.com/zhaomaota97/caixin-app) | 看财新 App 阅读器 | 无直接依赖 |
| [caixin-web](https://github.com/zhaomaota97/caixin-web) | 看财新 Web 阅读器 + API | 无直接依赖 |
| [recall-api](https://github.com/zhaomaota97/recall-api) | Recall 后端 | 无直接依赖 |
| [recall-web](https://github.com/zhaomaota97/recall-web) | Recall 网页端 | 无直接依赖 |
| [recall-app](https://github.com/zhaomaota97/recall-app) | Recall App | 无直接依赖 |
| [voucherledger](https://github.com/zhaomaota97/voucherledger) | 账账包（代账工作台） | 无直接依赖 |
| [focus-website](https://github.com/zhaomaota97/focus-website) | 官网 / 导航 / 下载页 | 官网项目卡片与入口链接指向本应用 |

> 完整架构图、四条主线（账号 / 部署 / 分发 / AI）见 [ECOSYSTEM.md](https://github.com/zhaomaota97/focus-infra/blob/main/docs/ECOSYSTEM.md)。

---

## 🏗 架构

教学引擎（`lib/useTeaching.ts` + `store/useGraph.ts`）是全部逻辑所在，页面只负责布局：

```mermaid
flowchart TB
    H["首页：输入概念"] --> NS["store.newSession(topic)<br/>建根节点"]
    NS --> DG["自动进入摸底<br/>startDiagnosis(rootId)"]
    DG --> PQ["POST /api/prereqs<br/>列出 2~4 个前置"]
    PQ --> DK{"学习者逐条标记"}
    DK -->|懂| K1["setStatus(known)"]
    DK -->|不懂且深度 < 3| K2["addChild + 入队继续下钻"]
    DK -->|不懂但已到深度上限| K3["addChild，停止下钻"]
    K1 --> TREE["知识树（DAG）"]
    K2 --> TREE
    K3 --> TREE
    TREE --> SEL["选中未掌握节点"]
    SEL --> DS["POST /api/design<br/>教学设计 JSON"]
    DS --> VZ["POST /api/visualize<br/>流式生成 React 组件"]
    VZ --> EX["extractCode 抽代码"]
    EX --> SP["Sandpack 运行<br/>预测→探索→挑战→检测"]
    SP -->|"postMessage: fs-mastered"| MK["markKnown"]
    SP -->|"postMessage: fs-ask / fs-term"| CH["/api/chat · 术语建节点"]
    MK --> SEL
```

一次「学完一个概念」的请求时序：

```mermaid
sequenceDiagram
    participant U as 学习者
    participant P as 页面（App Router）
    participant T as useTeaching
    participant API as app/api/*
    participant G as focus-llm 网关
    participant SB as Sandpack

    U->>P: 输入概念并回车
    P->>T: newSession(topic)
    T->>API: POST /api/prereqs {label, known}
    API->>G: chat/completions（X-Gateway-Key）
    G-->>API: JSON {prereqs:[{label,why}]}
    API-->>T: 前置列表
    U->>T: 标记懂 / 不懂
    T->>T: 建树、挑最深薄弱叶子
    T->>API: POST /api/design {label, known}
    API-->>T: 教学设计 JSON
    T->>API: POST /api/visualize（流式）
    API-->>T: 逐字返回 React 组件源码
    T->>SB: 注入 /App.js + 预制 lesson-kit
    SB-->>U: 可交互教学（预测 / 探索 / 挑战 / 检测）
    U->>SB: 「我懂了」
    SB->>T: postMessage fs-mastered
    T->>T: markKnown → 下一个节点
```

**三类边界**（决定了这套设计能成立）：

1. **模型密钥只在网关**：`lib/ai.ts` 用 AI SDK 的 `createDeepSeek`，`baseURL` 指向内部网关，鉴权头是 `X-Gateway-Key` + `X-App` + `X-User-Sub`；仓库里没有任何上游 key。
2. **生成的代码只在沙箱里跑**：模型产出的是 `/App.js` 源码，进 Sandpack 的浏览器沙箱，不落盘、不进 Node 进程。
3. **学习状态只在本地**：会话、知识树、生成的组件源码全部在 `localStorage`，没有服务端账号数据面，因此也不存在跨设备同步。

## 🧰 技术栈

| 层 | 选型 | 说明 |
|---|---|---|
| 框架 | Next.js 14.2（App Router）+ React 18 + TypeScript 5 | 服务端只做 AI 代理，交互全在客户端 |
| 构建产物 | `output: 'standalone'` | 生产镜像只带精简 `node_modules` 与 `server.js` |
| 样式 | Tailwind CSS 3.4 + `clsx` + `tailwind-merge` | 讲授页面用「米白 + 靛蓝」克制风格，工具用经典卡片 |
| 状态 | Zustand 5 + `persist` | 一个 store 管所有会话（`focus-study-sessions`） |
| AI | `ai` v4 + `@ai-sdk/deepseek` | 走内部网关，路径重写成 `/v1/chat` |
| 运行沙箱 | `@codesandbox/sandpack-react` | 运行生成的 React 组件，注入预制 `lesson-kit` |
| 图标 | `lucide-react` | 全站唯一图标来源 |
| 登录 | `@logto/react` 3 | 可选；`NEXT_PUBLIC_*` 在构建期内联 |
| 移动端壳 | Capacitor 8 | 壳页面 + 远程加载，图标/启动图由脚本生成 |
| 包管理 | pnpm 10 | `pnpm-lock.yaml` 锁定；CI 与 Docker 都用 `--frozen-lockfile` |

## 📁 目录结构

```text
focus-study/
├── app/
│   ├── layout.tsx                 # 全局元信息、AuthProvider、AccountButton、Capacitor 返回键
│   ├── page.tsx                   # 桌面主界面：首页输入 / 知识树抽屉 / StagePanel
│   ├── m/page.tsx                 # 移动端主界面（<768px 自动跳转）
│   ├── callback/page.tsx          # Logto 授权码回跳
│   ├── globals.css
│   └── api/                       # 全部是 nodejs runtime 的 Route Handler
│       ├── prereqs/route.ts       # 前置诊断（JSON）
│       ├── design/route.ts        # 教学设计方案（JSON）
│       ├── visualize/route.ts     # 生成 React 组件（流式，可带报错修复）
│       ├── decompose/route.ts     # 概念拆分 2~4 个前置
│       ├── chat/route.ts          # 就地追问（流式）
│       └── review/route.ts        # 内容质疑的严格复核（流式）
├── components/
│   ├── graph/GraphCanvas.tsx      # 知识树画布（自动布局 / 拖拽平移）
│   ├── home/HomeSearch.tsx        # 首页输入框 + 打字机提示
│   ├── home/TagSphere.tsx         # 概念词球
│   ├── stage/StagePanel.tsx       # 右侧主区：讲解 / 可视化 / 诊断三态
│   ├── preview/SandpackViz.tsx    # Sandpack 封装（注入 lesson-kit / lesson-data）
│   ├── preview/lessonKit.ts       # 预制课程框架源码（Lesson / Screen / 就地提问）
│   ├── m/TreeOutline.tsx          # 移动端树形目录
│   ├── auth/…                     # AuthProvider / AccountButton
│   └── ui/…                       # button / textarea
├── lib/
│   ├── ai.ts                      # 网关客户端 + 六个 system prompt
│   ├── useTeaching.ts             # 教学引擎（诊断、生成、导航、自动触发）
│   ├── stream.ts                  # 逐字流式读取 + 累积回调
│   ├── extractCode.ts             # 从模型回复抠出 React 源码
│   ├── logto.ts  topics.ts  types.ts  utils.ts
├── store/useGraph.ts              # 会话 / 节点 / 状态 / 持久化
├── capacitor-shell/index.html     # 安卓壳页面
├── scripts/gen-app-assets.mjs     # 生成应用图标与启动图
├── Dockerfile  docker-compose.yml  next.config.mjs  tailwind.config.ts
└── .github/workflows/{deploy.yml,apk.yml}
```

## 🚀 快速开始

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm build          # 生产构建（standalone）
pnpm start          # 运行生产构建
pnpm lint           # next lint
```

开发时最少只需要三个变量：

```bash
# .env.local（不要提交）
GATEWAY_URL=http://127.0.0.1:3000     # focus-llm 网关（或任意 OpenAI 兼容端点）
GATEWAY_TOKEN=<网关签发的 key>
VIZ_MODEL=deepseek-chat
```

> 网关的调用约定见 `lib/ai.ts`：SDK 默认打 `POST <baseURL>/chat/completions`，而网关是 `/v1/chat`，因此用自定义 `fetch` 把路径重写过去——这样不改造网关也能直接用 AI SDK。

## 🔧 环境变量

| 名称 | 必填 | 默认 | 说明 |
|---|---|---|---|
| `GATEWAY_URL` | 生产必填 | `http://llm-gateway:3000` | LLM 网关地址（容器内走内网服务名） |
| `GATEWAY_TOKEN` | 生产必填 | 空 | 网关 key；**只在部署机的 `.env` 里，不入库** |
| `VIZ_MODEL` | 否 | `deepseek-chat` | 生成可视化组件用的模型 |
| `CHAT_MODEL` | 否 | `deepseek-chat` | 就地追问用的模型 |
| `DECOMPOSE_MODEL` | 否 | `deepseek-chat` | 概念拆分用的模型 |
| `DESIGN_MODEL` | 否 | `deepseek-chat` | 教学设计用的模型 |
| `PREREQ_MODEL` | 否 | `deepseek-chat` | 前置诊断用的模型 |
| `REVIEW_MODEL` | 否 | `deepseek-chat` | 严格复核用的模型 |
| `NEXT_PUBLIC_LOGTO_ENDPOINT` | 否 | 生产租户 | 构建期（Docker `--build-arg`）内联 |
| `NEXT_PUBLIC_LOGTO_APP_ID` | 否 | 生产应用 | 构建期内联；公共客户端，无 secret |
| `PORT` / `HOSTNAME` | 否 | `3000` / `0.0.0.0` | 运行时监听（镜像里已设） |

## 🔌 接口一览

所有路由都走 `runtime = 'nodejs'`，`maxDuration` 视任务给到 60~120 秒。

| 路由 | 方法 | 输入 | 输出 | 用途 |
|---|---|---|---|---|
| `/api/prereqs` | POST | `{label, known?}` | `{prereqs:[{label,why}]}` | 列出理解目标所需、且尚未掌握的前置（失败返回空数组） |
| `/api/design` | POST | `{label, known?}` | `{design:{…}}` | 教学设计 JSON（目标 / 直觉 / 误区 / 预测题 / 控件 / 挑战 / 检测） |
| `/api/visualize` | POST | `{label, design?, known?, error?, prevSource?}` | 纯文本流 | 生成 React 组件；带 `error + prevSource` 时为修复模式 |
| `/api/chat` | POST | `{label, messages, known?, context?}` | 纯文本流 | 讲解当前屏的就地提问 |
| `/api/decompose` | POST | `{label}` | `{children:[string]}` | 把概念拆成 2~4 个更基础的子概念 |
| `/api/review` | POST | `{concept, content, challenge?, known?}` | 纯文本流 | 对教学内容做严格复核，只认事实与逻辑 |

**鉴权**：页面没有后端用户态，接口本身不做用户校验；模型侧统一由网关按 `X-Gateway-Key` 鉴权与计量。可选的 Logto 登录只影响界面上的账号展示。

**错误约定**：所有生成类接口都「失败降级而不抛 500」——`/api/prereqs`、`/api/design`、`/api/decompose` 在异常时返回空结果，前端退化为「直接学目标概念」，不阻塞主流程。

<details>
<summary><b>沙箱契约：注入哪些文件、回传哪些消息（点开）</b></summary>

`SandpackViz` 把模型产出的源码和两段预置内容拼成一个虚拟工程：

| 沙箱内文件 | 内容 | 谁写 |
|---|---|---|
| `/App.js` | 模型生成的 React 组件（唯一可见文件） | 模型 |
| `/lesson-kit.js` | 预制课程框架 `Lesson / Screen`（逐屏推进、就地提问、术语渲染） | 仓库（`components/preview/lessonKit.ts`） |
| `/lesson-data.js` | `INTRO`（概念讲解文本）与 `CONCEPT`（概念名），第一屏自动注入 | 宿主按当前节点拼出 |
| `/index.js` | 启动入口（`BOOTSTRAP`） | 仓库 |
| `/styles.css` | 最小 body 重置；Tailwind 走 `cdn.tailwindcss.com` | 仓库 |

跨边界只靠 `postMessage`，沙箱里不生成任何网络请求：

| 消息 | 方向 | 载荷 | 宿主处理 |
|---|---|---|---|
| `fs-ask` | 沙箱 → 宿主 | `{id, text, context, concept}` | 调 `/api/chat` 流式取答 |
| `fs-ask-chunk` | 宿主 → 沙箱 | 增量文本 | 在当前屏下方逐字插入回答 |
| `fs-ask-done` | 宿主 → 沙箱 | — | 结束等待态 |
| `fs-term` | 沙箱 → 宿主 | `{term}` | 在知识树上新建/聚焦该概念节点 |
| `fs-mastered` | 沙箱 → 宿主 | — | `markKnown(id)`，进入下一节点 |

另外 `ErrorListener` 会捕获运行时错误并回传 `onError`，页面据此提供「修复」按钮（带上 `error + prevSource` 重新请求 `/api/visualize`）。

</details>

## 🚀 部署

生产用 `next build` 的 standalone 产物构建镜像：

```dockerfile
FROM node:22-alpine AS build
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM node:22-alpine AS runner
COPY --from=build /app/public ./public
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
CMD ["node", "server.js"]
```

当前仓库使用自带的 `.github/workflows/deploy.yml`（历史独立流水线）：

1. `docker/build-push-action` 构建并推送两处 registry（GHCR + 阿里云 ACR，均带 `latest`）；
2. `scp` 把 `docker-compose.yml` 传到服务器 `/opt/focus-study`；
3. SSH 执行：从网关的 `.env` 里取出 `GATEWAY_TOKEN`，**生成**目标 `.env`（`600`），再 `docker compose pull && up -d`。

```yaml
# .github/workflows/deploy.yml（节选）
- run: |
    GATEWAY_TOKEN=$(grep '^GATEWAY_TOKEN=' /opt/llm-gateway/.env | cut -d= -f2-)
    printf 'GATEWAY_TOKEN=%s\nGATEWAY_URL=http://llm-gateway:3000\nVIZ_MODEL=deepseek-chat\n' "$GATEWAY_TOKEN" > .env
    chmod 600 .env
    docker compose pull && docker compose up -d
```

> 生态标准做法是复用 [`focus-infra` 的 `deploy-app.yml`](https://github.com/zhaomaota97/focus-infra)（ACR 内网拉取 + Traefik 自动路由 + 健康检查回滚）。本仓库尚未切换过去，属于待统一的已知项。生产机器上的 `.env` 与 registry 凭据都不在仓库里。

### 安卓壳（可选）

```bash
node scripts/gen-app-assets.mjs   # 生成图标 / 启动图到 capacitor 资源目录
pnpm exec cap add android         # 首次
pnpm exec cap sync android
```

`.github/workflows/apk.yml` 是手动触发的 APK 构建流水线（`workflow_dispatch`）：装 JDK 21 + Android SDK 35，`cap add android` 后 `gradlew assembleDebug`，产出物归档。Capacitor 用远程加载模式，壳只是一个浏览器容器。

## 🩺 排障 FAQ

| 现象 | 原因 / 处理 |
|---|---|
| 一直停在「加载中…」 | StagePanel 是 `ssr: false` 的动态组件；确认浏览器控制台没有 Sandpack 报错 |
| 接口 500 或直接空结果 | 网关不可达 / `GATEWAY_TOKEN` 错误；先 `curl -H 'X-Gateway-Key: …' $GATEWAY_URL/v1/chat` 验证 |
| 生成的组件白屏 | 模型产出的代码运行时报错；页面上有「修复」入口会带 `error + prevSource` 重新生成 |
| 生成很慢 | `visualize` 是两段式（先 design 再 build）+ 流式；`maxDuration` 已放宽到 120 秒 |
| 刷新后进度没了 | 会话在 `localStorage`（`focus-study-sessions`）；换浏览器/无痕模式不会带过去 |
| 前置诊断一直空 | 目标本身是原子概念（模型按约定返回空数组），或网关返回不是合法 JSON 被兜底为空 |
| 手机端跳到 `/m` 后回不去 | 桌面端由 `<768px` 判定自动 `replace('/m')`；直接访问 `/` 会再次跳转，属预期 |
| 部署后仍是旧版本 | `docker compose pull` 拉的是 `latest`；确认 build 与 deploy 两个 job 都成功，且没有被旧镜像缓存挡住 |

## 🗺 路线图（未实现）

- 切换到 `focus-infra` 的统一部署流水线（ACR 内网拉取 + 健康检查自动回滚）。
- 学习会话上云：目前完全本地，换设备不继承；需要账号 + 后端存储才有意义。
- 生成结果的复用与分享：同一概念重复生成会重新消耗模型额度。

## 📄 许可与声明

本仓库代码以 MIT 许可发布。生成的教学内容由模型实时产出，**仅供学习参考，可能存在错误**——页面上专门提供了「质疑问答」通道用于纠错。文档中的主机名、路径、密钥均为占位符；上游模型凭证只存在于 `focus-llm` 网关。

---

## 🔗 生态导航

<table>
  <tr>
    <td align="center" width="25%"><b>账号</b><br/><a href="https://github.com/zhaomaota97/focus-auth">focus-auth</a></td>
    <td align="center" width="25%"><b>数据</b><br/><a href="https://github.com/zhaomaota97/focus-db">focus-db</a></td>
    <td align="center" width="25%"><b>部署</b><br/><a href="https://github.com/zhaomaota97/focus-infra">focus-infra</a></td>
    <td align="center" width="25%"><b>OTA</b><br/><a href="https://github.com/zhaomaota97/focus-updates">focus-updates</a></td>
  </tr>
  <tr>
    <td align="center"><b>AI 网关</b><br/><a href="https://github.com/zhaomaota97/focus-llm">focus-llm</a></td>
    <td align="center"><b>阅读器 App</b><br/><a href="https://github.com/zhaomaota97/caixin-app">caixin-app</a></td>
    <td align="center"><b>阅读器 Web</b><br/><a href="https://github.com/zhaomaota97/caixin-web">caixin-web</a></td>
    <td align="center"><b>官网</b><br/><a href="https://github.com/zhaomaota97/focus-website">focus-website</a></td>
  </tr>
  <tr>
    <td align="center"><b>Recall API</b><br/><a href="https://github.com/zhaomaota97/recall-api">recall-api</a></td>
    <td align="center"><b>Recall Web</b><br/><a href="https://github.com/zhaomaota97/recall-web">recall-web</a></td>
    <td align="center"><b>Recall App</b><br/><a href="https://github.com/zhaomaota97/recall-app">recall-app</a></td>
    <td align="center"><b>账账包</b><br/><a href="https://github.com/zhaomaota97/voucherledger">voucherledger</a></td>
  </tr>
</table>

<p align="center"><sub>Focus Suite · 自托管 · 统一账号 · 统一部署</sub></p>
