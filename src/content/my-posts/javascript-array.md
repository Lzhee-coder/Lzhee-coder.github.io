---
title: 用 JavaScript 整理一组数据
published: 2026-11-16
description: 用 map、filter 和 reduce 处理数据，练习清晰表达意图。
category: 技术
tags: [JavaScript, 前端, 编程]
---

这是一篇排版测试文章，以一组学习任务为例，展示代码块与普通文字的搭配。

## 筛选已完成任务

```js
const tasks = [
  { title: '阅读文档', done: true },
  { title: '完成练习', done: false },
  { title: '整理笔记', done: true },
];

const completed = tasks
  .filter((task) => task.done)
  .map((task) => task.title);
```

`filter` 负责选择需要的数据，`map` 负责转换结构。把每一步分开写，通常更容易阅读和调试。

### 一个小习惯

给变量起能说明用途的名字；当逻辑变复杂时，把它提取成函数，并为边界情况准备例子。
