# lab.h-xu.com 网站技术与架构方案

## 1. 项目目标

为 `lab.h-xu.com` 建立一个兼具以下能力的个人虚拟实验室：

- 公开站点：展示个人研究、项目、文章、资源、活动与实验室风格
- 私密区域：允许指定用户登录后查看 dashboard 信息与下载私密文件
- 多语言：首发支持中文、英文、法文、德文，后续可持续扩展
- 多端适配：手机、iPad、桌面端都具备优秀体验
- 可维护性：文字内容、导航、页面文案、按钮文案均不写死在 HTML 中
- 安全边界：GitHub Pages 托管公开站点，敏感信息与密码不进入前端仓库

---

## 2. 约束与结论

### 2.1 已知约束

- 站点托管于 GitHub Pages
- 前端以静态 `HTML + CSS + JS` 为主
- 希望保留较强设计感、动态效果与响应式体验
- 用户密码希望由 Google Sheet 维护
- 需要私密 dashboard 与私密文件访问能力

### 2.2 关键结论

**结论一：公开站点完全可以用 GitHub Pages + 原生静态技术实现。**

这部分非常适合采用：

- 原生 HTML
- 模块化 CSS
- 原生 ES Modules
- JSON 内容文件

**结论二：登录鉴权不能只靠 GitHub Pages 前端独立完成。**

原因是：

- 纯静态前端无法安全保存密码校验逻辑
- 如果直接在前端读取 Google Sheet，就会暴露敏感数据
- 如果把密码或校验规则写入前端代码，任何人都能看到

**结论三：推荐采用“双层架构”。**

- 第一层：GitHub Pages 托管公开网站
- 第二层：一个极轻量后端负责登录、权限校验、dashboard 数据读取、私密文件分发

---

## 3. 推荐总体架构

```text
用户浏览器
  ├─ 访问公开页面 -> GitHub Pages
  ├─ 切换语言 -> 读取 locales/*.json
  ├─ 登录后台 -> 调用轻量鉴权 API
  └─ 获取 dashboard / 私密下载链接 -> 调用轻量 API

GitHub Pages
  ├─ index.html
  ├─ /*.html
  ├─ /assets/*
  ├─ /locales/*.json
  ├─ /data/public/*.json
  └─ /scripts/*.js

轻量后端（推荐 Google Apps Script）
  ├─ 登录接口
  ├─ 会话校验接口
  ├─ dashboard 数据接口
  └─ 私密文件链接接口

Google Sheet（私有）
  ├─ users：账号、密码哈希、角色、状态
  ├─ dashboard：用户可见数据
  └─ file_links：私密文件映射信息

私密文件存储
  ├─ Google Drive 私有目录
  └─ 或其他外部受控存储
```

---

## 4. 技术路线建议

## 4.1 前端技术选型

推荐选择最稳妥、最可控的静态方案：

- `HTML`：多页面结构，不依赖复杂构建工具
- `CSS`：使用 CSS 变量、Grid、Flex、Container Queries、Clamp
- `JavaScript`：使用原生 ES Modules
- `JSON`：承载多语言文案、导航配置、公开内容数据

### 为什么不建议一开始上重型框架

- GitHub Pages 对纯静态方案天然友好
- 你的核心诉求是设计、内容组织、多语言与响应式，而不是复杂前端状态管理
- 原生方案更轻、更透明、更容易长期维护
- 后续如需要，可平滑升级到 Astro 或 Eleventy，但第一版没有必要

### 可接受的增强技术

以下能力可以安全使用，且不会破坏 GitHub Pages 的简单性：

- CSS 自定义属性
- `@media` + `clamp()` + `minmax()` + Grid
- `IntersectionObserver` 做滚动显现动画
- `prefers-reduced-motion` 做动效降级
- `dialog` 实现轻量弹层
- `fetch()` 动态读取 JSON 文案与数据

---

## 5. 网站信息架构

## 5.1 顶层导航建议

- `Home`
- `About`
- `Tracks`
- `Experiments`
- `Notes`
- `Library`
- `Talks`
- `Access`

说明：

- `Access` 是登录入口，不直接在主视觉中强调“后台”，弱化管理感
- `Tracks` 对应你的网站骨架，类似 DIGITALEUROPE 的 `Priorities`
- `Experiments` 对应项目与原型
- `Library` 适合承载论文、专利、报告、资料下载

## 5.2 页面体系建议

### 公开页面

- `/index.html`：首页
- `/about.html`：个人介绍与跨学科叙事
- `/tracks.html`：研究主题总览
- `/experiments.html`：项目/实验总览
- `/notes.html`：文章、观察、研究日志
- `/library.html`：论文、专利、简历、资料
- `/talks.html`：演讲、论坛、活动与时间线
- `/contact.html`：联系、合作、社交入口

### 私密页面

- `/access.html`：登录页
- `/dashboard.html`：登录后 dashboard

### 内容详情页

可以预留：

- `/experiment-detail.html?id=...`
- `/note-detail.html?id=...`
- `/resource-detail.html?id=...`

第一版可以使用单模板 + JSON 数据驱动。

---

## 6. 内容模型设计

## 6.1 推荐内容类型

- `profile`：个人简介、履历、定位
- `track`：研究主线
- `experiment`：实验项目、原型、案例
- `note`：文章、随笔、研究日志
- `resource`：论文、专利、报告、简历、工具
- `talk`：演讲、论坛、活动、会议
- `dashboard`：私密数据卡片

## 6.2 推荐主题主线（第一版）

结合你的背景，建议不要做成泛泛“个人主页”，而要明确成研究型实验室：

- `Clean Energy Systems`
- `Materials to Industry`
- `Science-Industry-Policy`
- `Digital Sustainability`
- `AI for Energy Knowledge`
- `Global Transition Dialogues`

这 6 条主线已经足够支撑首页、专题页和内容归类。

---

## 7. 多语言架构

## 7.1 基本原则

- 所有界面文案从 JSON 加载
- HTML 中只保留结构与数据挂载点
- 导航、按钮、页脚、SEO 文案都不写死
- 每种语言一个独立 JSON 文件

## 7.2 推荐目录

```text
/locales/
  zh.json
  en.json
  fr.json
  de.json
```

## 7.3 推荐 JSON 结构

```json
{
  "meta": {
    "siteName": "Hong Xu Virtual Lab",
    "defaultTitle": "lab.h-xu.com"
  },
  "nav": {
    "home": "首页",
    "about": "关于",
    "tracks": "研究主线",
    "experiments": "实验项目",
    "notes": "研究笔记",
    "library": "资料库",
    "talks": "演讲活动",
    "access": "访问入口"
  },
  "home": {
    "heroTitle": "在科学、产业与政策交汇处构建数字化可持续实验室",
    "heroText": "以清洁能源、材料创新、AI知识系统与全球转型治理为核心。"
  }
}
```

## 7.4 语言扩展方式

后续新增语言时：

- 新增一个语言 JSON 文件
- 在语言切换配置中注册
- 不改 HTML 结构
- 不改内容渲染逻辑

这样扩展成本最低。

---

## 8. 私密后台设计

## 8.1 现实约束

如果站点托管在 GitHub Pages，且前端纯静态：

- **不能在前端安全地校验密码**
- **不能把 Google Sheet API 密钥暴露给浏览器**
- **不能把私密文件链接直接写进公开仓库**

因此，后台必须通过外部轻量服务承接。

## 8.2 推荐方案：Google Apps Script 作为轻量后端

这是与你“密码维护在 Google Sheet”最匹配的方案。

### 组件分工

GitHub Pages：

- 负责公开页面与前端 UI
- 提供登录页面与 dashboard 页面壳

Google Apps Script：

- 校验用户名/密码
- 从私有 Google Sheet 读取用户与权限信息
- 返回脱敏后的 dashboard 数据
- 返回私密文件的受控下载信息

Google Sheet：

- 存用户表、角色表、dashboard 表、文件映射表

## 8.3 密码存储要求

**不要把明文密码存进 Google Sheet。**

至少应该存：

- 用户名
- 密码哈希
- 盐值或统一哈希策略
- 角色
- 状态
- 最近登录时间

推荐最低要求：

- `password_hash`
- `role`
- `status`
- `display_name`

如果只是小范围受控用户，第一版可以接受较简化方案；但明文密码不建议。

## 8.4 登录流程建议

```text
1. 用户在 /access.html 输入用户名与密码
2. 前端把凭据通过 HTTPS 发给 Apps Script Web App
3. Apps Script 在私有 Google Sheet 中校验密码哈希
4. 校验成功后返回短时 session token
5. 前端将 token 存在 sessionStorage
6. dashboard 页面请求数据时携带 token
7. Apps Script 返回该用户被允许看到的数据
```

## 8.5 为什么只建议 sessionStorage

- 比 localStorage 更适合短会话
- 浏览器关闭后自动失效
- 降低长期泄露风险

注意：

- 这仍不是银行级安全方案
- 但对于个人实验室的小规模受控访问，已经明显优于“前端硬编码密码”

## 8.6 私密文件下载策略

### 公开文件

- 直接放在 GitHub 仓库或 GitHub Releases
- 页面公开链接即可

### 私密文件

不要直接放 GitHub 公共仓库。

推荐放在：

- 私有 Google Drive
- 或其他私有对象存储

前端不要保存真实链接。推荐流程：

```text
1. 用户登录后点击下载
2. 前端请求 Apps Script 的文件接口
3. 接口检查用户权限
4. 返回该文件的受控下载地址或临时跳转地址
```

### 风险提醒

如果你返回的是长期有效的私密文件真实链接，那么链接被转发后仍可能泄露。

因此：

- 低敏感文件：可接受受控跳转
- 高敏感文件：不建议只依赖 GitHub Pages + Apps Script

对于高敏感文件，后续更适合升级到：

- Cloudflare Workers + R2
- Supabase Auth + Storage
- 或专门的受控文件服务

---

## 9. 安全边界与脱敏策略

## 9.1 公开仓库中绝不能出现

- 明文密码
- Google Sheet API Key
- 私有表格 ID 与写权限配置
- 私密文件真实长期链接
- 包含身份、电话、邮箱、内部备注的完整 dashboard 原始数据

## 9.2 前端只保留脱敏后的数据

例如 dashboard 不应直接返回整张用户表，而是仅返回：

- 当前用户名称
- 允许查看的卡片数据
- 可下载资源的展示名与短期入口

## 9.3 敏感信息分级

### 低敏感

- 公开简历
- 公开论文
- 公开演讲
- 公开资料下载

### 中敏感

- 私人合作资料
- 内部分享文件
- 私人 dashboard 指标

### 高敏感

- 用户身份信息
- 私密合同与商业信息
- 非公开研究数据

高敏感内容不建议放入这一版架构。

---

## 10. 视觉与设计方向

## 10.1 对 DIGITALEUROPE 的借鉴策略

要借鉴的是：

- 清晰的信息骨架
- 克制但高级的配色
- 版式驱动的权威感
- 首页的“主张 + 精选 + 动态内容流”

不要照搬的是：

- 机构官网的行政感
- 过强的协会语气
- 过重的政策组织风格

## 10.2 适合你的视觉关键词

基于你的背景，建议风格定位为：

- 学术理性
- 工业未来感
- 政策视野
- 清洁能源气质
- 数字知识系统感

## 10.3 配色方向建议

以冷静、深邃、可信为主，不做俗艳科技蓝。

推荐基础色系：

- 深海军蓝：主背景与深色区块
- 石墨灰：正文与结构线
- 冰川灰白：大面积留白
- 青绿或能量绿：强调清洁能源与行动感
- 铜金或暖沙色：少量高阶点缀，提升学术与国际感

### 推荐配色角色

- `--color-bg`
- `--color-surface`
- `--color-text`
- `--color-muted`
- `--color-accent`
- `--color-accent-soft`
- `--color-line`

## 10.4 动效策略

动效重点不是“炫”，而是“呼吸感”和“层次感”。

推荐：

- Hero 区块柔和渐进进入
- 文字与图像分层错位浮现
- 卡片滚动出现
- Hover 时做轻微位移、阴影与边框光感变化
- 背景使用非常弱的流动渐变或网格噪声

必须加上：

- `prefers-reduced-motion` 降级
- 手机端减少大幅位移动画

---

## 11. 响应式设计原则

## 11.1 从一开始按三端设计

不要先做桌面版再补移动端。建议一开始就按以下断点思考：

- 手机：`360px - 767px`
- 平板：`768px - 1199px`
- 桌面：`1200px+`

## 11.2 布局策略

- 手机端：单列为主，重点突出标题、摘要、操作按钮
- 平板端：双列过渡，卡片留白加大
- 桌面端：使用 12 栏栅格或宽容器布局

## 11.3 排版策略

- 标题用 `clamp()` 控制连续缩放
- 正文行宽控制在易读范围
- 模块之间保持稳定垂直节奏
- 按钮与可点击区域符合触控尺寸

---

## 12. 推荐目录结构

```text
/assets/
  /css/
    base.css
    tokens.css
    layout.css
    components.css
    pages.css
  /js/
    app.js
    i18n.js
    router.js
    api.js
    auth.js
    renderers.js
  /img/
  /icons/

/data/
  /public/
    tracks.json
    experiments.json
    notes.json
    resources.json
    talks.json

/locales/
  zh.json
  en.json
  fr.json
  de.json

/
  about.html
  tracks.html
  experiments.html
  notes.html
  library.html
  talks.html
  access.html
  dashboard.html

/docs/
  lab-site-architecture.md

index.html
404.html
```

---

## 13. 第一阶段落地建议

## 13.1 第一阶段目标

先完成公开站点主框架，不急着做复杂后台。

### 第一阶段建议范围

- 完成设计系统
- 完成首页
- 完成 About / Tracks / Experiments / Notes 基础页
- 完成四语言切换
- 完成公共 JSON 内容组织

## 13.2 第二阶段目标

加入轻后台能力。

### 第二阶段建议范围

- Access 登录页
- Apps Script 登录 API
- Google Sheet 用户表
- dashboard 页面
- 私密资源入口

## 13.3 第三阶段目标

做体验升级与内容运营。

### 第三阶段建议范围

- SEO 与多语言 metadata
- 结构化数据
- 内容筛选与搜索
- 更成熟的动画系统
- 资源详情模板

---

## 14. 推荐方案与备选方案对比

## 14.1 推荐方案 A：GitHub Pages + Google Apps Script + Google Sheet

### 优点

- 与你的使用习惯匹配
- 成本低
- 架构足够轻
- 便于自己维护
- 适合少量用户和轻后台

### 缺点

- 安全性有限，不适合高敏感信息
- 会话管理能力一般
- 私密文件控制能力有限

### 适用场景

- 个人实验室
- 少量受邀访问用户
- 轻量 dashboard
- 轻度私密资源分发

## 14.2 备选方案 B：GitHub Pages + Cloudflare Workers

### 优点

- 比 Apps Script 更灵活
- 更适合做鉴权和临时链接
- 更适合未来扩展

### 缺点

- 技术门槛略高
- 初期搭建成本更高

### 适用场景

- 未来用户变多
- 需要更强权限控制
- 私密文件分发要求更严

## 14.3 备选方案 C：直接用完整 BaaS

例如 Supabase。

### 优点

- 登录、数据库、存储更完整
- 能力上限更高

### 缺点

- 超出你当前“轻量静态站”目标
- 对 GitHub Pages 风格有些过重

### 结论

第一版不推荐。

---

## 15. 面向你的内容定位建议

你的个人叙事非常强，不建议做成普通 CV 网站。建议将人物定位为：

> 一个连接科学研究、产业落地、国际政策与数字可持续性的个人实验室。

首页 Hero 可围绕以下主轴组织：

- 清洁能源与材料创新
- Science-Industry-Policy 跨界桥接
- AI 驱动的知识系统与数字可持续性
- 全球能源转型与国际合作

“PEK → CDG → HAM → MUC → ZRH → ?” 这条迁移线索非常适合做成视觉化叙事：

- 可用于首页副标题
- 可做成长时间线
- 可做地图轨迹
- 可作为你的个人 lab 标志性识别元素

---

## 16. 最终建议

### 技术上

采用：

- **公开站**：GitHub Pages + HTML/CSS/JS + JSON
- **轻后台**：Google Apps Script + 私有 Google Sheet

### 架构上

采用：

- **主题型内容骨架**
- **多语言 JSON 驱动**
- **公开内容与私密内容分层**

### 设计上

采用：

- **DIGITALEUROPE 式信息结构**
- **更个人化、更研究型、更国际化的视觉表达**

### 安全上

坚持：

- **公开前端不存任何敏感信息**
- **密码只存哈希**
- **私密文件不放公开仓库**

---

## 17. 下一步建议

建议按以下顺序推进：

1. 先确定站点信息架构与页面列表
2. 再确定设计系统与首页线框
3. 再搭建静态前端骨架
4. 最后接入轻后台

如果继续实施，下一步最值得做的是：

- 输出首页与核心页面的详细线框
- 定义多语言 JSON 结构标准
- 初始化 GitHub Pages 项目骨架
