---
layout: post
title: "PHP 扩展开发浅谈"
date: 2018-12-06 15:33:59 +0800
author: Ren Xin Qiang
categories: [PHP源码]
tags: [PHP扩展, Zend, C语言, phpize]
summary: "从官方 ext_skel 扩展骨架出发，手把手演示创建、编写、编译与测试第一个 PHP C 扩展，并梳理 Zend 扩展的五大生命周期钩子。"
redirect_from:
  - /recursion/2018/12/06/php-extend.html
---

这篇文章主要介绍 PHP 扩展开发的基础入门流程，希望能给想尝试编写 PHP C 扩展的同学提供一个清晰的起点。阅读与实践前，建议具备一定的 C 语言与 Zend 引擎基础知识。

## 开发环境

- **操作系统**：macOS 10.13.2
- **PHP 源码版本**：PHP 7.1.1
- **本地 PHP 环境**：PHP 7.1.18
- **编译器**：`gcc 4.9` / `g++ 4.9`
- **关键配置参数**：

```bash
./configure --with-php-config=/usr/local/Cellar/php@7.1/7.1.18_1/bin/php-config
```

## 为什么要写 PHP 扩展？

1. **接入尚未原生支持的底层能力**：通常是将现成的 C/C++ 函数库封装成 PHP 接口。例如市面上推出了一款名为 FooBase 的新数据库，你可以编写一个 PHP 扩展，让 PHP 代码直接调用 FooBase 的 C 客户端库，并可将扩展开源回馈社区。
2. **核心逻辑的性能优化**：针对计算密集型或底层高频调用的业务逻辑，使用 C/C++ 实现扩展可以获得显著的性能提升。

## 如何上手 PHP 扩展开发？

刚开始接触时，我也是边学 C 语言边硬着头皮啃 PHP 源码；由于网上系统化的 Zend API 文档不多，看 Zend 引擎时经常只能靠猜，更别说自己写扩展了。

后来参考了鸟哥（Laruence）的经典文章 [用 C/C++ 扩展你的 PHP](http://www.laruence.com/2009/04/28/719.html)，才发现 PHP 官方源码中已经直接提供了扩展骨架生成工具。如果你还不熟悉 PHP 源码与 `ext/` 目录结构，可以先阅读前一篇笔记：[PHP 源码目录结构与配置文件解读]({% post_url 2018-09-10-php-config %})。

## 使用官方 `ext_skel` 骨架开发第一个扩展

先来看一张鸟哥博客中的 PHP 扩展生成与编译原理图：

![PHP 官方扩展骨架生成与构建原理图](/assets/extend.jpg)

下面使用 `--extname` 参数从零构建一个名为 `lovephp` 的示例扩展：

### 1. 生成扩展骨架

下载与本地运行环境版本一致的 PHP 源码，进入 `ext/` 目录并执行骨架脚本：

```bash
cd php-7.1.1/ext
./ext_skel --extname=lovephp
cd lovephp
```

### 2. 启用构建配置并初次编译

修改 `config.m4` 文件，将 `PHP_ARG_WITH` 及其往下两行开头的 `dnl` 注释标记去掉，随后依次执行检测、配置与编译安装：

```bash
# 使用 phpize 生成 configure 脚本与构建环境
phpize

# 指定本地环境的 php-config 进行配置
./configure --with-php-config=/path/to/your/php-config

# 编译并安装扩展
make && make install
```

### 3. 在 `php.ini` 中加载并验证

在当前 PHP 环境的 `php.ini` 中添加生成的扩展文件（位于 `modules/` 目录）：

```ini
extension=lovephp.so
```

验证扩展是否已被 PHP 正常识别：

```bash
php -m | grep lovephp
# 或临时动态加载测试
php -d enable_dl=On myfile.php
```

### 4. 添加自定义函数 `helloWorld`

编辑 `lovephp.c`，实现一个新的 PHP 函数：

```c
PHP_FUNCTION(helloWorld)
{
    php_printf("Hello World!\n");
    RETURN_TRUE;
}
```

接着在同一文件中找到 `zend_module_entry` 对应的函数入口数组，将新函数注册进去：

```c
PHP_FE(helloWorld, NULL)
```

### 5. 重新编译并测试输出

```bash
./configure --with-php-config=/path/to/your/php-config
make && make install

# 命令行直接调用自定义扩展函数
php -r "helloWorld();"
```

## 扩展生命周期钩子一览

在 `ext_skel` 生成的骨架代码中，最核心的是以下 5 个生命周期宏函数：

| 钩子宏 | 触发时机 | 职责与说明 |
| --- | --- | --- |
| `PHP_MINIT_FUNCTION` | 模块初始化（Module Init） | PHP 启动加载扩展时仅执行一次，适合初始化全局资源或常量，可常驻内存随时调用 |
| `PHP_RINIT_FUNCTION` | 请求初始化（Request Init） | 每次请求到来时执行，用于初始化请求级变量与状态 |
| `PHP_RSHUTDOWN_FUNCTION` | 请求结束（Request Shutdown） | 每次请求结束时执行，负责请求级 GC、释放内存与注销变量 |
| `PHP_MSHUTDOWN_FUNCTION` | 模块销毁（Module Shutdown） | 进程退出销毁模块时执行，必须回收进程级申请的内存，否则会造成内存泄漏 |
| `PHP_MINFO_FUNCTION` | 信息展示（Module Info） | 定义扩展在 `phpinfo()` 页面中输出的版本与配置信息 |

结合运行模型，可以通过下面两张图理解扩展在多线程与多进程模式下的生命周期流转：

![PHP 扩展在多线程（ZTS）模式下的生命周期流程图](/assets/moreThred.jpeg)

![PHP 扩展在多进程（NTS）模式下的生命周期流程图](/assets/moreProcess.jpeg)

## 总结与延伸阅读

到这里，一个最基础的动态 PHP 扩展就已经跑通了。这只是理解 PHP 扩展运行机制的第一步，若要将扩展用于复杂的商业逻辑开发，仍需深入打磨 C 语言功底，并持续研究 Zend 引擎的内存管理与线程安全（TSRM）机制。

- **推荐阅读**：鸟哥心得 [用 C/C++ 扩展你的 PHP](http://www.laruence.com/2009/04/28/719.html)
- **彩蛋**：如果更习惯现代 C++，也可以了解一下 [PHP-CPP 框架](http://www.php-cpp.com/)，它封装了更友好的 C++ 接口来直接开发与编译 PHP 扩展。
