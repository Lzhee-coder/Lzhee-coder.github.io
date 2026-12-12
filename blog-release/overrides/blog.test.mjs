import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { buildBlog } from "../scripts/build.mjs";

const root = resolve(import.meta.dirname, "..");
const post = (title, body, extra = "") => `---
title: "${title}"
published: 2026-12-01
description: "简介"
category: "技术"
tags: ["AI", "学习"]
${extra}---

${body}
`;

test("builds Markdown, search and navigation, then removes newly private drafts", async () => {
  const temp = await mkdtemp(join(tmpdir(), "blog-test-"));
  try {
    const contentDir = join(temp, "content");
    const outDir = join(temp, "dist");
    await mkdir(contentDir);
    await writeFile(join(contentDir, "hello.md"), post("你好", "## 介绍\n\n只有正文出现的火星关键词\n\n### 深入 **主题**\n\n## 介绍\n\n<script>alert(1)</script>"));
    await writeFile(join(contentDir, "draft.md"), post("隐藏草稿", "不公开的独特文字", "draft: true\n"));
    await writeFile(join(contentDir, "locked.md"), post("加密文章", "加密正文不能泄露", 'password: "secret"\n'));
    await buildBlog({ root, contentDir, outDir });
    const article = await readFile(join(outDir, "posts", "hello", "index.html"), "utf8");
    const index = await readFile(join(outDir, "search-index.js"), "utf8");
    assert.match(article, /只有正文出现的火星关键词/);
    assert.match(article, /<progress[^>]*class="reading-progress"[^>]*aria-label="文章阅读进度"/);
    assert.match(article, /class="article-meta"/);
    assert.match(article, /class="article-body"/);
    assert.match(article, /class="article-toc__root"[^>]*>你好<\/a>/);
    assert.match(article, /class="article-toc__progress" aria-hidden="true"/);
    assert.match(article, /class="article-toc__marker" aria-hidden="true"/);
    assert.match(article, /href="#section-1"[^>]*>介绍<\/a>/);
    assert.match(article, /href="#section-2"[^>]*>深入 主题<\/a>/);
    assert.match(article, /href="#section-3"[^>]*>介绍<\/a>/);
    assert.match(article, /<h2 id="section-1">介绍<\/h2>/);
    assert.match(article, /<h3 id="section-2">深入 <strong>主题<\/strong><\/h3>/);
    assert.doesNotMatch(article, /<script>alert\(1\)<\/script>/);
    assert.match(index, /火星关键词/);
    assert.doesNotMatch(index, /隐藏草稿|不公开的独特文字|加密文章|加密正文不能泄露/);
    await assert.rejects(readFile(join(outDir, "posts", "locked", "index.html")), { code: "ENOENT" });
    assert.match(await readFile(join(outDir, "archive", "index.html"), "utf8"), /你好/);
    assert.match(await readFile(join(outDir, "categories", "index.html"), "utf8"), /技术/);
    const homepage = await readFile(join(outDir, "index.html"), "utf8");
    const activity = await readFile(join(outDir, "activity-data.js"), "utf8");
    assert.match(homepage, /id="writing-heatmap"/);
    assert.match(homepage, /class="pill-nav"/);
    assert.match(homepage, /class="sidebar-left"/);
    assert.match(homepage, /class="sidebar-right"/);
    assert.match(homepage, /data-calendar/);
    assert.doesNotMatch(homepage, /Creating Beveled Corners/);
    assert.doesNotMatch(homepage, /class="intro container"/);
    assert.match(homepage, /id="articles-title"/);
    assert.doesNotMatch(homepage, /assets\/gallery\/rain\.jpg/);
    assert.match(homepage, /id="footer-wordmark"/);
    assert.match(article, /id="footer-wordmark"/);
    assert.match(homepage, /footer-wordmark\.js/);
    assert.match(homepage, /id="page-mascot"/);
    assert.match(article, /id="page-mascot"/);
    assert.match(activity, /2026-12-01/);
    assert.match(activity, /你好/);
    assert.doesNotMatch(activity, /隐藏草稿|加密文章/);
    await writeFile(join(contentDir, "hello.md"), post("你好", "私有", "draft: true\n"));
    await buildBlog({ root, contentDir, outDir });
    await assert.rejects(readFile(join(outDir, "posts", "hello", "index.html")), { code: "ENOENT" });
    assert.doesNotMatch(await readFile(join(outDir, "search-index.js"), "utf8"), /火星关键词|私有/);
    assert.doesNotMatch(await readFile(join(outDir, "activity-data.js"), "utf8"), /你好|2026-12-01/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
