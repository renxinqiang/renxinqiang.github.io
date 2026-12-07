---
layout: post
title: "PHP 源码目录结构与配置文件解读"
date: 2018-09-10 11:33:59 +0800
author: Ren Xin Qiang
categories: [PHP源码]
tags: [PHP源码, Zend, configure, Autoconf]
summary: "从下载 PHP 7.1 源码包入手，梳理核心目录职责、configure 常用编译参数以及 ext 目录下扩展的 config.m4 构建文件结构。"
redirect_from:
  - /recursion/2018/09/10/php-config.html
---

这篇文章主要梳理 PHP 源码的整体目录结构，以及编译配置阶段涉及的核心脚本与构建语言，为后续阅读源码和编写 PHP 扩展打下基础。

## 获取 PHP 源码与核心目录结构

首先前往 [PHP 官方下载页](https://www.php.net/downloads.php) 下载一份源码包（例如 PHP 7.1.1），使用 `tar` 解压后，先来看一下根目录结构：

```text
.
├── TSRM        // Zend 与 PHP 线程安全资源管理目录
├── Zend        // Zend 引擎核心实现、词法/语法分析与宏定义
├── build       // 编译构建相关的辅助脚本与配置
├── ext         // 内置扩展库（如 curl、mysql 等；ext/standard 包含 array 等标准函数）
├── main        // PHP 核心声明、主流程头文件与宏定义
├── pear        // PEAR 扩展与应用仓库核心文件
├── sapi        // 接口服务层（如 cli、fpm、cgi、apache 的 .so 模块等）
├── scripts     // 类 Unix 工具脚本模板（如 phpize、php-config）
├── tests       // 核心测试用例集
└── win32       // Windows 平台编译相关脚本
```

## 常用 `configure` 编译参数

了解目录结构后，进入源码编译流程时最先接触的就是 `./configure` 配置脚本。下面列出几个最常用的基础参数：

| 参数 | 作用说明 | 使用示例 |
| --- | --- | --- |
| `--prefix` | 指定 PHP 的最终安装目录，类似于 Windows 安装软件时选择目标路径 | `--prefix=/usr/local/php` |
| `--enable-<feature>` | 开启指定内置功能，类似于安装向导中的功能勾选 | `--enable-fpm` |
| `--with-config` / `--with-php-config` | 指定配置路径或 `php-config` 脚本位置，编译自定义扩展时尤为常用 | `--with-php-config=/usr/local/bin/php-config` |

## 扩展目录与配置文件（`ext/`）

进入 `ext/` 目录后，可以看到大量平时非常熟悉的 PHP 内置函数模块。这些其实都是以扩展形式组织的，在编译 PHP 时会按配置被静态或动态编入。日常运行中可以通过以下命令查看当前已启用的扩展模块：

```bash
php -m
```

> 关于如何从零编写自己的 PHP 扩展函数，可以继续阅读后续文章：[PHP 扩展开发浅谈]({% post_url 2018-12-06-php-extend %})。

下面随机进入 `curl` 扩展目录（`cd ext/curl`），用 `tree` 查看单个扩展的典型文件构成：

```text
.
├── CREDITS         // 扩展作者与贡献者信息
├── config.m4       // Unix/Linux 平台构建配置文件
├── config.w32      // Windows 平台构建配置文件
├── curl_file.c     // curl 文件操作相关实现
├── interface.c     // curl 核心服务接口
├── multi.c         // curl 并发/多句柄实现
├── package.xml     // PECL 包元信息与支持说明
├── php_curl.h      // curl 扩展的声明与宏定义头文件
├── share.c         // curl 共享句柄相关函数
└── tests           // 扩展专属测试集
```

其中的 `config.m4` 文件采用 **GNU Autoconf** 宏语言编写，负责在 `phpize` 和 `./configure` 阶段检测依赖库、生成 `Makefile`。想深入学习其语法，可以参考官方手册：[GNU Autoconf Manual](https://www.gnu.org/software/autoconf/manual/)。
