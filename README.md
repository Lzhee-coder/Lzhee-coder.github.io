# 代码与日常

你好，我是 LiuZhaoHang，一名计算机专业大学生。这个博客用来分享技术文章、学习笔记和生活随笔，记录探索与成长。

**博客地址：[lzhee-coder.github.io](https://lzhee-coder.github.io/)**

## 博客内容

- 技术文章与学习笔记
- 生活随笔与个人介绍
- [工具导航](https://lzhee-coder.github.io/collections/)

## 发布文章

文章以 Markdown 格式保存在 `src/content/my-posts/`。提交到 GitHub 的 `main` 分支后，GitHub Actions 会自动构建并发布网站。

第一次发布可以参照 [文章发布教程](./文章发布教程.md)。

## 本地运行

需要 Node.js 22.12.0 或更高版本，以及 pnpm（项目使用 pnpm 9.14.4）。在项目目录下运行：

```bash
pnpm install
pnpm dev
```

根据终端显示的本地地址打开网站。执行 `pnpm build` 可构建生产版本。

## 技术与致谢

博客使用 Astro、Svelte 和 Tailwind CSS 构建，通过 GitHub Pages 托管。项目基于 [MmzMing/my-blog](https://github.com/MmzMing/my-blog) 及其使用的 [Firefly](https://github.com/CuteLeaf/Firefly) 主题修改，感谢原作者及贡献者。

许可证见 [LICENSE](./LICENSE)。
