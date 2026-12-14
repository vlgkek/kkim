(function () {
  "use strict";
  var LANGS = ["ko", "en", "zh"];
  var KO_ERR = "회사명, 담당자, 이메일, 문의 내용을 입력하고 개인정보 수집에 동의해 주세요.";
  var CONTACT_EMAIL = "tzcorp@tz-corporation.com";
  var header = document.getElementById("header");
  var original = {}; // Korean text captured from the page
  var currentLang = "ko";

  /* ---------- Language ---------- */
  function capture() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-i18n");
      if (!(k in original)) original[k] = el.innerHTML;
    });
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":"), k = p[1];
        if (!(k in original)) original[k] = el.getAttribute(p[0]);
      });
    });
    original._title = document.title;
    original._desc = document.querySelector('meta[name="description"]').content;
  }

  function t(key) {
    var dict = window.I18N[currentLang];
    return (dict && key in dict) ? dict[key] : original[key];
  }

  function setLang(lang) {
    if (LANGS.indexOf(lang) < 0) lang = "ko";
    currentLang = lang;
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n"));
      if (v != null) el.innerHTML = v;
    });
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":"), v = t(p[1]);
        if (v != null) el.setAttribute(p[0], v);
      });
    });
    document.title = t("_title");
    document.querySelector('meta[name="description"]').content = t("_desc");
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.lang === lang ? "true" : "false");
    });
    try { localStorage.setItem("tzb-lang", lang); } catch (e) {}
    var url = new URL(location.href);
    if (lang === "ko") url.searchParams.delete("lang"); else url.searchParams.set("lang", lang);
    try { history.replaceState(null, "", url); } catch (e) {}
  }

  function initialLang() {
    var q = new URLSearchParams(location.search).get("lang");
    if (q) return q;
    try { var s = localStorage.getItem("tzb-lang"); if (s) return s; } catch (e) {}
    var n = (navigator.language || "ko").toLowerCase();
    if (n.indexOf("zh") === 0) return "zh";
    if (n.indexOf("ko") === 0) return "ko";
    return "en";
  }

  capture();
  setLang(initialLang());
  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.lang); });
  });

  /* ---------- Header & mobile menu ---------- */
  var menuBtn = document.getElementById("menuBtn");
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("is-solid", y > 40);
    document.getElementById("toTop").classList.toggle("show", y > 600);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  function closeMenu() {
    header.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
  }
  menuBtn.addEventListener("click", function () {
    var open = !header.classList.contains("is-open");
    header.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  document.querySelectorAll("#gnb a").forEach(function (a) { a.addEventListener("click", closeMenu); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
  document.getElementById("toTop").addEventListener("click", function () { window.scrollTo({ top: 0 }); });

  /* ---------- Business tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function selectTab(tab) {
    tabs.forEach(function (tb) {
      var on = tb === tab;
      tb.setAttribute("aria-selected", on ? "true" : "false");
      tb.tabIndex = on ? 0 : -1;
      document.getElementById(tb.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { selectTab(tab); });
    tab.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      var next = tabs[(i + d + tabs.length) % tabs.length];
      next.focus(); selectTab(next);
    });
  });

  /* ---------- Reveal on scroll ---------- */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Inquiry form (opens the visitor's mail app) ---------- */
  var form = document.getElementById("inquiry");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = form.elements;
    var ok = f.company.value.trim() && f.name.value.trim() && f.email.validity.valid &&
             f.email.value.trim() && f.message.value.trim() && document.getElementById("f-agree").checked;
    var msg = document.getElementById("formMsg");
    if (!ok) {
      msg.textContent = currentLang === "ko" ? KO_ERR : window.I18N[currentLang]["f.err"];
      msg.hidden = false;
      return;
    }
    msg.hidden = true;
    var subject = "[TZ Bitec] " + f.type.value + " - " + f.company.value.trim();
    var body = [
      t("f.company") + ": " + f.company.value.trim(),
      t("f.name") + ": " + f.name.value.trim(),
      t("f.email") + ": " + f.email.value.trim(),
      t("f.phone") + ": " + f.phone.value.trim(),
      t("f.type") + ": " + f.type.value,
      "",
      f.message.value.trim()
    ].join("\n");
    location.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  });

  document.getElementById("year").textContent = new Date().getFullYear();
})();
