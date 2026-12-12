(() => {
  const root = document.documentElement;
  let storedTheme = null;
  try { storedTheme = localStorage.getItem("blog-theme"); } catch {}
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  let themeMode = ["dark", "light", "auto"].includes(storedTheme) ? storedTheme : "dark";
  const themeToggle = document.getElementById("theme-toggle");
  function updateThemeLabel() {
    if (themeToggle) themeToggle.setAttribute("aria-label", root.dataset.theme === "dark" ? "切换到浅色主题" : "切换到深色主题");
  }
  function setTheme(mode) {
    themeMode = mode;
    root.dataset.theme = mode === "auto" ? (systemTheme.matches ? "dark" : "light") : mode;
    document.querySelectorAll("[data-theme-mode]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.themeMode === mode)));
    try { localStorage.setItem("blog-theme", mode); } catch {}
    updateThemeLabel();
  }
  setTheme(themeMode);
  document.querySelectorAll("[data-theme-mode]").forEach(button => button.addEventListener("click", () => setTheme(button.dataset.themeMode)));
  systemTheme.addEventListener("change", () => { if (themeMode === "auto") setTheme("auto"); });
  const menuToggle = document.getElementById("menu-toggle");
  const menu = document.getElementById("mobile-menu");
  function closeMenu() {
    if (!menu || !menuToggle) return;
    menu.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "打开导航菜单");
  }
  menuToggle?.addEventListener("click", () => {
    if (!menu) return;
    const opening = menu.hidden;
    menu.hidden = !opening;
    menuToggle.setAttribute("aria-expanded", String(opening));
    menuToggle.setAttribute("aria-label", opening ? "关闭导航菜单" : "打开导航菜单");
  });
  menu?.addEventListener("click", (event) => { if (event.target.closest("a")) closeMenu(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && menu && !menu.hidden) { closeMenu(); menuToggle?.focus(); } });
  const sky = document.querySelector(".sky");
  const rainbow = document.querySelector(".rainbow");
  if (sky && rainbow && matchMedia("(prefers-reduced-motion: no-preference)").matches && matchMedia("(pointer: fine)").matches) {
    sky.addEventListener("pointermove", (event) => {
      const bounds = sky.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width - .5) * 14;
      const y = ((event.clientY - bounds.top) / bounds.height - .5) * 10;
      rainbow.style.transform = "translate(" + x + "px," + y + "px)";
    });
    sky.addEventListener("pointerleave", () => { rainbow.style.transform = ""; });
  }
  themeToggle?.addEventListener("click", () => {
    setTheme(root.dataset.theme === "dark" ? "light" : "dark");
  });

  const soundToggle = document.getElementById("sound-toggle");
  let soundEnabled = false;
  let audioContext;
  soundToggle?.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    soundToggle.setAttribute("aria-label", soundEnabled ? "关闭音效" : "开启音效");
    if (soundEnabled) playSound();
  });
  function playSound() {
    try {
      const AudioClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioClass) return;
      audioContext ||= new AudioClass();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 580;
      gain.gain.setValueAtTime(.025, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .09);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + .1);
    } catch { /* 不支持音频时，其他功能仍可使用。 */ }
  }
  document.addEventListener("click", (event) => {
    if (soundEnabled && event.target.closest("a, button") && !event.target.closest("#sound-toggle")) playSound();
  });

  const image = document.querySelector(".hero-visual img");
  image?.addEventListener("error", () => {
    image.hidden = true;
    const fallback = document.querySelector(".mascot-fallback");
    if (fallback) fallback.style.display = "block";
  });

  const sampleContainer = document.getElementById("sample-posts");
  if (sampleContainer && window.blogSamples) {
    window.blogSamples.articles.forEach((sample, index) => {
      const article = document.createElement("article");
      article.className = "post reveal";
      article.dataset.demo = "";
      article.dataset.category = sample.category;
      article.dataset.search = [sample.title, sample.category, sample.description].join(" ");
      article.style.setProperty("--delay", Math.min(index * 40, 480) + "ms");
      const top = document.createElement("div");
      top.className = "post-top";
      const category = document.createElement("span");
      category.className = "post-category";
      category.textContent = sample.category.toUpperCase();
      const label = document.createElement("span");
      label.className = "demo-label";
      label.textContent = "示例 · 暂无正文";
      top.append(category, label);
      const title = document.createElement("h3");
      const link = document.createElement("a");
      link.href = "posts/demo.html?article=" + index;
      link.textContent = sample.title;
      title.append(link);
      const description = document.createElement("p");
      description.textContent = sample.description;
      const read = document.createElement("a");
      read.className = "read-more";
      read.href = link.href;
      read.textContent = "阅读示例： " + sample.title;
      article.append(top, title, description, read);
      sampleContainer.append(article);
    });
  }
  const popularList = document.getElementById("popular-list");
  if (popularList && window.blogSamples) {
    window.blogSamples.popular.forEach((title, index) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = "posts/demo.html?popular=" + index;
      link.textContent = title;
      item.append(link);
      popularList.append(item);
    });
  }

  const chips = [...document.querySelectorAll("[data-filter]")];
  const searchForm = document.getElementById("search-form");
  const searchInput = document.getElementById("search-input");
  const empty = document.getElementById("search-empty");
  let categoryFilter = "all";
  function filterPosts() {
    const query = "";
    let matches = 0;
    document.querySelectorAll(".post[data-category]").forEach((post) => {
      const match = (categoryFilter === "all" || post.dataset.category === categoryFilter) && post.dataset.search.toLowerCase().includes(query);
      post.hidden = !match;
      if (match) matches++;
    });
    if (empty) empty.hidden = matches > 0;
  }
  chips.forEach((chip) => chip.addEventListener("click", () => {
    categoryFilter = chip.dataset.filter;
    chips.forEach((item) => {
      const selected = item === chip;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    filterPosts();
    document.getElementById("articles")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }));
  const searchToggle = document.getElementById("search-toggle");
  searchToggle?.addEventListener("click", () => {
    if (!searchForm) return;
    searchForm.hidden = !searchForm.hidden;
    searchToggle.setAttribute("aria-expanded", String(!searchForm.hidden));
    if (!searchForm.hidden) searchInput?.focus();
  });
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && searchForm) {
      event.preventDefault(); searchForm.hidden = false; searchToggle?.setAttribute("aria-expanded", "true"); searchInput?.focus();
    } else if (event.key === "Escape" && searchForm && !searchForm.hidden) {
      searchForm.hidden = true; searchToggle?.setAttribute("aria-expanded", "false"); searchToggle?.focus();
    }
  });
  document.querySelectorAll(".pill-nav a").forEach(link => {
    const current = location.pathname.replace(/\/+$/, "") || "/";
    const target = new URL(link.href).pathname.replace(/\/+$/, "") || "/";
    if (current === target || (target.endsWith("/list") && current.includes("/posts/"))) link.setAttribute("aria-current", "page");
  });
  const header = document.querySelector(".site-header");
  let lastScroll = window.scrollY, scrollFrame = 0;
  window.addEventListener("scroll", () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      const current = window.scrollY, delta = current - lastScroll;
      if (current < 100 || matchMedia("(prefers-reduced-motion: reduce)").matches || header?.contains(document.activeElement) || (searchForm && !searchForm.hidden) || (menu && !menu.hidden)) header?.classList.remove("is-hidden");
      else if (Math.abs(delta) > 6) header?.classList.toggle("is-hidden", delta > 0);
      if (Math.abs(delta) > 6 || current < 100) lastScroll = current;
    });
  }, { passive: true });
  header?.addEventListener("focusin", () => header.classList.remove("is-hidden"));
  const calendar = document.querySelector("[data-calendar]");
  const readingProgress = document.querySelector(".reading-progress");
  const articleBody = document.querySelector(".article-body");
  if (readingProgress && articleBody) {
    const tocDetails = document.querySelector(".article-toc details");
    if (tocDetails && matchMedia("(max-width: 1279px)").matches) tocDetails.open = false;
    const tocLinks = [...document.querySelectorAll(".article-toc__link")];
    const sections = tocLinks.map(link => document.getElementById(link.getAttribute("href").slice(1)));
    const tocList = document.querySelector(".article-toc__list");
    const tocMarker = document.querySelector(".article-toc__marker");
    const tocProgress = document.querySelector(".article-toc__progress");
    const tocPanel = document.querySelector(".article-toc");
    const tocRoot = document.querySelector(".article-toc__root");
    const articleTitle = document.querySelector(".reading-header h1");
    const articleMeta = document.querySelector(".article-meta");
    const pageFooter = document.querySelector(".site-footer");
    let progressFrame = 0, lastTocIndex = -1, lastDirectionY = window.scrollY;
    const updateProgress = () => {
      progressFrame = 0;
      if (tocMarker && Math.abs(window.scrollY - lastDirectionY) > 3) {
        tocMarker.classList.toggle("is-up", window.scrollY < lastDirectionY);
        lastDirectionY = window.scrollY;
      }
      const articleEnd = articleBody.getBoundingClientRect().bottom + window.scrollY;
      if (tocPanel && matchMedia("(min-width: 1280px)").matches) {
        const cardTop = articleMeta?.getBoundingClientRect().top ?? 128;
        const fitTop = Math.max(16, window.innerHeight - tocPanel.offsetHeight - 24);
        const footerLimit = (pageFooter?.getBoundingClientRect().top ?? Infinity) - tocPanel.offsetHeight - 24;
        tocPanel.style.top = `${Math.max(0, Math.min(Math.max(128, cardTop), fitTop, footerLimit))}px`;
      } else if (tocPanel) tocPanel.style.top = "";
      const scrollable = articleEnd - window.innerHeight;
      readingProgress.value = scrollable <= 0 ? 100 : Math.min(100, Math.max(0, window.scrollY / scrollable * 100));
      let current = -1;
      sections.forEach((section, index) => {
        if (section && section.getBoundingClientRect().top <= 220) current = index;
      });
      if (readingProgress.value >= 99.9 && sections.length) current = sections.length - 1;
      if (tocList && tocMarker && tocProgress && tocDetails?.open && tocRoot && articleTitle && tocLinks.length) {
        const point = (link, pseudo = "::after") => {
          const dot = getComputedStyle(link, pseudo);
          return { x: link.offsetLeft + parseFloat(dot.left) + parseFloat(dot.width) / 2 + parseFloat(dot.borderLeftWidth), y: link.offsetTop + parseFloat(dot.top) + parseFloat(dot.height) / 2 + parseFloat(dot.borderTopWidth) };
        };
        const track = [{ element: articleTitle, dot: point(tocRoot, "::before") }, ...sections.map((element, index) => ({ element, dot: point(tocLinks[index]) })).filter(item => item.element)];
        const readingAnchor = 220;
        let active = track[0].dot;
        for (let i = 1; i < track.length; i++) {
          const a = track[i - 1], b = track[i];
          const from = a.element.getBoundingClientRect().top, to = b.element.getBoundingClientRect().top;
          const ratio = Math.min(1, Math.max(0, (readingAnchor - from) / Math.max(1, to - from)));
          active = { x: a.dot.x + (b.dot.x - a.dot.x) * ratio, y: a.dot.y + (b.dot.y - a.dot.y) * ratio };
          if (ratio < 1) break;
        }
        const first = point(tocLinks[0]);
        tocMarker.style.transform = `translate(${active.x}px, ${active.y}px) translate(-50%, -50%)`;
        tocMarker.style.opacity = "1";
        tocProgress.style.left = `${first.x}px`;
        tocProgress.style.top = `${first.y}px`;
        tocProgress.style.height = `${Math.max(0, active.y - first.y)}px`;
        if (current >= 0 && current !== lastTocIndex) {
          const item = tocLinks[current], top = item.offsetTop, bottom = top + item.offsetHeight;
          if (top < tocList.scrollTop || bottom > tocList.scrollTop + tocList.clientHeight) {
            tocList.scrollTo({ top: Math.max(0, top - tocList.clientHeight / 2), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          }
        }
      } else if (tocMarker && tocProgress && current < 0) {
        tocMarker.style.opacity = "0";
        tocProgress.style.height = "0px";
      }
      tocLinks.forEach((link, index) => {
        link.classList.toggle("is-read", index < current);
        if (index === current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      lastTocIndex = current;
    };
    const scheduleProgress = () => {
      if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress);
    };
    window.addEventListener("scroll", scheduleProgress, { passive: true });
    window.addEventListener("resize", scheduleProgress);
    tocDetails?.addEventListener("toggle", scheduleProgress);
    if ("ResizeObserver" in window) new ResizeObserver(scheduleProgress).observe(articleBody);
    updateProgress();
  }
  if (calendar) {
    const updateCalendar = () => {
      const now = new Date(), year = now.getFullYear();
      const today = Date.UTC(year, now.getMonth(), now.getDate()), start = Date.UTC(year, 0, 1), end = Date.UTC(year + 1, 0, 1);
      const percent = (today - start) / (end - start) * 100;
      calendar.querySelector("[data-calendar-month]").textContent = `${year} 年 ${now.getMonth() + 1} 月`;
      calendar.querySelector("[data-calendar-day]").textContent = now.getDate();
      calendar.querySelector("[data-calendar-weekday]").textContent = now.toLocaleDateString("zh-CN", { weekday: "long" });
      calendar.querySelector("progress").value = percent;
      calendar.querySelector("[data-calendar-remaining]").textContent = `今年还剩 ${Math.max(0, Math.round((end - today) / 86400000) - 1)} 天`;
    };
    updateCalendar(); setInterval(updateCalendar, 60000);
  }
  document.getElementById("search-clear")?.addEventListener("click", () => {
    if (searchInput) searchInput.value = "";
    searchInput?.focus();
  });
  document.querySelectorAll(".reveal").forEach((element, index) => {
    if (!element.style.getPropertyValue("--delay")) element.style.setProperty("--delay", Math.min(index * 40, 480) + "ms");
  });
  if ("IntersectionObserver" in window && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.animate([{ opacity: .65, transform: "translateY(12px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 550, easing: "cubic-bezier(.22,.61,.36,1)" });
        observer.unobserve(entry.target);
      });
    }, { threshold: .08 });
    document.querySelectorAll(".content-grid .sidebar-section, .content-grid .post").forEach((element) => observer.observe(element));
  }

})();
