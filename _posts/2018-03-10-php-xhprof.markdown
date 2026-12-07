---
layout: post
title: "PHP 5.6 集成 XHProf 性能分析扩展与可视化调用图"
date: 2018-03-10 10:43:59 +0800
author: Ren Xin Qiang
categories: [PHP]
tags: [PHP, XHProf, 性能分析, Graphviz]
summary: "在 macOS + PHP 5.6 + Nginx 环境下安装配置 XHProf 与 Graphviz，编写测试脚本采集 CPU/内存指标并可视化展示函数调用耗时图。"
redirect_from:
  - /recursion/2018/03/10/php-xhprof.html
---

XHProf 是 Facebook 开源的轻量级 PHP 性能分析扩展，配合 Graphviz 可以直观地生成函数调用关系图与耗时热点，帮助快速定位慢查询与计算瓶颈。

## 环境信息

| 组件 | 版本 / 说明 |
| --- | --- |
| 操作系统 | macOS 10.13 |
| PHP | PHP 5.6.* |
| 性能扩展 | `php56-xhprof` |
| 可视化依赖 | Graphviz 2.40.1 |
| 包管理器 | Homebrew |
| Web 服务 | Nginx（解析根目录 `/www`） |

## 前置准备

### 1. 安装 Homebrew

Homebrew 是基于 Ruby 开发的包管理工具（类似于 Linux 的 `rpm` / `yum`）：

```bash
/usr/bin/ruby -e "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/master/install)"
```

### 2. 准备 PHP 5.6 环境

安装 PHP 5.6 与 Nginx 是启用 XHProf 的前提，具体步骤可先查阅前一篇笔记：[macOS 下 PHP 5.6 + Nginx + Apache + MySQL 环境搭建]({% post_url 2018-03-10-php-evn %})。

## 安装与配置 XHProf

### 1. 安装 `php56-xhprof` 扩展

```bash
brew install php56-xhprof

# 查看扩展安装目录（后续配置软链接与测试脚本会用到）
brew info php56-xhprof
```

### 2. 配置 `php.ini`

通过 Homebrew 安装的 PHP 5.6 配置文件通常位于 `/usr/local/etc/php/5.6/php.ini`。在文件末尾追加 XHProf 采样结果的输出目录：

```ini
[xhprof]
xhprof.output_dir=/www/xhprof
```

保存后重启 PHP 并验证扩展是否加载成功：

```bash
brew services restart php56
php -m | grep xhprof
```

### 3. 安装 Graphviz 绘图服务

Graphviz 用于将 XHProf 分析结果渲染为可视化调用流程图（Callgraph），方便直观定位耗时热点：

```bash
brew install graphviz
```

### 4. 配置 Web 访问与输出目录

将 `xhprof_html` 软链接到 Nginx 的解析目录 `/www`，并创建性能数据输出目录：

```bash
ln -s /usr/local/Cellar/php56-xhprof/254eb24/xhprof_html /www/xhprof_html

mkdir -p /www/xhprof
```

## 编写测试脚本

准备工作就绪后，在 `/www/test/test.php` 中编写一段简单的采样测试脚本：

```php
<?php

function foo($data) {
    if ($data % 50 == 0) {
        ;
    }
}

function test() {
    for ($i = 1; $i < 10000; $i++) {
        foo($i);
    }
}

// 1. 启动 XHProf（同时采集 CPU 与内存指标）
xhprof_enable(XHPROF_FLAGS_CPU + XHPROF_FLAGS_MEMORY);

// 2. 执行待分析的业务逻辑
test();

// 3. 停止采集并获取统计数组
$xhprof_data = xhprof_disable();
print_r($xhprof_data);

// 4. 引入 XHProf 工具库并持久化本次采样记录
$XHPROF_ROOT = "/usr/local/Cellar/php56-xhprof/254eb24"; // 替换为实际安装路径
include_once $XHPROF_ROOT . "/xhprof_lib/utils/xhprof_lib.php";
include_once $XHPROF_ROOT . "/xhprof_lib/utils/xhprof_runs.php";

$xhprof_runs = new XHProfRuns_Default();
$run_id = $xhprof_runs->save_run($xhprof_data, "xhprof_foo"); // source 名称为 xhprof_foo

// 5. 自动打开可视化统计面板
echo "<script>window.open('../xhprof_html/index.php?run=" . $run_id . "&source=xhprof_foo');</script>";
```

## 运行与效果验证

1. 在浏览器访问 `http://localhost/test/test.php`，页面会先打印原始统计数据并自动弹出报告窗口：

![XHProf 原始统计数组输出](/assets/xhprof1.jpeg)

2. 跳转到统计详情页 `http://localhost/xhprof_html/index.php?run=<run_id>&source=xhprof_foo`，可查看各函数的调用次数、耗时与内存占比：

![XHProf 函数耗时与内存统计表格](/assets/xhprof3.jpeg)

3. 点击 **View Full Callgraph** 进入调用图页面 `http://localhost/xhprof_html/callgraph.php?run=<run_id>&source=xhprof_foo`，即可通过 Graphviz 渲染的图形化调用链直观定位性能热点：

![XHProf Graphviz 可视化函数调用图](/assets/xhprof2.jpeg)
