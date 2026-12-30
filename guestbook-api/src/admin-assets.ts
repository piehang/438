export const ADMIN_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>留言管理后台 - 拾遗录 · 中华非遗馆</title>
  <link rel="stylesheet" href="/admin/style.css">
</head>
<body>
  <main id="login-view" class="login-wrap">
    <section class="login-card" aria-labelledby="login-title">
      <div class="brand-mark" aria-hidden="true">遗</div>
      <h1 id="login-title">拾遗录 · 留言管理</h1>
      <p class="login-desc">请输入管理员口令（ADMIN_TOKEN）以管理留言墙内容。口令仅保存在当前标签页会话中，关闭即清除。</p>
      <form id="login-form" class="login-form" autocomplete="off">
        <label for="token-input" class="sr-only">管理员口令</label>
        <input id="token-input" type="password" placeholder="请输入管理员口令" required autocomplete="current-password">
        <button id="login-btn" type="submit" class="btn btn-primary">登录管理后台</button>
      </form>
      <p id="login-tip" class="tip" role="status" aria-live="polite"></p>
      <a class="back-link" href="https://zuo-ye.cc.cd/youth/guestbook.html" rel="noopener noreferrer">&larr; 返回拾遗录留言墙</a>
    </section>
  </main>

  <div id="admin-view" class="admin-shell" hidden>
    <header class="topbar">
      <div class="container topbar-inner">
        <div class="topbar-brand">
          <span class="brand-mark brand-mark-sm" aria-hidden="true">遗</span>
          <div>
            <h1>拾遗录 · 留言管理后台</h1>
            <p>guestbook-api.zuo-ye.cc.cd</p>
          </div>
        </div>
        <div class="topbar-actions">
          <a class="btn" href="https://zuo-ye.cc.cd/youth/guestbook.html" target="_blank" rel="noopener noreferrer">查看前台</a>
          <button id="refresh-btn" type="button" class="btn">刷新</button>
          <button id="logout-btn" type="button" class="btn btn-ghost">退出</button>
        </div>
      </div>
    </header>

    <main class="container main-content">
      <section class="stats-grid" aria-label="留言统计概览">
        <div class="stat-card">
          <span class="stat-label">总留言数</span>
          <strong id="stat-total" class="stat-value">-</strong>
        </div>
        <div class="stat-card">
          <span class="stat-label">累计点赞</span>
          <strong id="stat-likes" class="stat-value">-</strong>
        </div>
        <div class="stat-card stat-card-wide">
          <span class="stat-label">主题分布（点击可快速筛选）</span>
          <div id="stat-topics" class="topic-chips"></div>
        </div>
      </section>

      <section class="panel" aria-label="留言检索与管理">
        <form id="filter-form" class="toolbar">
          <input id="search-input" type="search" maxlength="100" placeholder="搜索昵称或留言内容..." aria-label="搜索留言">
          <select id="topic-select" aria-label="按主题筛选">
            <option value="">全部主题</option>
          </select>
          <button type="submit" class="btn btn-primary">查询</button>
          <button id="clear-btn" type="button" class="btn" hidden>重置</button>
        </form>

        <div class="bulkbar">
          <label class="select-all">
            <input id="select-all" type="checkbox">
            <span>全选当前页</span>
          </label>
          <div class="bulk-actions">
            <span id="status-tip" class="tip tip-inline" role="status" aria-live="polite"></span>
            <button id="batch-delete-btn" type="button" class="btn btn-danger" disabled>删除所选 (0)</button>
          </div>
        </div>

        <div id="message-list" class="message-list" aria-live="polite"></div>

        <nav class="pager" aria-label="留言分页">
          <button id="prev-btn" type="button" class="btn" disabled>上一页</button>
          <span id="page-info" class="page-info">第 1 / 1 页</span>
          <button id="next-btn" type="button" class="btn" disabled>下一页</button>
        </nav>
      </section>
    </main>
  </div>

  <script src="/admin/app.js"></script>
</body>
</html>
`;

export const ADMIN_CSS = `:root {
  --bg: #F7F4EF;
  --surface: #FFFFFF;
  --surface-warm: #EFEAE0;
  --primary: #8C2D25;
  --primary-dark: #6E211B;
  --text: #2C2926;
  --muted: #6B6258;
  --border: #DDD4C5;
  --danger: #9B2C2C;
  --danger-bg: #FAF0EE;
  --success: #35634B;
  --success-bg: #EEF4EF;
  --radius: 4px;
  --serif: "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif;
  --sans: "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif;
}

*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  background: var(--bg);
  color: var(--text);
  font-family: var(--sans);
  line-height: 1.6;
  min-height: 100vh;
}

[hidden] {
  display: none !important;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.container {
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 20px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font-family: inherit;
  font-size: 13.5px;
  text-decoration: none;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.btn:hover:not(:disabled) {
  border-color: var(--primary);
  color: var(--primary);
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--primary);
  border-color: var(--primary);
  color: #FFF;
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-dark);
  border-color: var(--primary-dark);
  color: #FFF;
}

.btn-danger {
  border-color: var(--danger);
  color: var(--danger);
  background: var(--surface);
}

.btn-danger:hover:not(:disabled) {
  background: var(--danger);
  color: #FFF;
}

.btn-ghost {
  background: transparent;
}

.brand-mark {
  width: 44px;
  height: 44px;
  border-radius: var(--radius);
  background: var(--primary);
  color: #FFF;
  font-family: var(--serif);
  font-size: 22px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 14px;
}

.brand-mark-sm {
  width: 36px;
  height: 36px;
  font-size: 18px;
  margin: 0;
  flex-shrink: 0;
}

.login-wrap {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.login-card {
  width: 100%;
  max-width: 420px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 34px 28px;
  text-align: center;
  box-shadow: 0 12px 32px -20px rgba(44, 41, 38, 0.25);
}

.login-card h1 {
  font-family: var(--serif);
  font-size: 22px;
  margin-bottom: 10px;
}

.login-desc {
  font-size: 13.5px;
  color: var(--muted);
  margin-bottom: 20px;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.login-form input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-family: inherit;
  font-size: 14px;
  color: var(--text);
  background: #FFF;
}

.login-form input:focus,
.toolbar input:focus,
.toolbar select:focus {
  outline: none;
  border-color: var(--primary);
}

.tip {
  margin-top: 12px;
  font-size: 13px;
  min-height: 20px;
  color: var(--muted);
  word-break: break-word;
}

.tip.is-error {
  color: var(--danger);
}

.tip.is-success {
  color: var(--success);
}

.tip-inline {
  margin-top: 0;
  min-height: auto;
}

.back-link {
  display: inline-block;
  margin-top: 16px;
  font-size: 13px;
  color: var(--muted);
  text-decoration: none;
}

.back-link:hover {
  color: var(--primary);
}

.topbar {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  padding: 14px 0;
}

.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.topbar-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.topbar-brand h1 {
  font-family: var(--serif);
  font-size: 19px;
  line-height: 1.25;
}

.topbar-brand p {
  font-size: 12px;
  color: var(--muted);
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.main-content {
  padding: 24px 20px 44px;
}

.stats-grid {
  display: grid;
  grid-template-columns: 160px 160px 1fr;
  gap: 14px;
  margin-bottom: 20px;
}

.stat-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 16px 18px;
}

.stat-label {
  display: block;
  font-size: 12.5px;
  color: var(--muted);
  margin-bottom: 6px;
}

.stat-value {
  font-family: var(--serif);
  font-size: 26px;
  color: var(--primary);
}

.topic-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.topic-chip {
  padding: 4px 10px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--bg);
  color: var(--text);
  font-family: inherit;
  font-size: 12.5px;
  cursor: pointer;
}

.topic-chip:hover,
.topic-chip.active {
  border-color: var(--primary);
  background: var(--surface-warm);
  color: var(--primary);
}

.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 18px 20px;
}

.toolbar {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.toolbar input[type="search"] {
  flex: 1 1 240px;
  padding: 8px 11px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-family: inherit;
  font-size: 14px;
  color: var(--text);
}

.toolbar select {
  min-width: 150px;
  padding: 8px 11px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-family: inherit;
  font-size: 14px;
  color: var(--text);
  background: #FFF;
}

.bulkbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 0;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  margin-bottom: 14px;
}

.select-all {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  cursor: pointer;
}

.bulk-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.message-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.msg-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.msg-row.is-selected {
  border-color: var(--primary);
  background: var(--surface-warm);
}

.msg-check {
  margin-top: 4px;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  cursor: pointer;
}

.msg-content {
  flex: 1;
  min-width: 0;
}

.msg-meta {
  display: flex;
  align-items: center;
  gap: 8px 12px;
  flex-wrap: wrap;
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 6px;
}

.msg-meta strong {
  color: var(--text);
}

.msg-topic {
  padding: 1px 7px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 12px;
  color: var(--primary);
}

.msg-text {
  font-size: 14px;
  white-space: pre-wrap;
  word-break: break-word;
}

.msg-actions {
  flex-shrink: 0;
}

.empty-state {
  padding: 32px 16px;
  text-align: center;
  color: var(--muted);
  border: 1px dashed var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  font-size: 14px;
}

.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
}

.page-info {
  font-size: 13.5px;
  color: var(--muted);
}

@media (max-width: 760px) {
  .stats-grid {
    grid-template-columns: 1fr 1fr;
  }

  .stat-card-wide {
    grid-column: 1 / -1;
  }

  .msg-row {
    flex-wrap: wrap;
  }

  .msg-actions {
    width: 100%;
    display: flex;
    justify-content: flex-end;
  }
}
`;

export const ADMIN_JS = `(function () {
  "use strict";

  const TOKEN_KEY = "shiyilu_admin_token";
  const PAGE_SIZE = 20;
  const BASE_TOPICS = ["家乡非遗推荐", "传统工艺交流", "戏曲民俗心得", "网站优化建议"];

  let memoryToken = "";
  let currentOffset = 0;
  let currentQuery = "";
  let currentTopic = "";
  let currentItems = [];
  let currentTotal = 0;
  let selectedIds = new Set();
  let busy = false;
  let loadSeq = 0;

  const loginView = document.getElementById("login-view");
  const adminView = document.getElementById("admin-view");
  const loginForm = document.getElementById("login-form");
  const tokenInput = document.getElementById("token-input");
  const loginBtn = document.getElementById("login-btn");
  const loginTip = document.getElementById("login-tip");
  const refreshBtn = document.getElementById("refresh-btn");
  const logoutBtn = document.getElementById("logout-btn");
  const statTotal = document.getElementById("stat-total");
  const statLikes = document.getElementById("stat-likes");
  const statTopics = document.getElementById("stat-topics");
  const filterForm = document.getElementById("filter-form");
  const searchInput = document.getElementById("search-input");
  const topicSelect = document.getElementById("topic-select");
  const clearBtn = document.getElementById("clear-btn");
  const selectAllEl = document.getElementById("select-all");
  const statusTip = document.getElementById("status-tip");
  const batchDeleteBtn = document.getElementById("batch-delete-btn");
  const messageList = document.getElementById("message-list");
  const prevBtn = document.getElementById("prev-btn");
  const nextBtn = document.getElementById("next-btn");
  const pageInfo = document.getElementById("page-info");

  function readToken() {
    if (memoryToken) return memoryToken;
    try {
      const saved = sessionStorage.getItem(TOKEN_KEY);
      if (saved) {
        memoryToken = saved;
        return saved;
      }
    } catch (err) {
      // sessionStorage 不可用时仅使用内存态
    }
    return "";
  }

  function saveToken(token) {
    memoryToken = token;
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
    } catch (err) {
      // 忽略存储异常
    }
  }

  function clearToken() {
    memoryToken = "";
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch (err) {
      // 忽略存储异常
    }
  }

  function setTip(el, text, tone) {
    if (!el) return;
    el.textContent = text || "";
    el.classList.remove("is-error", "is-success");
    if (tone === "error") el.classList.add("is-error");
    else if (tone === "success") el.classList.add("is-success");
  }

  function formatTime(raw) {
    if (typeof raw !== "string" || !raw.trim()) return "";
    const trimmed = raw.trim();
    if (/^\\d{4}-\\d{2}-\\d{2}$/.test(trimmed)) return trimmed;
    const d = new Date(trimmed);
    if (Number.isNaN(d.getTime())) return trimmed;
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function showLogin(message, tone) {
    adminView.hidden = true;
    loginView.hidden = false;
    selectedIds.clear();
    updateSelectionUi();
    setTip(loginTip, message || "", tone || "");
  }

  function showAdmin() {
    loginView.hidden = true;
    adminView.hidden = false;
    setTip(loginTip, "", "");
  }

  async function adminFetch(path, options, explicitToken) {
    const token = explicitToken !== undefined ? explicitToken : readToken();
    const headers = Object.assign({}, options && options.headers, {
      Authorization: "Bearer " + token
    });
    const resp = await fetch(path, Object.assign({}, options, { headers: headers }));
    let payload = null;
    try {
      payload = await resp.json();
    } catch (err) {
      payload = null;
    }

    if (resp.status === 401) {
      if (readToken() === token) {
        clearToken();
      }
      const err401 = new Error((payload && payload.error) || "口令无效或已失效，请重新登录。");
      err401.status = 401;
      throw err401;
    }
    if (resp.status === 503) {
      const err503 = new Error("服务端尚未配置 ADMIN_TOKEN，请先在 guestbook-api 目录执行 npx wrangler secret put ADMIN_TOKEN。");
      err503.status = 503;
      throw err503;
    }
    if (!resp.ok) {
      const errOther = new Error((payload && payload.error) || ("请求失败（HTTP " + resp.status + "）"));
      errOther.status = resp.status;
      throw errOther;
    }
    return payload;
  }

  function syncTopicOptions(statsTopics) {
    const prev = currentTopic;
    const seen = new Set();
    const merged = [];
    BASE_TOPICS.forEach(function (t) {
      if (!seen.has(t)) {
        seen.add(t);
        merged.push(t);
      }
    });
    statsTopics.forEach(function (entry) {
      if (entry && typeof entry.topic === "string" && entry.topic && !seen.has(entry.topic)) {
        seen.add(entry.topic);
        merged.push(entry.topic);
      }
    });
    if (prev && !seen.has(prev)) {
      seen.add(prev);
      merged.push(prev);
    }

    const frag = document.createDocumentFragment();
    const allOpt = document.createElement("option");
    allOpt.value = "";
    allOpt.textContent = "全部主题";
    frag.appendChild(allOpt);
    merged.forEach(function (t) {
      const opt = document.createElement("option");
      opt.value = t;
      opt.textContent = t;
      frag.appendChild(opt);
    });
    topicSelect.replaceChildren(frag);
    topicSelect.value = prev;
  }

  function renderStats(stats) {
    statTotal.textContent = String(stats.totalMessages || 0);
    statLikes.textContent = String(stats.totalLikes || 0);
    const topics = Array.isArray(stats.topics) ? stats.topics : [];
    syncTopicOptions(topics);

    const frag = document.createDocumentFragment();
    if (topics.length === 0) {
      const span = document.createElement("span");
      span.className = "tip tip-inline";
      span.textContent = "暂无主题数据";
      frag.appendChild(span);
    } else {
      topics.forEach(function (entry) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = currentTopic === entry.topic ? "topic-chip active" : "topic-chip";
        chip.textContent = entry.topic + " (" + entry.count + ")";
        chip.addEventListener("click", function () {
          if (busy) return;
          currentTopic = currentTopic === entry.topic ? "" : entry.topic;
          topicSelect.value = currentTopic;
          currentOffset = 0;
          updateClearBtn();
          loadAll();
        });
        frag.appendChild(chip);
      });
    }
    statTopics.replaceChildren(frag);
  }

  function updateClearBtn() {
    clearBtn.hidden = !currentQuery && !currentTopic;
  }

  function updateSelectionUi() {
    const count = selectedIds.size;
    batchDeleteBtn.disabled = busy || count === 0;
    batchDeleteBtn.textContent = "删除所选 (" + count + ")";
    const visibleCount = currentItems.length;
    selectAllEl.checked = visibleCount > 0 && count === visibleCount;
    selectAllEl.indeterminate = count > 0 && count < visibleCount;
  }

  function renderMessages() {
    const frag = document.createDocumentFragment();
    if (currentItems.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = currentQuery || currentTopic ? "没有找到符合筛选条件的留言。" : "当前暂无留言。";
      frag.appendChild(empty);
      messageList.replaceChildren(frag);
    } else {
      currentItems.forEach(function (msg) {
        const row = document.createElement("div");
        row.className = selectedIds.has(msg.id) ? "msg-row is-selected" : "msg-row";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "msg-check";
        checkbox.checked = selectedIds.has(msg.id);
        checkbox.setAttribute("aria-label", "选择留言 #" + msg.id);
        checkbox.addEventListener("change", function () {
          if (checkbox.checked) selectedIds.add(msg.id);
          else selectedIds.delete(msg.id);
          row.classList.toggle("is-selected", checkbox.checked);
          updateSelectionUi();
        });

        const content = document.createElement("div");
        content.className = "msg-content";

        const meta = document.createElement("div");
        meta.className = "msg-meta";

        const author = document.createElement("strong");
        author.textContent = msg.name;

        const topic = document.createElement("span");
        topic.className = "msg-topic";
        topic.textContent = msg.topic;

        const idTag = document.createElement("span");
        idTag.textContent = "#" + msg.id;

        const time = document.createElement("span");
        time.textContent = formatTime(msg.time);

        const likes = document.createElement("span");
        likes.textContent = "赞 " + msg.likes;

        meta.appendChild(author);
        meta.appendChild(topic);
        meta.appendChild(idTag);
        meta.appendChild(time);
        meta.appendChild(likes);

        const body = document.createElement("p");
        body.className = "msg-text";
        body.textContent = msg.text;

        content.appendChild(meta);
        content.appendChild(body);

        const actions = document.createElement("div");
        actions.className = "msg-actions";
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn btn-danger";
        delBtn.textContent = "删除";
        delBtn.disabled = busy;
        delBtn.addEventListener("click", function () {
          handleSingleDelete(msg.id);
        });
        actions.appendChild(delBtn);

        row.appendChild(checkbox);
        row.appendChild(content);
        row.appendChild(actions);
        frag.appendChild(row);
      });
      messageList.replaceChildren(frag);
    }

    const totalPages = Math.max(1, Math.ceil(currentTotal / PAGE_SIZE));
    const currentPage = Math.min(totalPages, Math.floor(currentOffset / PAGE_SIZE) + 1);
    pageInfo.textContent = "第 " + currentPage + " / " + totalPages + " 页（共 " + currentTotal + " 条）";
    prevBtn.disabled = busy || currentOffset <= 0;
    nextBtn.disabled = busy || currentOffset + currentItems.length >= currentTotal;
    updateSelectionUi();
  }

  async function loadAll(options) {
    const seq = ++loadSeq;
    const keepTip = options && options.keepTip;
    const overrideToken = options && options.overrideToken;
    const isLoginAttempt = Boolean((options && options.isLoginAttempt) || adminView.hidden);
    if (!keepTip && !isLoginAttempt) setTip(statusTip, "正在加载…", "");
    try {
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(currentOffset)
      });
      if (currentQuery) params.set("q", currentQuery);
      if (currentTopic) params.set("topic", currentTopic);

      let stats;
      let list;
      if (isLoginAttempt) {
        stats = await adminFetch("/api/admin/stats", { method: "GET" }, overrideToken);
        if (seq !== loadSeq) return false;
        if (overrideToken !== undefined) saveToken(overrideToken);
        list = await adminFetch("/api/admin/messages?" + params.toString(), { method: "GET" }, overrideToken);
        if (seq !== loadSeq) return false;
      } else {
        const results = await Promise.all([
          adminFetch("/api/admin/stats", { method: "GET" }),
          adminFetch("/api/admin/messages?" + params.toString(), { method: "GET" })
        ]);
        if (seq !== loadSeq) return false;
        stats = results[0];
        list = results[1];
      }
      const items = Array.isArray(list.items) ? list.items : [];
      currentTotal = typeof list.total === "number" ? list.total : items.length;

      if (items.length === 0 && currentOffset > 0 && currentTotal > 0) {
        currentOffset = Math.max(0, Math.floor((currentTotal - 1) / PAGE_SIZE) * PAGE_SIZE);
        return await loadAll({ keepTip: true });
      }

      currentItems = items;
      selectedIds.clear();
      renderStats(stats);
      renderMessages();
      if (!keepTip) setTip(statusTip, "", "");
      showAdmin();
      return true;
    } catch (err) {
      if (seq !== loadSeq) return false;
      if (isLoginAttempt || (err && (err.status === 401 || err.status === 503))) {
        showLogin(err instanceof Error ? err.message : "登录失败，请稍后重试。", "error");
        return false;
      }
      setTip(statusTip, err instanceof Error ? err.message : "加载失败，请稍后重试。", "error");
      return false;
    }
  }

  async function handleSingleDelete(id) {
    if (busy) return;
    if (!window.confirm("确定永久删除留言 #" + id + " 吗？此操作无法撤销。")) return;
    busy = true;
    renderMessages();
    try {
      await adminFetch("/api/messages/" + id, { method: "DELETE" });
      setTip(statusTip, "已删除留言 #" + id + "。", "success");
      await loadAll({ keepTip: true });
    } catch (err) {
      if (err && (err.status === 401 || err.status === 503)) {
        showLogin(err.message, "error");
        return;
      }
      setTip(statusTip, err instanceof Error ? err.message : "删除失败，请稍后再试。", "error");
    } finally {
      busy = false;
      renderMessages();
    }
  }

  async function handleBatchDelete() {
    if (busy || selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    if (!window.confirm("确定永久删除选中的 " + ids.length + " 条留言吗？此操作无法撤销。")) return;
    busy = true;
    renderMessages();
    try {
      const res = await adminFetch("/api/admin/messages/batch-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: ids })
      });
      const count = typeof (res && res.deletedCount) === "number" ? res.deletedCount : ids.length;
      setTip(statusTip, "已批量删除 " + count + " 条留言。", "success");
      await loadAll({ keepTip: true });
    } catch (err) {
      if (err && (err.status === 401 || err.status === 503)) {
        showLogin(err.message, "error");
        return;
      }
      setTip(statusTip, err instanceof Error ? err.message : "批量删除失败，请稍后再试。", "error");
    } finally {
      busy = false;
      renderMessages();
    }
  }

  loginForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const token = tokenInput.value.trim();
    if (!token) {
      setTip(loginTip, "请输入管理员口令。", "error");
      tokenInput.focus();
      return;
    }
    loginBtn.disabled = true;
    loginBtn.textContent = "验证中…";
    setTip(loginTip, "", "");
    try {
      const ok = await loadAll({ overrideToken: token, isLoginAttempt: true });
      if (ok) {
        tokenInput.value = "";
      }
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = "登录管理后台";
    }
  });

  logoutBtn.addEventListener("click", function () {
    loadSeq += 1;
    clearToken();
    currentItems = [];
    currentTotal = 0;
    currentOffset = 0;
    currentQuery = "";
    currentTopic = "";
    searchInput.value = "";
    topicSelect.value = "";
    updateClearBtn();
    showLogin("已安全退出管理后台。", "success");
  });

  refreshBtn.addEventListener("click", function () {
    if (busy) return;
    loadAll();
  });

  filterForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    currentQuery = searchInput.value.trim();
    currentTopic = topicSelect.value;
    currentOffset = 0;
    updateClearBtn();
    loadAll();
  });

  topicSelect.addEventListener("change", function () {
    if (busy) return;
    currentQuery = searchInput.value.trim();
    currentTopic = topicSelect.value;
    currentOffset = 0;
    updateClearBtn();
    loadAll();
  });

  clearBtn.addEventListener("click", function () {
    if (busy) return;
    searchInput.value = "";
    topicSelect.value = "";
    currentQuery = "";
    currentTopic = "";
    currentOffset = 0;
    updateClearBtn();
    loadAll();
  });

  selectAllEl.addEventListener("change", function () {
    if (selectAllEl.checked) {
      currentItems.forEach(function (m) { selectedIds.add(m.id); });
    } else {
      selectedIds.clear();
    }
    renderMessages();
  });

  batchDeleteBtn.addEventListener("click", handleBatchDelete);

  prevBtn.addEventListener("click", function () {
    if (currentOffset <= 0) return;
    currentOffset = Math.max(0, currentOffset - PAGE_SIZE);
    loadAll();
  });

  nextBtn.addEventListener("click", function () {
    if (currentOffset + currentItems.length >= currentTotal) return;
    currentOffset += PAGE_SIZE;
    loadAll();
  });

  if (readToken()) {
    loadAll();
  } else {
    showLogin("", "");
  }
})();
`;
