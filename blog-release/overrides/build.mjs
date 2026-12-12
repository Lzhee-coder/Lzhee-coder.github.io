import { readFile, writeFile, mkdir, readdir, cp, rm } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import matter from 'gray-matter';
import { marked } from 'marked';
import sanitize from 'sanitize-html';

const esc = (s = '') => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const clean = (s) => sanitize(s, { allowedTags: [...sanitize.defaults.allowedTags, 'img', 'h1', 'h2', 'span'], allowedAttributes: { a: ['href', 'title'], img: ['src', 'alt', 'title'], code: ['class'], span: ['class'] } });
const dateString = (v) => v instanceof Date ? v.toISOString().slice(0, 10) : String(v || '').slice(0, 10);
const urlFor = (p, prefix = '') => `${prefix}posts/${encodeURIComponent(p.slug)}/`;
const mascot = (prefix = '') => `<div class="mascot-widget"><button id="page-mascot" class="page-mascot" type="button" aria-label="和小表情打招呼"><svg class="page-mascot__face" viewBox="-60 -24 120 48" aria-hidden="true"><g class="page-mascot__eyes"><rect class="page-mascot__eye" x="-18" y="-7.5" width="11" height="15" rx="5.5"></rect><rect class="page-mascot__eye" x="7" y="-7.5" width="11" height="15" rx="5.5"></rect><path class="page-mascot__mouth" d="M-2 8 Q0 10 2 8"></path></g></svg></button></div><script src="${prefix}page-mascot.js" defer></script>`;
const footerIcon = (path) => `<svg class="footer-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const footerIcons = {
  about: footerIcon('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  archive: footerIcon('<rect x="3" y="3" width="18" height="4" rx="1"/><path d="M5 7v13h14V7M10 11h4"/>'),
  categories: footerIcon('<path d="M3 5h7v6H3zM14 5h7v6h-7zM3 15h7v6H3zM14 15h7v6h-7z"/>'),
  tools: footerIcon('<path d="m14 6 4-4 4 4-4 4zM4 20l11-11M3 21l2-1-1-1z"/>'),
  github: footerIcon('<path d="M9 19c-4 1-4-2-6-2m12 4v-3c0-1 .1-1.5-.5-2 3-.3 6-1.5 6-6a4.7 4.7 0 0 0-1.3-3.3A4.4 4.4 0 0 0 19 3s-1-.3-3.5 1.3a12 12 0 0 0-7 0C6 2.7 5 3 5 3a4.4 4.4 0 0 0-.2 3.7A4.7 4.7 0 0 0 3.5 10c0 4.5 3 5.7 6 6-.5.4-.6 1-.5 2v3"/>'),
  rss: footerIcon('<circle cx="5" cy="19" r="1" fill="currentColor" stroke="none"/><path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/>')
};
const footer = (prefix = '') => `<footer class="site-footer" id="site-footer"><div class="container site-footer__content"><div class="footer-nav"><nav aria-label="站内链接"><a href="${prefix}about/">${footerIcons.about}关于</a><a href="${prefix}archive/">${footerIcons.archive}归档</a><a href="${prefix}categories/">${footerIcons.categories}分类</a><a href="${prefix}collections/">${footerIcons.tools}工具</a></nav><nav aria-label="外部链接"><a href="https://github.com/Lzhee-coder">${footerIcons.github}GitHub</a><button type="button" data-rss-toggle aria-expanded="false" aria-controls="footer-feed">${footerIcons.rss}RSS</button></nav></div><div id="footer-feed" class="footer-feed" hidden><a href="https://lzhee-coder.github.io/rss.xml">https://lzhee-coder.github.io/rss.xml</a><button type="button" data-rss-copy>复制地址</button><span data-rss-status role="status"></span></div><canvas id="footer-wordmark" width="1320" height="210" role="img" aria-label="LIUZHAOHANG">LIUZHAOHANG</canvas><div class="site-footer__bottom"><span>© LiuZhaoHang</span><a href="#top">返回顶部 <span aria-hidden="true">↑</span></a></div></div><script src="${prefix}footer-wordmark.js" defer></script></footer>`;

function header(prefix = '') {
  const links = [['首页', ''], ['文章', 'list/'], ['归档', 'archive/'], ['工具', 'collections/'], ['关于', 'about/']];
  const pill = links.map(([label, url]) => `<a href="${prefix}${url}">${label}</a>`).join('');
  const mobile = [...links, ['分类', 'categories/']].map(([label, url]) => `<a href="${prefix}${url}">${label}</a>`).join('');
  return `<header class="site-header"><div class="nav container"><nav class="pill-nav" aria-label="主导航">${pill}</nav><div class="nav-actions"><button class="search-circle" id="search-toggle" aria-label="搜索文章" aria-expanded="false" aria-controls="search-form"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></button><button class="icon-button theme-header" id="theme-toggle" aria-label="切换主题">☼</button><button class="icon-button menu-toggle" id="menu-toggle" aria-label="打开导航菜单" aria-expanded="false" aria-controls="mobile-menu">☰</button></div></div><div class="mobile-menu" id="mobile-menu" hidden>${mobile}</div><form class="search container" id="search-form" role="search" action="${prefix}search/" method="get" hidden><label for="search-input">搜索文章</label><input id="search-input" name="q" type="search" placeholder="输入关键词"><button type="submit">搜索</button><button type="button" id="search-clear">清除</button></form></header>`;
}

async function filesIn(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await filesIn(path));
    else if (entry.isFile() && extname(entry.name).toLowerCase() === '.md') result.push(path);
  }
  return result;
}

function layout(title, body, prefix = '../', extra = '') {
  return `<!doctype html><html lang="zh-CN" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="LiuZhaoHang 的技术文章、学习笔记与生活随笔。"><title>${esc(title)} · LiuZhaoHang</title><link rel="stylesheet" href="${prefix}style.css"><script src="${prefix}script.js" defer></script>${extra}</head><body id="top">${header(prefix)}${body}${footer(prefix)}${mascot(prefix)}</body></html>`;
}

function cards(posts, prefix = '../') {
  return posts.length ? posts.map(p => `<article class="post" data-category="${esc(p.category)}" data-search="${esc([p.title, p.description, p.category, ...p.tags].join(' '))}"><h2><a href="${urlFor(p, prefix)}">${esc(p.title)}</a></h2><p class="post-subtitle">${esc(p.category)} · <time datetime="${esc(p.date)}">${esc(p.date)}</time></p><p>${esc(p.description)}</p><a class="read-more" href="${urlFor(p, prefix)}">阅读文章 →</a></article>`).join('\n') : '<p class="empty">这里还没有公开的文章，之后再来看看吧。</p>';
}

export async function buildBlog({ root, contentDir = join(root, 'src/content/my-posts'), outDir = join(root, 'dist') }) {
  const posts = [];
  const slugs = new Set();
  for (const file of await filesIn(contentDir)) {
    const { data, content } = matter(await readFile(file, 'utf8'));
    if (data.draft === true) continue;
    if (data.password) { console.warn(`跳过受密码保护的文章（当前生成器尚不支持加密）: ${file}`); continue; }
    const slug = String(data.slug || basename(file, extname(file)));
    if (!slug || slug === '.' || slug === '..' || /[\\/]/.test(slug) || slugs.has(slug)) throw new Error(`文章地址无效或重复: ${slug}`);
    slugs.add(slug);
    const html = clean(marked.parse(content));
    posts.push({ slug, title: String(data.title || slug), date: dateString(data.published), description: String(data.description || ''), category: String(data.category || '未分类'), tags: Array.isArray(data.tags) ? data.tags.map(String) : [], html, text: sanitize(html, { allowedTags: [], allowedAttributes: {} }) });
  }
  posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  await mkdir(outDir, { recursive: true });
  let previous = [];
  try { previous = JSON.parse(await readFile(join(outDir, '.generated-manifest.json'), 'utf8')); } catch {}
  const generated = [];
  async function emit(path, content) { const dest = join(outDir, path); await mkdir(dirname(dest), { recursive: true }); await writeFile(dest, content); generated.push(path); }
  await cp(join(root, 'assets'), join(outDir, 'assets'), { recursive: true });
  for (const file of ['style.css', 'script.js', 'samples.js', 'heatmap.js', 'footer-wordmark.js', 'page-mascot.js']) await cp(join(root, file), join(outDir, file));
  await mkdir(join(outDir, 'posts'), { recursive: true });
  for (const file of ['demo.html', 'demo.js']) await cp(join(root, 'posts', file), join(outDir, 'posts', file));
  let home = await readFile(join(root, 'index.html'), 'utf8');
  home = home.replace(/<header class="site-header">[\s\S]*?<\/header>/, header());
  home = home.replace(/<div id="article-list">[\s\S]*?<div id="sample-posts"><\/div>\s*<\/div>/, `<div id="article-list">${cards(posts, '')}</div>`);
  const chips = ['<button class="chip is-active" type="button" data-filter="all" aria-pressed="true">全部</button>', ...[...new Set(posts.map(p => p.category))].map(c => `<button class="chip" type="button" data-filter="${esc(c)}" aria-pressed="false">${esc(c)}</button>`)].join('');
  home = home.replace(/(<div class="category-list" aria-label="筛选文章">)[\s\S]*?(<\/div>)/, `$1${chips}$2`);
  let featuredSlugs = [];
  try { featuredSlugs = JSON.parse(await readFile(join(root, 'data/featured.json'), 'utf8')); } catch {}
  if (!Array.isArray(featuredSlugs)) throw new Error('精选文章配置必须是文章地址数组');
  const featured = featuredSlugs.map(slug => posts.find(p => p.slug === slug)).filter(Boolean);
  if (featured.length) home = home.replace('<div id="featured-list"><p class="side-empty">暂无精选文章</p></div>', `<div id="featured-list">${featured.map(p => `<a class="side-link" href="${urlFor(p)}">${esc(p.title)}</a>`).join('')}</div>`);
  home = home.replace(/<footer class="site-footer">[\s\S]*?<\/footer>/, footer());
  home = home.replace('</body>', `${mascot()}<script src="activity-data.js" defer></script><script src="heatmap.js" defer></script></body>`);
  await emit('index.html', home);
  await emit('activity-data.js', `window.BLOG_ACTIVITY = ${JSON.stringify(posts.map(p => ({ date: p.date, title: p.title, url: urlFor(p) }))).replaceAll('<', '\\u003c')};`);
  for (const p of posts) {
    const headings = [];
    const articleHtml = p.html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, level, content) => {
      const id = `section-${headings.length + 1}`;
      const label = sanitize(content, { allowedTags: [], allowedAttributes: {} });
      headings.push({ id, level, label });
      return `<h${level} id="${id}">${content}</h${level}>`;
    });
    const toc = headings.length ? `<aside class="article-toc" aria-label="文章目录"><details open><summary>目录</summary><nav class="article-toc__list" aria-label="文章章节"><a href="#top" class="article-toc__root" title="${esc(p.title)}">${esc(p.title)}</a><span class="article-toc__progress" aria-hidden="true"></span><span class="article-toc__marker" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M2 12 22 2 14 22l-3-8-9-2Zm9 2 11-12"/></svg></span>${headings.map(h => `<a href="#${h.id}" class="article-toc__link article-toc__link--h${h.level}">${h.label}</a>`).join('')}</nav></details></aside>` : '';
    const body = `<progress class="reading-progress" max="100" value="0" aria-label="文章阅读进度"></progress><main class="reading"><a class="back-link" href="../../list/">← 返回文章</a><header class="reading-header"><h1>${esc(p.title)}</h1><div class="article-meta"><div class="article-meta__row"><span class="article-meta__label">文章信息</span><div class="article-meta__details"><time datetime="${esc(p.date)}">${esc(p.date)}</time><span class="article-meta__category">${esc(p.category)}</span>${p.tags.map(t => `<span class="article-meta__tag">${esc(t)}</span>`).join('')}</div></div>${p.description ? `<div class="article-meta__row"><span class="article-meta__label">文章简介</span><p class="reading-intro">${esc(p.description)}</p></div>` : ''}</div></header>${toc}<article class="article-body">${articleHtml}</article></main>`;
    await emit(`posts/${p.slug}/index.html`, layout(p.title, body, '../../'));
  }
  const wrap = (title, content) => layout(title, `<main class="page-content container"><h1>${title}</h1>${content}</main>`);
  await emit('list/index.html', wrap('文章与教程', cards(posts)));
  const years = [...new Set(posts.map(p => p.date.slice(0, 4) || '其他'))];
  await emit('archive/index.html', wrap('文章归档', years.map(year => `<section><h2>${esc(year)}</h2>${cards(posts.filter(p => (p.date.slice(0, 4) || '其他') === year))}</section>`).join('')));
  const categories = [...new Set(posts.map(p => p.category))];
  await emit('categories/index.html', wrap('按分类浏览', categories.map(c => `<section><h2>${esc(c)}</h2>${cards(posts.filter(p => p.category === c))}</section>`).join('') || '<p>还没有分类。</p>'));
  let collections = [];
  try { collections = JSON.parse((await readFile(join(root, 'data/collections.json'), 'utf8')).replace(/^\uFEFF/, '')); } catch {}
  await emit('collections/index.html', wrap('工具导航', collections.map(group => `<section><h2>${esc(group.category)}</h2><p>${esc(group.description)}</p><div class="tool-grid">${group.items.filter(i => i.enabled !== false && /^https?:\/\//i.test(i.url)).map(i => `<a class="tool-card" href="${esc(i.url)}" target="_blank" rel="noopener noreferrer"><strong>${esc(i.name)}</strong><span>${esc(i.description || '')}</span></a>`).join('')}</div></section>`).join('')));
  await emit('about/index.html', wrap('关于我', '<p>你好，我是 LiuZhaoHang，一名计算机专业大学生。这里分享技术文章、学习笔记与生活随笔。</p><p><a href="https://github.com/Lzhee-coder">在 GitHub 找到我 →</a></p>'));
  await emit('search-index.js', `window.BLOG_SEARCH_INDEX = ${JSON.stringify(posts.map(({ html, ...p }) => ({ ...p, url: urlFor(p, '../') }))).replaceAll('<', '\\u003c')};`);
  await emit('search/index.html', layout('搜索文章', `<main class="page-content container"><h1>搜索文章</h1><form class="search search-page-form" action="./" method="get" role="search"><label for="query">关键词</label><input id="query" name="q" type="search" placeholder="搜索标题、标签或正文" autofocus><button>搜索</button></form><p id="search-status" aria-live="polite">输入关键词，搜索文章正文。</p><div id="search-results"></div></main>`, '../', '<script src="../search-index.js" defer></script><script src="../search.js" defer></script>'));
  await cp(join(root, 'search.js'), join(outDir, 'search.js'));
  for (const path of previous) {
    if (generated.includes(path) || typeof path !== 'string') continue;
    const target = resolve(outDir, path), rel = relative(resolve(outDir), target);
    if (rel && !rel.startsWith('..' + sep) && rel !== '..' && !rel.startsWith(sep)) await rm(target, { force: true });
  }
  await writeFile(join(outDir, '.generated-manifest.json'), JSON.stringify(generated, null, 2));
  console.log(`已生成 ${posts.length} 篇公开文章。`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await buildBlog({ root: resolve(import.meta.dirname, '..') });
