---
title: 数据库索引：从查找一本书说起
published: 2026-11-09
description: 通过书架目录理解索引的作用，以及创建索引时需要考虑的取舍。
category: 技术
tags: [数据库, SQL, 学习]
---

假设需要在一整面书架上寻找某一本书。逐本查看可以找到答案，但书越多，花费的时间可能越长。目录提供了一条更直接的线索。

## 一个简单示例

```sql
CREATE INDEX idx_article_category
ON articles (category);

SELECT title FROM articles
WHERE category = '技术';
```

| 关注点 | 提醒 |
| --- | --- |
| 查询 | 是否经常用这个字段筛选？ |
| 写入 | 新增和修改数据时也需要维护索引。 |
| 存储 | 索引会占用额外空间。 |

> 索引不是越多越好；需要结合真实查询和执行计划判断。

本文是用于展示表格和代码块的测试内容，不代表实际项目的数据库设计。
