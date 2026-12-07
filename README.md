# renxinqiang.github.io

> 不积跬步无以至千里，不积小流无以成江海。

Ren Xin Qiang 的个人技术主页与博客，基于 Jekyll + GitHub Pages 构建。

访问地址：[https://renxinqiang.github.io/](https://renxinqiang.github.io/)

## 站点特性

- **极简书卷美学**：温润宣纸亮色 / 暖曜石暗色双主题切换，自动跟随系统偏好并本地记忆。
- **零外部 CDN 依赖**：采用中英文原生系统字体栈、内联 SVG 图标与 Jekyll/Rouge 服务端语法高亮，国内访问即开即用。
- **沉浸式文档阅读**：文章页提供顶部阅读进度条、桌面端悬浮目录（ScrollSpy 自动定位）、代码块语言标注与一键复制、原生图片灯箱与相邻文章导航。
- **即时检索与归档**：`/posts/` 页面支持按标题、摘要、分类与标签实时筛选。
- **数据驱动的项目展示**：在 `_data/projects.yml` 中即可维护首页展示的开源项目卡片。

## 新增文章规范

在 `_posts/` 目录下新建 `YYYY-MM-DD-slug.markdown` 文件，并在顶部添加 Front Matter：

```yaml
---
layout: post
title: "文章标题"
date: 2026-12-07 18:00:00 +0800
author: Ren Xin Qiang
categories: [PHP]
tags: [PHP, 性能分析]
summary: "一句话概括本文核心内容，将展示在首页、归档页与文章导语中。"
---
```

## 本地预览

如需在本地运行 Jekyll 预览，可执行：

```bash
bundle install
bundle exec jekyll serve --livereload
```
