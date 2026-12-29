/* 拾遗录 · 中华非遗馆 —— 新版交互脚本 */
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const isSubPage = document.body.getAttribute("data-depth") === "1";
  // 站点根目录（新版/）的相对前缀：子页面回退一级
  const sitePrefix = isSubPage ? "../" : "";

  const SITE_PAGES = [
    { title: "首页 · 拾遗录中华非遗馆", url: "index.html", kw: "首页 非遗 展馆 五声音阶 古琴 推荐" },
    { title: "传统工艺总览", url: "craft/index.html", kw: "传统工艺 手工 匠心 织染 陶瓷 雕刻 宣纸" },
    { title: "苏绣针韵 · 江南刺绣美学", url: "craft/suzhou.html", kw: "苏绣 刺绣 双面绣 乱针绣 针法" },
    { title: "景德镇手工制瓷技艺", url: "craft/porcelain.html", kw: "景德镇 青花瓷 陶瓷 七十二道工序 景漂" },
    { title: "戏曲曲艺总览", url: "opera/index.html", kw: "戏曲 曲艺 唱念做打 五大剧种" },
    { title: "京剧国粹与脸谱密码", url: "opera/peking.html", kw: "京剧 脸谱 生旦净丑 国粹 四功五法" },
    { title: "昆曲雅韵 · 百戏之祖", url: "opera/kunqu.html", kw: "昆曲 水磨腔 牡丹亭 音频 雅乐" },
    { title: "民俗节庆总览", url: "folk/index.html", kw: "民俗 节庆 传统节日" },
    { title: "二十四节气 · 时间哲学", url: "folk/solar.html", kw: "二十四节气 立春 清明 冬至 四季 节气歌" },
    { title: "端午与春节传统民俗", url: "folk/dragon.html", kw: "端午 龙舟 春节 剪纸 年画 屈原" },
    { title: "茶道食韵总览", url: "tea/index.html", kw: "茶道 饮食 制茶 非遗美食" },
    { title: "中国茶道与潮汕工夫茶", url: "tea/gongfu.html", kw: "茶道 工夫茶 六大茶类 绿茶 乌龙茶 关公巡城 冲泡" },
    { title: "中华节令食韵与技艺", url: "tea/food.html", kw: "美食 青团 粽子 月饼 老陈醋 螺蛳粉 饮食文化" },
    { title: "青春传承 · 非遗进校园", url: "youth/index.html", kw: "大学生 校园 文创 工作坊 实践" },
    { title: "非遗知识趣味闯关测验", url: "youth/quiz.html", kw: "答题 测验 闯关 互动" },
    { title: "双向交流 · 在线留言与投稿", url: "youth/guestbook.html", kw: "留言板 反馈 投稿 联系方式" }
  ];

  // 1. 移动端导航
  function initMobileNav() {
    const toggle = document.querySelector(".navtoggle");
    const nav = document.getElementById("mainnav") || document.querySelector(".mainnav");
    if (!toggle || !nav) return;

    function setOpen(open) {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "收起导航菜单" : "展开导航菜单");
    }

    toggle.addEventListener("click", function () {
      setOpen(!nav.classList.contains("open"));
    });

    document.addEventListener("click", function (e) {
      if (!nav.classList.contains("open")) return;
      if (!nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 960 && nav.classList.contains("open")) setOpen(false);
    });
  }

  // 2. 顶栏滚动状态
  function initHeaderScroll() {
    const header = document.querySelector(".siteheader");
    if (!header) return;
    let ticking = false;

    function update() {
      header.classList.toggle("is-scrolled", window.scrollY > 10);
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    update();
  }

  // 3. 站内搜索
  function initSiteSearch() {
    const searchInput = document.getElementById("sitesearch");
    const searchBox = document.getElementById("searchresults");
    if (!searchInput || !searchBox) return;

    function closeResults() {
      searchBox.classList.remove("open");
      searchInput.setAttribute("aria-expanded", "false");
    }

    function renderResults() {
      const rawQuery = searchInput.value.trim().toLowerCase();
      if (!rawQuery) {
        closeResults();
        searchBox.replaceChildren();
        return;
      }

      const terms = rawQuery.split(/\s+/);
      const hits = SITE_PAGES.filter(function (page) {
        const haystack = (page.title + " " + page.kw).toLowerCase();
        return terms.every(function (term) {
          return haystack.indexOf(term) !== -1;
        });
      });

      const fragment = document.createDocumentFragment();
      if (hits.length === 0) {
        const empty = document.createElement("div");
        empty.className = "searchempty";
        empty.textContent = "未找到相关非遗词条，试试“苏绣”“京剧”“节气”";
        fragment.appendChild(empty);
      } else {
        hits.slice(0, 6).forEach(function (hit) {
          const link = document.createElement("a");
          link.href = sitePrefix + hit.url;
          link.textContent = hit.title;
          fragment.appendChild(link);
        });
      }

      searchBox.replaceChildren(fragment);
      searchBox.classList.add("open");
      searchInput.setAttribute("aria-expanded", "true");
    }

    searchInput.addEventListener("input", renderResults);
    searchInput.addEventListener("focus", function () {
      if (searchInput.value.trim()) renderResults();
    });
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeResults();
        searchInput.blur();
      } else if (e.key === "Enter" && searchBox.classList.contains("open")) {
        const firstLink = searchBox.querySelector("a");
        if (firstLink) {
          e.preventDefault();
          window.location.href = firstLink.href;
        }
      } else if (e.key === "ArrowDown" && searchBox.classList.contains("open")) {
        const firstLink = searchBox.querySelector("a");
        if (firstLink) {
          e.preventDefault();
          firstLink.focus();
        }
      }
    });
    searchBox.addEventListener("keydown", function (e) {
      const links = Array.from(searchBox.querySelectorAll("a"));
      const idx = links.indexOf(document.activeElement);
      if (e.key === "ArrowDown" && idx > -1 && idx < links.length - 1) {
        e.preventDefault();
        links[idx + 1].focus();
      } else if (e.key === "ArrowUp" && idx > -1) {
        e.preventDefault();
        if (idx === 0) searchInput.focus();
        else links[idx - 1].focus();
      } else if (e.key === "Escape") {
        closeResults();
        searchInput.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!searchBox.contains(e.target) && e.target !== searchInput) {
        closeResults();
      }
    });
  }

  // 4. 首页轮播（淡入淡出 + 自动播放 + 悬停/聚焦暂停 + 键盘左右键）
  function initCarousel() {
    const carousel = document.querySelector(".carousel");
    if (!carousel) return;

    const slides = Array.from(carousel.querySelectorAll(".slide"));
    const dots = Array.from(carousel.querySelectorAll(".dot"));
    if (slides.length === 0) return;

    const INTERVAL = 5000;
    let currentIndex = 0;
    let timerId = null;

    function showSlide(nextIndex) {
      currentIndex = (nextIndex + slides.length) % slides.length;
      slides.forEach(function (slide, idx) {
        const isActive = idx === currentIndex;
        slide.classList.toggle("active", isActive);
        slide.setAttribute("aria-hidden", isActive ? "false" : "true");
      });
      dots.forEach(function (dot, idx) {
        const isActive = idx === currentIndex;
        dot.classList.toggle("active", isActive);
        dot.setAttribute("aria-pressed", isActive ? "true" : "false");
      });
    }

    function stopAutoPlay() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function startAutoPlay() {
      if (prefersReducedMotion || slides.length < 2) return;
      stopAutoPlay();
      timerId = setInterval(function () {
        showSlide(currentIndex + 1);
      }, INTERVAL);
    }

    function goTo(index) {
      showSlide(index);
      startAutoPlay();
    }

    const prevBtn = document.getElementById("prevslide");
    const nextBtn = document.getElementById("nextslide");
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        goTo(currentIndex - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        goTo(currentIndex + 1);
      });
    }
    dots.forEach(function (dot, idx) {
      dot.addEventListener("click", function () {
        goTo(idx);
      });
    });

    carousel.addEventListener("mouseenter", stopAutoPlay);
    carousel.addEventListener("mouseleave", startAutoPlay);
    carousel.addEventListener("focusin", stopAutoPlay);
    carousel.addEventListener("focusout", function (e) {
      if (!carousel.contains(e.relatedTarget)) startAutoPlay();
    });
    carousel.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        goTo(currentIndex - 1);
      } else if (e.key === "ArrowRight") {
        goTo(currentIndex + 1);
      }
    });

    showSlide(0);
    startAutoPlay();
  }

  // 5. 选项卡切换（二十四节气四季切换，支持 ARIA 与方向键）
  function initTabs() {
    const tabBars = document.querySelectorAll(".tabbar");
    tabBars.forEach(function (tabBar) {
      const buttons = Array.from(tabBar.querySelectorAll(".tabbtn"));
      if (buttons.length === 0) return;

      function activateTab(targetBtn, shouldFocus) {
        const targetId = targetBtn.getAttribute("data-tab");
        buttons.forEach(function (btn) {
          const isSelected = btn === targetBtn;
          btn.classList.toggle("active", isSelected);
          btn.setAttribute("aria-selected", isSelected ? "true" : "false");
          btn.setAttribute("tabindex", isSelected ? "0" : "-1");

          const panelId = btn.getAttribute("data-tab");
          const panel = panelId ? document.getElementById(panelId) : null;
          if (panel) {
            panel.classList.toggle("active", panelId === targetId);
          }
        });
        if (shouldFocus) targetBtn.focus();
      }

      buttons.forEach(function (btn, idx) {
        btn.addEventListener("click", function () {
          activateTab(btn, false);
        });
        btn.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            activateTab(buttons[(idx + 1) % buttons.length], true);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            activateTab(buttons[(idx - 1 + buttons.length) % buttons.length], true);
          }
        });
      });
    });
  }

  // 6. 非遗知识闯关答题
  function initQuiz() {
    const quizForm = document.getElementById("quizform");
    const resultBox = document.getElementById("quizresult");
    if (!quizForm || !resultBox) return;

    const QUESTIONS = [
      { name: "q1", answer: "b", label: "B. 昆曲" },
      { name: "q2", answer: "a", label: "A. 忠勇耿直、有血性（如关羽）" },
      { name: "q3", answer: "c", label: "C. 兵马俑陶塑" },
      { name: "q4", answer: "b", label: "B. 立春 → 惊蛰 → 清明" },
      { name: "q5", answer: "a", label: "A. 关公巡城" }
    ];
    const pointsPerQuestion = 100 / QUESTIONS.length;

    function clearQuizState() {
      quizForm.querySelectorAll(".quizitem").forEach(function (item) {
        item.classList.remove("is-correct", "is-wrong");
        const fb = item.querySelector(".quizfeedback");
        if (fb) fb.remove();
      });
      resultBox.classList.remove("show", "is-warn");
      resultBox.replaceChildren();
    }

    quizForm.addEventListener("submit", function (e) {
      e.preventDefault();

      const missing = [];
      QUESTIONS.forEach(function (q, idx) {
        if (!quizForm.querySelector("input[name='" + q.name + "']:checked")) {
          missing.push(idx + 1);
        }
      });

      if (missing.length > 0) {
        clearQuizState();
        resultBox.classList.add("show", "is-warn");
        resultBox.textContent = "还有第 " + missing.join("、") + " 题未作答，请全部完成后再提交。";
        const firstMissing = quizForm.querySelector("input[name='q" + missing[0] + "']");
        if (firstMissing) firstMissing.focus();
        return;
      }

      clearQuizState();

      let score = 0;
      QUESTIONS.forEach(function (q) {
        const checked = quizForm.querySelector("input[name='" + q.name + "']:checked");
        const item = checked ? checked.closest(".quizitem") : null;
        const isRight = checked && checked.value === q.answer;
        if (isRight) score += pointsPerQuestion;

        if (item) {
          item.classList.add(isRight ? "is-correct" : "is-wrong");
          const feedback = document.createElement("p");
          feedback.className = "quizfeedback";
          feedback.textContent = isRight ? "回答正确！" : "回答有误，正确答案：" + q.label;
          item.appendChild(feedback);
        }
      });

      const rounded = Math.round(score);
      const rank = rounded === 100 ? "校园非遗守护官" : rounded >= 60 ? "非遗好学徒" : "非遗初探者";
      const comment =
        rounded === 100
          ? "太棒了！你已荣获“校园非遗守护官”称号！"
          : rounded >= 60
            ? "表现优秀！对中华非遗有扎实了解，欢迎继续浏览其他频道。"
            : "继续加油！可以在传统工艺、戏曲曲艺与民俗节庆频道找到全部答案哦。";

      const scoreEl = document.createElement("span");
      scoreEl.className = "score";
      scoreEl.textContent = String(rounded);
      const rankEl = document.createElement("span");
      rankEl.className = "rank";
      rankEl.textContent = rank;
      resultBox.append("本次测验得分：", scoreEl, " / 100 分", rankEl, " " + comment);
      resultBox.classList.add("show");
    });

    quizForm.addEventListener("reset", function () {
      window.setTimeout(clearQuizState, 0);
    });
  }

  // 7. 双向交流留言板（安全 DOM 渲染 + 本地日期 + localStorage 容错）
  function initGuestbook() {
    const msgForm = document.getElementById("msgform");
    const msgList = document.getElementById("msglist");
    if (!msgForm && !msgList) return;

    const STORAGE_KEY = "shiyiluguestbook";
    const DEFAULT_MSGS = [
      {
        name: "林同学 · 中文系",
        topic: "昆曲赏析",
        text: "昆曲频道的音频和唱词赏析很有代入感，周末准备和社团同学一起排演《游园》选段！",
        time: "2026-12-05",
        likes: 12
      },
      {
        name: "陈同学 · 设计学院",
        topic: "传统工艺",
        text: "苏绣的劈丝和双面绣介绍非常清晰，给我的毕业设计纹样提取带来了很多灵感。",
        time: "2026-12-08",
        likes: 9
      }
    ];

    function cloneDefaults() {
      return DEFAULT_MSGS.map(function (item) {
        return {
          name: item.name,
          topic: item.topic,
          text: item.text,
          time: item.time,
          likes: item.likes
        };
      });
    }

    function formatLocalDate(date) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const d = String(date.getDate()).padStart(2, "0");
      return y + "-" + m + "-" + d;
    }

    function loadMsgs() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return cloneDefaults();
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return cloneDefaults();
        const normalized = parsed
          .filter(function (m) {
            return m && typeof m === "object" && typeof m.text === "string" && m.text.trim();
          })
          .map(function (m) {
            return {
              name: typeof m.name === "string" && m.name.trim() ? m.name : "热心访客",
              topic: typeof m.topic === "string" && m.topic.trim() ? m.topic : "互动交流",
              text: m.text,
              time: typeof m.time === "string" ? m.time : "",
              likes: typeof m.likes === "number" && Number.isFinite(m.likes) ? m.likes : 0
            };
          });
        return normalized.length > 0 ? normalized : cloneDefaults();
      } catch (err) {
        return cloneDefaults();
      }
    }

    function saveMsgs(list) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      } catch (err) {
        // 浏览器禁用或写满本地存储时降级为当前会话内存态
      }
    }

    let messages = loadMsgs();

    function renderMsgs() {
      if (!msgList) return;
      const fragment = document.createDocumentFragment();

      messages.forEach(function (msg, idx) {
        const item = document.createElement("article");
        item.className = "msgitem";

        const meta = document.createElement("div");
        meta.className = "msgmeta";

        const author = document.createElement("strong");
        author.textContent = msg.name;
        const topic = document.createElement("span");
        topic.className = "msgtopic";
        topic.textContent = msg.topic;
        author.appendChild(topic);

        const time = document.createElement("span");
        time.textContent = msg.time;

        meta.appendChild(author);
        meta.appendChild(time);

        const body = document.createElement("p");
        body.className = "msgbody";
        body.textContent = msg.text;

        const likeBtn = document.createElement("button");
        likeBtn.type = "button";
        likeBtn.className = "likebtn";
        likeBtn.setAttribute("data-idx", String(idx));
        likeBtn.setAttribute("aria-label", "为这条留言点赞");
        likeBtn.textContent = "赞 (" + msg.likes + ")";

        item.appendChild(meta);
        item.appendChild(body);
        item.appendChild(likeBtn);
        fragment.appendChild(item);
      });

      msgList.replaceChildren(fragment);
    }

    if (msgList) {
      renderMsgs();
      msgList.addEventListener("click", function (e) {
        const btn = e.target.closest(".likebtn");
        if (!btn) return;
        const idx = parseInt(btn.getAttribute("data-idx"), 10);
        if (Number.isNaN(idx) || idx < 0 || idx >= messages.length) return;
        messages[idx].likes += 1;
        saveMsgs(messages);
        btn.textContent = "赞 (" + messages[idx].likes + ")";
      });
    }

    if (msgForm) {
      const nameInput = document.getElementById("mname");
      const topicInput = document.getElementById("mtopic");
      const textInput = document.getElementById("mtext");
      const tip = document.getElementById("msgtip");
      const count = document.getElementById("mtextcount");

      if (textInput && count) {
        textInput.addEventListener("input", function () {
          count.textContent = textInput.value.length + " / 500";
        });
      }

      msgForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const name = nameInput ? nameInput.value.trim() : "";
        const topic = topicInput ? topicInput.value : "互动交流";
        const text = textInput ? textInput.value.trim() : "";

        if (tip) tip.classList.remove("is-ok");

        if (!name || !text) {
          if (tip) tip.textContent = "请完整填写昵称与留言内容后再提交。";
          if (!name && nameInput) nameInput.focus();
          else if (textInput) textInput.focus();
          return;
        }

        messages.unshift({
          name: name,
          topic: topic,
          text: text,
          time: formatLocalDate(new Date()),
          likes: 1
        });
        saveMsgs(messages);
        msgForm.reset();
        if (count && textInput) count.textContent = textInput.value.length + " / 500";
        renderMsgs();

        if (tip) {
          tip.classList.add("is-ok");
          tip.textContent = "提交成功！你的留言已实时展示在下方交流区。";
        }
      });
    }
  }

  // 8. 返回顶部
  function initBackToTop() {
    const backBtn = document.getElementById("backtop");
    if (!backBtn) return;
    let ticking = false;

    function updateVisibility() {
      backBtn.classList.toggle("show", window.scrollY > 320);
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateVisibility);
        }
      },
      { passive: true }
    );
    updateVisibility();

    backBtn.addEventListener("click", function () {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth"
      });
    });
  }

  // 9. 顶部阅读进度条
  function initReadBar() {
    const bar = document.querySelector(".readbar");
    if (!bar) return;
    let ticking = false;

    function update() {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  initMobileNav();
  initHeaderScroll();
  initSiteSearch();
  initCarousel();
  initTabs();
  initQuiz();
  initGuestbook();
  initBackToTop();
  initReadBar();
})();
