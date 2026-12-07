---
layout: page
title: 关于我
subtitle: "不积跬步无以至千里，不积小流无以成江海"
permalink: /about/
---

<div class="about-card">
  <img src="{{ '/assets/profile-placeholder.jpg' | relative_url }}" alt="Ren Xin Qiang" class="about-avatar" width="112" height="112">
  <div class="about-card-info">
    <h2>Ren Xin Qiang</h2>
    <p class="about-tagline">“What goes up must come down” · Beijing</p>
    <p>一名常驻北京的软件开发者。早期深耕 PHP 后端、源码剖析、性能调优与 Python 数据抓取/分析，近期热衷于使用原生 Swift 打磨轻盈好用的 macOS 效率小工具。</p>
  </div>
</div>

## 写字与记录

这里主要沉淀我在工程实践中的笔记与思考，记录踩过的坑、读过的源码和验证过的方案。内容涵盖：

- **后端与源码分析**：PHP 扩展开发、Zend 引擎生命周期、源码构建配置与 XHProf 性能可视化分析。
- **原生桌面工具**：围绕 macOS 菜单栏与系统扩展的轻量级 Swift 原生应用探索。
- **算法与工程基础**：递归逻辑拆解、数据结构练手与日常自动化脚本实践。

## 开源项目一览

### 原生 macOS Swift 工具

| 项目 | 定位 | 简介 | 链接 |
| --- | --- | --- | --- |
| **Almanac** | 菜单栏日历 | 原生 macOS 菜单栏农历日历，支持节假日「休/班」角标、7 大平台一键入会与倒数日 | [介绍]({{ '/2026/12/07/almanac/' | relative_url }}) · [GitHub](https://github.com/renxinqiang/Almanac) |
| **Glean** | 截图 OCR / 翻译 | 按 `⇧⌘2` 框选即取字，基于 Vision 本地离线识别中英繁与二维码并支持原生翻译 | [介绍]({{ '/2026/12/07/glean/' | relative_url }}) · [GitHub](https://github.com/renxinqiang/Glean) |
| **Rightly** | Finder 扩展 | 轻量原生 macOS Finder 右键增强，支持 8 种模板新建与终端/编辑器直达 | [介绍]({{ '/2026/12/07/rightly/' | relative_url }}) · [GitHub](https://github.com/renxinqiang/Rightly) |
| **Lumen** | 专注计时 | 极简原生深色微光专注计时器，5/15/25 分钟三档，关窗即退零常驻 | [介绍]({{ '/2026/12/06/lumen/' | relative_url }}) · [GitHub](https://github.com/renxinqiang/Lumen) |

### 早期实验与练手项目

- **[Algorithm](https://github.com/renxinqiang/Algorithm)**：PHP 算法题解与练习记录。
- **[NLTK_EMOTION](https://github.com/renxinqiang/NLTK_EMOTION)** & **[SpiderComment](https://github.com/renxinqiang/SpiderComment)**：基于 Python 的百万级电子产品评论抓取与情感分析实践。

## 联系与订阅

如果你想交流技术问题、探讨 macOS 工具设计，或者发现了文章中的疏漏，欢迎随时联系我：

- **Email**：[rxqphper@163.com](mailto:rxqphper@163.com)
- **GitHub**：[@renxinqiang](https://github.com/renxinqiang)
- **LinkedIn**：[Ren Xin Qiang](https://www.linkedin.com/in/%E6%96%B0%E5%BC%BA-%E4%BB%BB-822285141/)
- **RSS 订阅**：[/feed.xml]({{ '/feed.xml' | relative_url }})
