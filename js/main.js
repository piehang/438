/* 拾遗录 · 中华非遗馆 交互脚本 */
(function () {
  "use strict";

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const isSubPage = document.body.getAttribute("data-depth") === "1";
  const pathPrefix = isSubPage ? "../" : "";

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

  // 1. 站内搜索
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
          link.href = pathPrefix + hit.url;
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
      } else if (e.key === "Enter" && searchBox.classList.contains("open")) {
        const firstLink = searchBox.querySelector("a");
        if (firstLink) {
          e.preventDefault();
          window.location.href = firstLink.href;
        }
      }
    });
    document.addEventListener("click", function (e) {
      if (!searchBox.contains(e.target) && e.target !== searchInput) {
        closeResults();
      }
    });
  }

  // 2. 首页轮播图（支持重置计时、悬停/聚焦暂停与键盘左右键）
  function initCarousel() {
    const carousel = document.querySelector(".carousel");
    if (!carousel) return;

    const slides = Array.from(carousel.querySelectorAll(".slide"));
    const dots = Array.from(carousel.querySelectorAll(".dot"));
    if (slides.length === 0) return;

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
      }, 5000);
    }

    function goTo(index) {
      showSlide(index);
      startAutoPlay();
    }

    const prevBtn = document.getElementById("prevslide");
    const nextBtn = document.getElementById("nextslide");
    if (prevBtn) prevBtn.addEventListener("click", function () { goTo(currentIndex - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { goTo(currentIndex + 1); });
    dots.forEach(function (dot, idx) {
      dot.addEventListener("click", function () { goTo(idx); });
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

  // 3. 选项卡切换（二十四节气四季切换，支持 ARIA 与方向键）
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

  // 4. 非遗知识闯关答题（漏题提醒 + 逐题正误反馈 + 重置重测）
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
      resultBox.textContent = "";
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

      const comment =
        score === 100
          ? "太棒了！你已荣获“校园非遗守护官”称号！"
          : score >= 60
            ? "表现优秀！对中华非遗有扎实了解，欢迎继续浏览其他频道。"
            : "继续加油！可以在传统工艺、戏曲曲艺与民俗节庆频道找到全部答案哦。";

      resultBox.classList.add("show");
      resultBox.textContent = "本次测验得分：" + score + " / 100 分。" + comment;
    });

    quizForm.addEventListener("reset", function () {
      clearQuizState();
    });
  }

  // 5. 双向交流留言板（Cloudflare Workers + D1 实时共享留言墙）
  function initGuestbook() {
    const msgForm = document.getElementById("msgform");
    const msgList = document.getElementById("msglist");
    if (!msgForm && !msgList) return;

    const API_BASE = "https://guestbook-api.zuo-ye.cc.cd";
    const VISITOR_STORAGE_KEY = "shiyilu_visitor_id";
    const VISITOR_ID_RE = /^[A-Za-z0-9_-]{8,128}$/;
    const PAGE_SIZE = 20;
    const REQUEST_TIMEOUT_MS = 12000;

    let memoryVisitorId = null;
    let messages = [];
    let total = 0;
    let isLoading = false;
    let isLoadingMore = false;
    let isSubmitting = false;
    let hasLoadedOnce = false;
    let pendingDuringInitial = [];
    let moreCreatedDelta = 0;
    let loadError = "";
    let loadMoreError = "";

    const tipEl = document.getElementById("msgtip");
    const submitBtn = msgForm ? msgForm.querySelector("button[type='submit']") : null;
    const defaultSubmitText = submitBtn ? submitBtn.textContent : "提交留言";

    function generateVisitorId() {
      if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
      }
      if (window.crypto && typeof window.crypto.getRandomValues === "function") {
        const bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        return Array.from(bytes, function (b) {
          return b.toString(16).padStart(2, "0");
        }).join("");
      }
      return "";
    }

    function getVisitorId() {
      try {
        const stored = localStorage.getItem(VISITOR_STORAGE_KEY);
        if (stored && VISITOR_ID_RE.test(stored)) return stored;
      } catch (err) {
        // 本地存储不可用时退回会话内存态
      }
      if (memoryVisitorId && VISITOR_ID_RE.test(memoryVisitorId)) {
        return memoryVisitorId;
      }
      const created = generateVisitorId();
      if (!created) return "";
      memoryVisitorId = created;
      try {
        localStorage.setItem(VISITOR_STORAGE_KEY, created);
      } catch (err) {
        // 忽略存储异常
      }
      return created;
    }

    function formatDisplayTime(raw) {
      if (typeof raw !== "string" || !raw.trim()) return "";
      const trimmed = raw.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
      const date = new Date(trimmed);
      if (Number.isNaN(date.getTime())) return "";
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const d = String(date.getDate()).padStart(2, "0");
      const hh = String(date.getHours()).padStart(2, "0");
      const mm = String(date.getMinutes()).padStart(2, "0");
      return y + "-" + m + "-" + d + " " + hh + ":" + mm;
    }

    function setTip(text, tone) {
      if (!tipEl) return;
      tipEl.textContent = text || "";
      tipEl.classList.remove("is-error", "is-success");
      if (tone === "error") tipEl.classList.add("is-error");
      else if (tone === "success") tipEl.classList.add("is-success");
    }

    async function requestJson(path, options) {
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timerId = controller
        ? setTimeout(function () {
            controller.abort();
          }, REQUEST_TIMEOUT_MS)
        : null;

      try {
        const headers = Object.assign({}, options && options.headers);
        const visitorId = getVisitorId();
        if (visitorId) headers["X-Visitor-Id"] = visitorId;

        const resp = await fetch(
          API_BASE + path,
          Object.assign({}, options, {
            headers: headers,
            signal: controller ? controller.signal : undefined
          })
        );

        let payload = null;
        try {
          payload = await resp.json();
        } catch (err) {
          payload = null;
        }

        if (!resp.ok) {
          const errMsg =
            payload && typeof payload.error === "string" && payload.error
              ? payload.error
              : "请求失败（HTTP " + resp.status + "），请稍后重试。";
          const apiError = new Error(errMsg);
          apiError.status = resp.status;
          throw apiError;
        }
        return payload;
      } catch (err) {
        if (err && err.name === "AbortError") {
          throw new Error("网络请求超时，请检查网络后重试。");
        }
        if (err && typeof err.status === "number") {
          throw err;
        }
        throw new Error("无法连接留言服务，请检查网络后重试。");
      } finally {
        if (timerId !== null) clearTimeout(timerId);
      }
    }

    function createRetryButton(label, onClick) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "msgretry";
      btn.textContent = label;
      btn.addEventListener("click", onClick);
      return btn;
    }

    function renderMsgs() {
      if (!msgList) return;
      const fragment = document.createDocumentFragment();

      if (isLoading && messages.length === 0) {
        const status = document.createElement("p");
        status.className = "msgstatus";
        status.textContent = "正在加载留言…";
        fragment.appendChild(status);
        msgList.replaceChildren(fragment);
        return;
      }

      if (loadError && !hasLoadedOnce) {
        const status = document.createElement("div");
        status.className = "msgstatus is-error";
        const text = document.createElement("p");
        text.textContent = loadError;
        status.appendChild(text);
        status.appendChild(
          createRetryButton("重新加载", function () {
            loadInitialMessages();
          })
        );
        fragment.appendChild(status);
        if (messages.length === 0) {
          msgList.replaceChildren(fragment);
          return;
        }
      }

      if (messages.length === 0) {
        const empty = document.createElement("p");
        empty.className = "msgstatus";
        empty.textContent = "暂无留言，欢迎写下你的第一条非遗故事！";
        fragment.appendChild(empty);
        msgList.replaceChildren(fragment);
        return;
      }

      messages.forEach(function (msg) {
        const item = document.createElement("div");
        item.className = "msgitem";

        const meta = document.createElement("div");
        meta.className = "msgmeta";

        const author = document.createElement("strong");
        author.textContent = msg.name + " · [" + msg.topic + "]";

        const time = document.createElement("span");
        time.textContent = formatDisplayTime(msg.time);

        meta.appendChild(author);
        meta.appendChild(time);

        const body = document.createElement("p");
        body.className = "msgbody";
        body.textContent = msg.text;

        const likeBtn = document.createElement("button");
        likeBtn.type = "button";
        likeBtn.className = msg.liked ? "likebtn is-liked" : "likebtn";
        likeBtn.setAttribute("data-id", String(msg.id));
        likeBtn.setAttribute("aria-pressed", msg.liked ? "true" : "false");
        likeBtn.disabled = Boolean(msg.liked);
        likeBtn.textContent = (msg.liked ? "已点赞" : "点赞") + " (" + msg.likes + ")";

        item.appendChild(meta);
        item.appendChild(body);
        item.appendChild(likeBtn);
        fragment.appendChild(item);
      });

      const remaining = Math.max(0, total - messages.length);
      if (remaining > 0 || loadMoreError) {
        const moreWrap = document.createElement("div");
        moreWrap.className = "msgmorewrap";

        if (loadMoreError) {
          const errP = document.createElement("p");
          errP.className = "msgmoreerror";
          errP.textContent = loadMoreError;
          moreWrap.appendChild(errP);
        }

        if (remaining > 0) {
          const moreBtn = document.createElement("button");
          moreBtn.type = "button";
          moreBtn.className = "msgmore";
          moreBtn.disabled = isLoadingMore;
          moreBtn.textContent = isLoadingMore
            ? "加载中…"
            : "加载更多（剩余 " + remaining + " 条）";
          moreBtn.addEventListener("click", function () {
            loadMoreMessages();
          });
          moreWrap.appendChild(moreBtn);
        }

        fragment.appendChild(moreWrap);
      }

      msgList.replaceChildren(fragment);
    }

    async function loadInitialMessages() {
      if (!msgList || isLoading) return;
      isLoading = true;
      loadError = "";
      loadMoreError = "";
      pendingDuringInitial = [];
      renderMsgs();

      try {
        const data = await requestJson("/api/messages?limit=" + PAGE_SIZE + "&offset=0", {
          method: "GET"
        });
        const incoming = Array.isArray(data && data.items) ? data.items : [];
        const incomingIds = new Set(
          incoming.map(function (m) {
            return m.id;
          })
        );
        const merged = [];
        const seenIds = new Set();
        let addedLocal = 0;

        pendingDuringInitial.forEach(function (item) {
          if (!seenIds.has(item.id)) {
            merged.push(item);
            seenIds.add(item.id);
            if (!incomingIds.has(item.id)) addedLocal += 1;
          }
        });
        incoming.forEach(function (item) {
          if (!seenIds.has(item.id)) {
            merged.push(item);
            seenIds.add(item.id);
          }
        });

        messages = merged;
        const serverTotal = typeof (data && data.total) === "number" ? data.total : incoming.length;
        total = Math.max(serverTotal + addedLocal, messages.length);
        hasLoadedOnce = true;
      } catch (err) {
        loadError = err instanceof Error ? err.message : "加载留言失败，请稍后重试。";
      } finally {
        pendingDuringInitial = [];
        isLoading = false;
        renderMsgs();
      }
    }

    async function loadMoreMessages() {
      if (!msgList || isLoadingMore || messages.length >= total) return;
      isLoadingMore = true;
      loadMoreError = "";
      moreCreatedDelta = 0;
      renderMsgs();

      try {
        const offset = messages.length;
        const data = await requestJson(
          "/api/messages?limit=" + PAGE_SIZE + "&offset=" + offset,
          { method: "GET" }
        );
        const incoming = Array.isArray(data && data.items) ? data.items : [];
        const existingIds = new Set(
          messages.map(function (m) {
            return m.id;
          })
        );
        incoming.forEach(function (item) {
          if (!existingIds.has(item.id)) {
            messages.push(item);
            existingIds.add(item.id);
          }
        });
        const serverTotal = typeof (data && data.total) === "number" ? data.total : messages.length;
        total = Math.max(serverTotal + moreCreatedDelta, messages.length);
      } catch (err) {
        loadMoreError = err instanceof Error ? err.message : "加载更多留言失败，请重试。";
      } finally {
        moreCreatedDelta = 0;
        isLoadingMore = false;
        renderMsgs();
      }
    }

    if (msgList) {
      loadInitialMessages();
      msgList.addEventListener("click", async function (e) {
        const btn = e.target.closest(".likebtn");
        if (!btn || btn.disabled) return;
        const id = parseInt(btn.getAttribute("data-id"), 10);
        if (!Number.isInteger(id) || id <= 0) return;

        btn.disabled = true;
        try {
          const data = await requestJson("/api/messages/" + id + "/like", {
            method: "POST"
          });
          const target = messages.find(function (m) {
            return m.id === id;
          });
          if (target) {
            if (typeof (data && data.likes) === "number") target.likes = data.likes;
            target.liked = true;
          }
          if (btn.isConnected) {
            btn.classList.add("is-liked");
            btn.setAttribute("aria-pressed", "true");
            const count =
              data && typeof data.likes === "number"
                ? data.likes
                : target
                  ? target.likes
                  : 0;
            btn.textContent = "已点赞 (" + count + ")";
          } else {
            renderMsgs();
          }
          if (data && data.alreadyLiked) {
            setTip("这条留言你已经点过赞啦。", "");
          }
        } catch (err) {
          if (btn.isConnected) btn.disabled = false;
          setTip(err instanceof Error ? err.message : "点赞失败，请稍后再试。", "error");
        }
      });
    }

    if (msgForm) {
      msgForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        if (isSubmitting) return;

        const nameInput = document.getElementById("mname");
        const topicInput = document.getElementById("mtopic");
        const textInput = document.getElementById("mtext");

        const name = nameInput ? nameInput.value.trim() : "";
        const topic = topicInput ? topicInput.value : "家乡非遗推荐";
        const text = textInput ? textInput.value.trim() : "";

        if (!name || !text) {
          setTip("请完整填写昵称与留言内容后再提交。", "error");
          if (!name && nameInput) nameInput.focus();
          else if (textInput) textInput.focus();
          return;
        }

        isSubmitting = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "提交中…";
        }
        setTip("", "");

        try {
          const data = await requestJson("/api/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: name, topic: topic, text: text })
          });

          msgForm.reset();
          if (data && data.item) {
            if (!hasLoadedOnce && !isLoading) {
              messages.unshift(data.item);
              total = Math.max(total + 1, messages.length);
              setTip("提交成功！你的留言已公开展示在下方交流区。", "success");
              loadInitialMessages();
              return;
            }
            if (isLoading) pendingDuringInitial.unshift(data.item);
            if (isLoadingMore) moreCreatedDelta += 1;
            const exists = messages.some(function (m) {
              return m.id === data.item.id;
            });
            if (!exists) {
              messages.unshift(data.item);
              total += 1;
            }
          }
          renderMsgs();
          setTip("提交成功！你的留言已公开展示在下方交流区。", "success");
        } catch (err) {
          setTip(err instanceof Error ? err.message : "提交失败，请稍后重试。", "error");
        } finally {
          isSubmitting = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = defaultSubmitText;
          }
        }
      });
    }
  }

  // 6. 返回顶部按钮
  function initBackToTop() {
    const backBtn = document.getElementById("backtop");
    if (!backBtn) return;

    function updateVisibility() {
      backBtn.classList.toggle("show", window.scrollY > 260);
    }

    window.addEventListener("scroll", updateVisibility, { passive: true });
    updateVisibility();

    backBtn.addEventListener("click", function () {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth"
      });
    });
  }

  initSiteSearch();
  initCarousel();
  initTabs();
  initQuiz();
  initGuestbook();
  initBackToTop();
})();
