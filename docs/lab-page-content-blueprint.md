# lab.h-xu.com 页面内容蓝图

## 1. 首页 Home 内容蓝图

### Hero

- 主标语：强调 science, industry, policy 的交汇
- 副标语：强调 clean transition、digital sustainability、AI knowledge systems
- 主按钮：进入 Tracks
- 次按钮：查看 Experiments
- 辅助标识：`PEK → CDG → HAM → MUC → ZRH → ?`

### Current Focus

- 当前重点研究主题 1
- 当前重点研究主题 2
- 当前重点研究主题 3

### Research Tracks

- 6 条主线标题
- 每条主线一句解释

### Spotlight Experiments

- 代表性项目 3 项
- 每项包含缩略图、标题、摘要、标签

### Global Path

- 城市节点
- 机构节点
- 成果节点

### Latest Notes / Talks

- 最新 3 篇研究笔记
- 最近 3 个演讲或活动

### Final CTA

- 合作入口
- 私密访问入口

---

## 2. About 页面内容蓝图

### Intro

- 一段 60 到 100 词的短引言

### Biography 分段

- Academic Foundations
- Industrial Translation
- Global Policy Engagement
- Digital Sustainability Vision

### Key Facts

- 15 papers
- 5 patents
- 48h research campaigns
- invited talks

### Timeline

- 学习经历
- 研究机构
- 企业合作
- 国际组织

---

## 3. Tracks 页面内容蓝图

每个 Track 建议配置字段：

```json
{
  "id": "clean-energy-systems",
  "order": 1,
  "title": "Clean Energy Systems",
  "subtitle": "从材料、器件到系统效率与转型路径",
  "summary": "聚焦氢能、燃料电池、能源系统效率与低碳工业转型。",
  "keywords": ["Hydrogen", "Fuel Cells", "Efficiency"],
  "relatedExperiments": [],
  "relatedNotes": [],
  "relatedResources": []
}
```

---

## 4. Access 页面内容蓝图

### 左侧说明区

- 访问用途说明
- 数据保护说明
- 如无账号的联系方法

### 右侧表单区

- username label
- password label
- sign in button
- request access link

---

## 5. Dashboard 页面内容蓝图

### 顶部

- welcome title
- role label
- last sync

### 信息块

- selected KPIs
- latest updates
- accessible resources
- downloads
- account scope

### 文件区字段

- file title
- type
- updated at
- permission
- action
