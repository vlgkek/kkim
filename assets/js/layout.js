/* Shared layout for every page: header, sub-page banner and tabs, footer,
   language switch (KO / EN / 中文), mobile menu, reveal-on-scroll, inquiry form.
   Each page sets <body data-page="..."> with an id from SITEMAP below. */
(function () {
  "use strict";

  var SITEMAP = [
    { id: "company", ko: "회사소개", en: "Company", zh: "公司介绍", en2: "About TZ Bitec", sub: [
      { id: "greeting", href: "company.html", ko: "인사말", en: "Greeting", zh: "致辞" },
      { id: "overview", href: "overview.html", ko: "회사개요", en: "Overview", zh: "公司概况" },
      { id: "history", href: "history.html", ko: "연혁", en: "History", zh: "发展历程" },
      { id: "certification", href: "certification.html", ko: "인증·특허", en: "Certifications", zh: "认证·专利" },
      { id: "location", href: "location.html", ko: "오시는 길", en: "Location", zh: "交通指南" } ] },
    { id: "business", ko: "사업분야", en: "Business", zh: "业务领域", en2: "Business Areas", sub: [
      { id: "medical", href: "medical.html", ko: "의료가전 부품", en: "Medical Devices", zh: "医疗家电零部件" },
      { id: "appliance", href: "appliance.html", ko: "생활가전 부품", en: "Home Appliances", zh: "生活家电零部件" },
      { id: "automotive", href: "automotive.html", ko: "자동차 전장 부품", en: "Automotive", zh: "汽车电子零部件" } ] },
    { id: "mfg", ko: "제조·품질", en: "Manufacturing", zh: "制造·质量", en2: "Manufacturing & Quality", sub: [
      { id: "facility", href: "facility.html", ko: "생산공정", en: "Production", zh: "生产工艺" },
      { id: "quality", href: "quality.html", ko: "품질관리", en: "Quality", zh: "质量管理" },
      { id: "plants", href: "plants.html", ko: "1·2공장", en: "Plants", zh: "第一·第二工厂" } ] },
    { id: "customers", ko: "고객사", en: "Customers", zh: "客户", en2: "Customers & Network", sub: [
      { id: "clients", href: "customers.html", ko: "주요 고객사", en: "Customers", zh: "主要客户" },
      { id: "network", href: "network.html", ko: "글로벌 네트워크", en: "Global Network", zh: "全球网络" } ] },
    { id: "contact", ko: "문의하기", en: "Contact", zh: "联系我们", en2: "Contact Us", sub: [
      { id: "contact", href: "contact.html", ko: "견적·개발 문의", en: "Inquiry", zh: "询价·开发咨询" } ] }
  ];

  var UI = {
    ko: { home: "홈", inquiry: "견적 문의", menu: "메뉴", top: "맨 위로", skip: "본문 바로가기",
      addr1: "1공장: 충청남도 천안시 서북구 직산읍 정자1길 135", addr2: "2공장: 충청남도 천안시 서북구 성거읍 삼곡2길 71",
      company: "티지바이텍 주식회사 · 대표이사 김홍우, 김홍민", member: "TZ Corporation 그룹사",
      formErr: "회사명, 담당자, 이메일, 문의 내용을 입력하고 개인정보 수집에 동의해 주세요." },
    en: { home: "Home", inquiry: "Get a Quote", menu: "Menu", top: "Back to top", skip: "Skip to content",
      addr1: "Plant 1: 135 Jeongja 1-gil, Jiksan-eup, Seobuk-gu, Cheonan-si, Chungcheongnam-do, Korea",
      addr2: "Plant 2: 71 Samgok 2-gil, Seonggeo-eup, Seobuk-gu, Cheonan-si, Chungcheongnam-do, Korea",
      company: "TZ Bitec Co., Ltd. · CEO Kim Hong-woo, Kim Hong-min", member: "A member of TZ Corporation",
      formErr: "Please fill in company, name, email and message, and check the consent box." },
    zh: { home: "首页", inquiry: "询价", menu: "菜单", top: "回到顶部", skip: "跳到正文",
      addr1: "第一工厂：韩国忠清南道天安市西北区稷山邑亭子 1 街 135", addr2: "第二工厂：韩国忠清南道天安市西北区城居邑三谷 2 街 71",
      company: "TZ Bitec 株式会社 · 代表理事 Kim Hong-woo、Kim Hong-min", member: "TZ Corporation 集团成员",
      formErr: "请填写公司名称、联系人、邮箱和咨询内容，并勾选同意。" }
  };

  var CONTACT_EMAIL = "hmkim@tz-corporation.com";
  var LANGS = ["ko", "en", "zh"];
  var lang = "ko";
  var original = {};
  var page = document.body.getAttribute("data-page") || "home";

  function findPage(id) {
    for (var i = 0; i < SITEMAP.length; i++) {
      for (var j = 0; j < SITEMAP[i].sub.length; j++) {
        if (SITEMAP[i].sub[j].id === id) return { sec: SITEMAP[i], sub: SITEMAP[i].sub[j] };
      }
    }
    return null;
  }
  var here = findPage(page);

  function logo(cls) {
    return '<svg class="' + cls + '" viewBox="0 0 196 56" aria-hidden="true">' +
      '<polygon class="lb" points="13,6 26,6 13,50 0,50"/><polygon class="lb" points="33,6 46,6 33,50 20,50"/>' +
      '<polygon points="53,6 66,6 53,50 40,50" fill="#f0594b"/>' +
      '<line class="ld" x1="80" y1="8" x2="80" y2="48" stroke-width="1.5"/>' +
      '<text class="lw" x="94" y="26" font-family="Montserrat, sans-serif" font-weight="800" font-size="23">TZ</text>' +
      '<text class="lw" x="93" y="50" font-family="Montserrat, sans-serif" font-weight="400" font-size="22">Bitec</text></svg>';
  }
  function L(o) { return o[lang] || o.ko; }

  /* ---------- Header ---------- */
  function headerHTML() {
    var nav = SITEMAP.map(function (s) {
      var on = here && here.sec.id === s.id ? " is-on" : "";
      return '<li class="gnb-item' + on + '"><a class="gnb-1" href="' + s.sub[0].href + '">' + L(s) + '</a>' +
        '<ul class="gnb-2">' + s.sub.map(function (u) {
          return '<li><a href="' + u.href + '"' + (u.id === page ? ' aria-current="page"' : "") + ">" + L(u) + "</a></li>";
        }).join("") + "</ul></li>";
    }).join("");
    return '<a class="skip" href="#main">' + UI[lang].skip + '</a>' +
      '<div class="hd-in"><a class="logo" href="index.html" aria-label="TZ Bitec">' + logo("logo-svg") + "</a>" +
      '<nav class="gnb" aria-label="Main"><ul>' + nav + "</ul></nav>" +
      '<div class="hd-util"><a class="hd-cta" href="contact.html">' + UI[lang].inquiry + "</a>" +
      '<div class="lang" role="group" aria-label="Language">' +
      LANGS.map(function (l) { return '<button type="button" data-lang="' + l + '" aria-pressed="' + (l === lang) + '">' + { ko: "KOR", en: "ENG", zh: "中文" }[l] + "</button>"; }).join("") +
      '</div><button class="menu-btn" type="button" aria-expanded="false" aria-controls="mnav" aria-label="' + UI[lang].menu + '"><span></span></button></div></div>' +
      '<nav class="mnav" id="mnav" aria-label="Mobile">' + SITEMAP.map(function (s) {
        return '<div class="mnav-sec"><p class="mnav-1">' + L(s) + "</p><ul>" + s.sub.map(function (u) {
          return '<li><a href="' + u.href + '">' + L(u) + "</a></li>";
        }).join("") + "</ul></div>";
      }).join("") + "</nav>";
  }

  /* ---------- Sub-page banner and tabs ---------- */
  function subHTML() {
    if (!here) return "";
    var s = here.sec;
    return '<section class="subvis"><div class="ph ph-dark subvis-ph" data-ph="' + s.ko + ' 상단 배너 이미지" data-size="1920 × 480"></div>' +
      '<div class="wrap subvis-in"><p class="subvis-en">' + s.en2 + "</p><h1>" + L(s) + "</h1>" +
      '<p class="crumb"><a href="index.html">' + UI[lang].home + "</a> / " + L(s) + " / <span>" + L(here.sub) + "</span></p></div></section>" +
      (s.sub.length > 1 ? '<nav class="subtabs" aria-label="' + L(s) + '"><ul class="wrap">' + s.sub.map(function (u) {
        return '<li><a href="' + u.href + '"' + (u.id === page ? ' aria-current="page"' : "") + ">" + L(u) + "</a></li>";
      }).join("") + "</ul></nav>" : "");
  }

  /* ---------- Footer ---------- */
  function footerHTML() {
    var u = UI[lang];
    return '<div class="wrap"><div class="ft-top"><a class="logo" href="index.html" aria-label="TZ Bitec">' + logo("logo-svg") + "</a>" +
      '<ul class="ft-nav">' + SITEMAP.map(function (s) { return '<li><a href="' + s.sub[0].href + '">' + L(s) + "</a></li>"; }).join("") + "</ul></div>" +
      '<address>' + u.company + "<br>" + u.addr1 + "<br>" + u.addr2 + "<br>T. +82-41-584-9307 · F. +82-41-584-9309 · E. " + CONTACT_EMAIL + "</address>" +
      '<div class="ft-bottom"><span>© ' + new Date().getFullYear() + ' TZ Bitec Co., Ltd. All rights reserved.</span>' +
      '<a href="https://www.tz-corporation.com/" target="_blank" rel="noopener">' + u.member + " ↗</a></div></div>";
  }

  function renderChrome() {
    var hd = document.getElementById("hd"), sv = document.getElementById("subvis"), ft = document.getElementById("ft");
    if (hd) hd.innerHTML = headerHTML();
    if (sv) sv.innerHTML = subHTML();
    if (ft) ft.innerHTML = footerHTML();
    bindHeader();
  }

  /* ---------- Language ---------- */
  function capture() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-i18n"); if (!(k in original)) original[k] = el.innerHTML;
    });
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":"); if (!(p[1] in original)) original[p[1]] = el.getAttribute(p[0]);
      });
    });
    original._title = document.title;
  }
  function t(key) {
    var d = window.I18N && window.I18N[lang];
    return d && key in d ? d[key] : original[key];
  }
  function setLang(l) {
    lang = LANGS.indexOf(l) >= 0 ? l : "ko";
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n")); if (v != null) el.innerHTML = v;
    });
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":"), v = t(p[1]); if (v != null) el.setAttribute(p[0], v);
      });
    });
    var tk = "title." + page;
    document.title = (window.I18N && window.I18N[lang] && window.I18N[lang][tk]) || original._title;
    renderChrome();
    try { localStorage.setItem("tzb-lang", lang); } catch (e) {}
  }
  function initialLang() {
    var q = new URLSearchParams(location.search).get("lang"); if (q) return q;
    try { var s = localStorage.getItem("tzb-lang"); if (s) return s; } catch (e) {}
    var n = (navigator.language || "ko").toLowerCase();
    return n.indexOf("zh") === 0 ? "zh" : n.indexOf("ko") === 0 ? "ko" : "en";
  }

  /* ---------- Header behaviour ---------- */
  function bindHeader() {
    var hd = document.getElementById("hd"); if (!hd) return;
    hd.querySelectorAll(".lang button").forEach(function (b) {
      b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
    });
    var btn = hd.querySelector(".menu-btn");
    btn.addEventListener("click", function () {
      var open = !hd.classList.contains("is-open");
      hd.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("no-scroll", open);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var hd = document.getElementById("hd");
    if (hd && hd.classList.contains("is-open")) hd.querySelector(".menu-btn").click();
  });
  function onScroll() {
    var hd = document.getElementById("hd");
    if (hd) hd.classList.toggle("is-solid", window.scrollY > 30 || !document.querySelector(".hero"));
    var tt = document.getElementById("toTop"); if (tt) tt.classList.toggle("show", window.scrollY > 500);
  }

  /* ---------- Reveal ---------- */
  function reveal() {
    var items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { items.forEach(function (el) { el.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Inquiry form (opens the visitor's mail app) ---------- */
  function bindForm() {
    var form = document.getElementById("inquiry"); if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = form.elements, msg = document.getElementById("formMsg");
      var ok = f.company.value.trim() && f.name.value.trim() && f.email.value.trim() && f.email.validity.valid &&
        f.message.value.trim() && f.agree.checked;
      if (!ok) { msg.textContent = UI[lang].formErr; msg.hidden = false; return; }
      msg.hidden = true;
      var body = [t("f.company") + ": " + f.company.value.trim(), t("f.name") + ": " + f.name.value.trim(),
        t("f.email") + ": " + f.email.value.trim(), t("f.phone") + ": " + f.phone.value.trim(),
        t("f.type") + ": " + f.type.value, "", f.message.value.trim()].join("\n");
      location.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent("[TZ Bitec] " + f.type.value + " - " + f.company.value.trim()) +
        "&body=" + encodeURIComponent(body);
    });
  }

  /* ---------- Init ---------- */
  document.body.insertAdjacentHTML("beforeend",
    '<button class="to-top" id="toTop" type="button" aria-label="Top"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>');
  document.getElementById("toTop").addEventListener("click", function () { window.scrollTo({ top: 0 }); });
  capture();
  setLang(initialLang());
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  reveal();
  bindForm();
})();
