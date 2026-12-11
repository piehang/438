/* 拾遗录 · 中华非遗馆 交互脚本 */
(function () {
  // 1. 站内索引（相对路径根据页面深度自动拼接）
  var isSub = document.body.getAttribute("data-depth") === "1";
  var prefix = isSub ? "../" : "";
  var sitePages = [
    { title: "首页 · 拾遗录中华非遗馆", url: "index.html", kw: "首页 公告 非遗 推荐" },
    { title: "传统工艺总览", url: "craft/index.html", kw: "传统工艺 手工 匠心" },
    { title: "苏绣针韵 · 江南刺绣美学", url: "craft/suzhou.html", kw: "苏绣 刺绣 双面绣 针法" },
    { title: "景德镇手工制瓷技艺", url: "craft/porcelain.html", kw: "景德镇 青花瓷 陶瓷 七十二道工序" },
    { title: "戏曲曲艺总览", url: "opera/index.html", kw: "戏曲 曲艺 唱念做打" },
    { title: "京剧国粹与脸谱密码", url: "opera/peking.html", kw: "京剧 脸谱 生旦净丑 国粹" },
    { title: "昆曲雅韵 · 百戏之祖", url: "opera/kunqu.html", kw: "昆曲 水磨腔 牡丹亭 音频" },
    { title: "民俗节庆总览", url: "folk/index.html", kw: "民俗 节庆 传统节日" },
    { title: "二十四节气 · 时间哲学", url: "folk/solar.html", kw: "二十四节气 立春 清明 冬至 四季" },
    { title: "端午与春节传统民俗", url: "folk/dragon.html", kw: "端午 龙舟 春节 剪纸 年画" },
    { title: "茶道食韵总览", url: "tea/index.html", kw: "茶道 饮食 制茶 非遗美食" },
    { title: "中国茶道与潮汕工夫茶", url: "tea/gongfu.html", kw: "茶道 工夫茶 绿茶 乌龙茶 冲泡" },
    { title: "中华节令食韵与技艺", url: "tea/food.html", kw: "美食 粽子 月饼 饮食文化" },
    { title: "青春传承 · 非遗进校园", url: "youth/index.html", kw: "大学生 校园 文创 实践" },
    { title: "非遗知识趣味闯关测验", url: "youth/quiz.html", kw: "答题 测验 闯关 互动" },
    { title: "双向交流 · 在线留言与投稿", url: "youth/guestbook.html", kw: "留言板 反馈 投稿 联系方式" }
  ];

  var searchInput = document.getElementById("sitesearch");
  var searchBox = document.getElementById("searchresults");
  if (searchInput && searchBox) {
    searchInput.addEventListener("input", function () {
      var q = searchInput.value.trim().toLowerCase();
      if (!q) {
        searchBox.classList.remove("open");
        searchBox.innerHTML = "";
        return;
      }
      var hits = sitePages.filter(function (p) {
        return p.title.toLowerCase().indexOf(q) !== -1 || p.kw.toLowerCase().indexOf(q) !== -1;
      });
      if (hits.length === 0) {
        searchBox.innerHTML = "<div style='padding:8px;font-size:13px;color:#665E57;'>未找到相关非遗词条，试试“苏绣”“京剧”“节气”</div>";
      } else {
        searchBox.innerHTML = hits.slice(0, 6).map(function (h) {
          return "<a href='" + prefix + h.url + "'>" + h.title + "</a>";
        }).join("");
      }
      searchBox.classList.add("open");
    });
    document.addEventListener("click", function (e) {
      if (!searchBox.contains(e.target) && e.target !== searchInput) {
        searchBox.classList.remove("open");
      }
    });
  }

  // 2. 首页轮播图
  var slides = document.querySelectorAll(".slide");
  var dots = document.querySelectorAll(".dot");
  if (slides.length > 0) {
    var cur = 0;
    function showSlide(n) {
      cur = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle("active", i === cur); });
      dots.forEach(function (d, i) { d.classList.toggle("active", i === cur); });
    }
    var prevBtn = document.getElementById("prevslide");
    var nextBtn = document.getElementById("nextslide");
    if (prevBtn) prevBtn.addEventListener("click", function () { showSlide(cur - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { showSlide(cur + 1); });
    dots.forEach(function (d, i) { d.addEventListener("click", function () { showSlide(i); }); });
    setInterval(function () { showSlide(cur + 1); }, 5000);
  }

  // 3. 选项卡切换（二十四节气四季切换等）
  var tabBtns = document.querySelectorAll(".tabbtn");
  tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = btn.getAttribute("data-tab");
      tabBtns.forEach(function (b) { b.classList.remove("active"); });
      document.querySelectorAll(".tabpanel").forEach(function (p) {
        p.classList.toggle("active", p.id === target);
      });
      btn.classList.add("active");
    });
  });

  // 4. 非遗知识闯关答题
  var quizForm = document.getElementById("quizform");
  if (quizForm) {
    quizForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var answers = { q1: "b", q2: "a", q3: "c", q4: "b", q5: "a" };
      var score = 0;
      var total = 5;
      for (var k in answers) {
        var checked = quizForm.querySelector("input[name='" + k + "']:checked");
        if (checked && checked.value === answers[k]) score += 20;
      }
      var res = document.getElementById("quizresult");
      if (res) {
        var comment = score === 100 ? "太棒了！你已荣获“校园非遗守护官”称号！"
          : score >= 60 ? "表现优秀！对中华非遗有扎实了解，欢迎继续浏览其他频道。"
          : "继续加油！可以在传统工艺、戏曲曲艺与民俗节庆频道找到全部答案哦。";
        res.style.display = "block";
        res.innerHTML = "本次测验得分：" + score + " / 100 分。" + comment;
      }
    });
  }

  // 5. 双向交流留言板（localStorage 持久化）
  var msgForm = document.getElementById("msgform");
  var msgList = document.getElementById("msglist");
  var STORAGE_KEY = "shiyiluguestbook";
  var defaultMsgs = [
    { name: "林同学 · 中文系", topic: "昆曲赏析", text: "昆曲频道的音频和唱词赏析很有代入感，周末准备和社团同学一起排演《游园》选段！", time: "2026-12-05", likes: 12 },
    { name: "陈同学 · 设计学院", topic: "传统工艺", text: "苏绣的劈丝和双面绣介绍非常清晰，给我的毕业设计纹样提取带来了很多灵感。", time: "2026-12-08", likes: 9 }
  ];

  function loadMsgs() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : defaultMsgs.slice();
    } catch (err) {
      return defaultMsgs.slice();
    }
  }
  function renderMsgs() {
    if (!msgList) return;
    var list = loadMsgs();
    msgList.innerHTML = list.map(function (m, idx) {
      return "<div class='msgitem'><div class='msgmeta'><strong>" + m.name + " · [" + m.topic + "]</strong><span>" + m.time + "</span></div>"
        + "<p style='margin-bottom:8px;'>" + m.text + "</p>"
        + "<button class='likebtn' data-idx='" + idx + "'>点赞 (" + m.likes + ")</button></div>";
    }).join("");
    msgList.querySelectorAll(".likebtn").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = parseInt(b.getAttribute("data-idx"), 10);
        var arr = loadMsgs();
        arr[i].likes += 1;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); } catch (err) {}
        renderMsgs();
      });
    });
  }
  if (msgList) renderMsgs();
  if (msgForm) {
    msgForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("mname").value.trim() || "热心访客";
      var topic = document.getElementById("mtopic").value;
      var text = document.getElementById("mtext").value.trim();
      if (!text) return;
      var arr = loadMsgs();
      var today = new Date().toISOString().slice(0, 10);
      arr.unshift({ name: name, topic: topic, text: text, time: today, likes: 1 });
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); } catch (err) {}
      msgForm.reset();
      renderMsgs();
      var tip = document.getElementById("msgtip");
      if (tip) {
        tip.textContent = "提交成功！你的留言已实时展示在下方交流区。";
      }
    });
  }

  // 6. 返回顶部按钮
  var backBtn = document.getElementById("backtop");
  if (backBtn) {
    window.addEventListener("scroll", function () {
      backBtn.classList.toggle("show", window.scrollY > 260);
    });
    backBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
})();
