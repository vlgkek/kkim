#!/usr/bin/env node
/* Builds every page of the site and assets/js/i18n.js from the content below.
   Run:  node tools/build-pages.js
   Each text is written once as [Korean, English, Chinese]. Korean goes into the HTML,
   English and Chinese into assets/js/i18n.js. Photos are placeholder boxes for now:
   ph("what photo goes here", "recommended size"). */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");

/* ---------- helpers ---------- */
const DICT = { en: {}, zh: {} };
const KO = {};
function reg(key, v) {
  if (!Array.isArray(v) || v.length !== 3) throw new Error("need [ko,en,zh] for " + key);
  if (key in KO && (KO[key] !== v[0] || DICT.en[key] !== v[1] || DICT.zh[key] !== v[2])) throw new Error("key reused with other text: " + key);
  KO[key] = v[0]; DICT.en[key] = v[1]; DICT.zh[key] = v[2];
  return v[0];
}
/* <tag data-i18n="key" ...>Korean</tag> */
function T(tag, key, v, attrs) {
  return "<" + tag + ' data-i18n="' + key + '"' + (attrs ? " " + attrs : "") + ">" + reg(key, v) + "</" + tag + ">";
}
function ph(label, size, cls) {
  label = label.replace(/<br>/g, "&#10;");
  return '<div class="ph' + (cls ? " " + cls : "") + '" data-ph="' + label + '" data-size="' + size + '" aria-hidden="true"></div>';
}
function logo(file, name) { return '<li><img src="assets/img/logos/' + file + '.png" alt="' + name + '" loading="lazy"></li>'; }
function pageTitle(eyebrow, key, h2, p) {
  return '<div class="page-title reveal"><p class="eyebrow">' + eyebrow + "</p>" + T("h2", key + ".t", h2) +
    (p ? T("p", key + ".d", p) : "") + "</div>";
}
const enc = encodeURIComponent;
function maps(ko) {
  return '<div class="maps"><a href="https://map.naver.com/p/search/' + enc(ko) + '" target="_blank" rel="noopener">Naver Map</a>' +
    '<a href="https://map.kakao.com/?q=' + enc(ko) + '" target="_blank" rel="noopener">Kakao Map</a>' +
    '<a href="https://www.google.com/maps/search/?api=1&amp;query=' + enc(ko) + '" target="_blank" rel="noopener">Google Maps</a></div>';
}
const ICON = {
  flow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h11M11 3l4 4-4 4M20 17H9M13 13l-4 4 4 4"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
  flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18l-5-9V3"/><path d="M7.5 14h9"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19l7-7"/></svg>'
};
function feat(icon, key, t, d) {
  return '<li class="feat reveal"><span class="ic">' + ICON[icon] + "</span>" + T("h4", key + ".t", t) + T("p", key + ".d", d) + "</li>";
}
function card(key, img, size, t, d, cls) {
  return '<li class="card reveal">' + ph(img, size, cls) + T("h4", key + ".t", t) + T("p", key + ".d", d) + "</li>";
}

const ADDR1 = "충청남도 천안시 서북구 직산읍 정자1길 135";
const ADDR2 = "충청남도 천안시 서북구 성거읍 삼곡2길 71";

function ctaBand() {
  return '<section class="sec-tight"><div class="wrap"><div class="cta-band reveal"><div>' +
    T("h2", "cta.t", ["새 부품 개발이나 양산 견적이 필요하신가요?", "Need a new part developed or a production quote?", "需要开发新零部件或量产报价吗？"]) +
    T("p", "cta.d", ["품목, 예상 수량, 일정을 알려 주시면 담당자가 빠르게 답변드립니다.",
      "Tell us the item, expected volume and schedule, and our team will get back to you quickly.",
      "请告诉我们品名、预计数量和时间安排，负责人会尽快答复。"]) +
    '</div><div class="btns">' + T("a", "cta.b", ["견적·개발 문의", "Send an Inquiry", "询价·开发咨询"], 'class="btn btn-coral" href="contact.html"') +
    '<a class="btn btn-white" href="tel:+82415849307">T. 041-584-9307</a></div></div></div></section>';
}

/* ---------- page shell ---------- */
const PAGES = [];
function page(file, id, title, desc, body) { PAGES.push({ file, id, title, desc, body }); }

function shell(p) {
  const sub = p.id !== "home";
  const koTitle = reg("title." + p.id, p.title);
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${koTitle}</title>
<meta name="description" content="${reg("desc." + p.id, p.desc)}" data-i18n-attr="content:desc.${p.id}">
<meta name="theme-color" content="#0f1d40">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&family=Noto+Sans+KR:wght@400;500;700;800&family=Noto+Sans+SC:wght@400;500;700&display=swap">
<link rel="stylesheet" href="assets/css/site.css">
</head>
<body data-page="${p.id}">
<!-- Generated by tools/build-pages.js. Edit the content there, then run: node tools/build-pages.js -->
<header id="hd"></header>
${sub ? '<div id="subvis"></div>\n' : ""}<main id="main">
${p.body}
</main>
<footer id="ft"></footer>
<script src="assets/js/i18n.js"></script>
<script src="assets/js/layout.js"></script>
</body>
</html>
`;
}

/* =====================================================================
   HOME
   ===================================================================== */
page("index.html", "home",
  ["티지바이텍㈜ TZ Bitec | 의료·생활가전·자동차 전장 전자부품 제조", "TZ Bitec Co., Ltd. | Electronic Components for Medical, Home Appliance & Automotive", "TZ Bitec | 医疗·生活家电·汽车电子零部件制造"],
  ["TZ Corporation 그룹사 티지바이텍은 천안 1·2공장에서 의료가전·생활가전·자동차 전장용 PCBA, 와이어 하네스, 리모컨, 센서를 생산합니다.",
    "TZ Bitec, a TZ Corporation group company, makes PCBAs, wire harnesses, remote controls and sensors for medical devices, home appliances and vehicles at two plants in Cheonan, Korea.",
    "TZ Bitec 是 TZ Corporation 集团旗下企业，在韩国天安第一、第二工厂生产医疗家电、生活家电及汽车电子用 PCBA、线束、遥控器和传感器。"],
`<section class="hero">
  ${ph("메인 비주얼 — 공장 전경 또는 생산라인 사진 / 영상", "1920 × 1080", "ph-dark")}
  <div class="wrap hero-in">
    <p class="eyebrow">TZ Bitec · A member of TZ Corporation</p>
    <h1>Break the limits<br>of development</h1>
    ${T("p", "home.lead", ["의료가전·생활가전·자동차 전장의 핵심 전자부품을<br>천안 1·2공장에서 조립부터 검사·출하까지 직접 생산합니다.",
      "Key electronic components for medical devices, home appliances and vehicles —<br>assembled, tested and shipped from our two plants in Cheonan, Korea.",
      "医疗家电、生活家电与汽车电子的核心电子零部件，<br>在天安第一、第二工厂完成从组装到检验、出货的全过程。"])}
    <div class="hero-cta">
      ${T("a", "home.cta1", ["사업분야 보기", "Our Business", "查看业务领域"], 'class="btn btn-coral" href="medical.html"')}
      ${T("a", "home.cta2", ["견적·개발 문의", "Request a Quote", "询价·开发咨询"], 'class="btn btn-white" href="contact.html"')}
    </div>
  </div>
  <p class="scroll-cue" aria-hidden="true">SCROLL</p>
</section>

<section class="sec">
  <div class="wrap">
    <div class="head center reveal">
      <p class="eyebrow">Business</p>
      ${T("h2", "home.biz.t", ["사업분야", "Business Areas", "业务领域"])}
      ${T("p", "home.biz.d", ["고객사 완제품 안에 들어가는 핵심 전자부품을 세 분야에서 생산합니다.",
        "We produce the key electronic components inside our customers' finished products, in three fields.",
        "我们在三大领域生产客户整机产品中的核心电子零部件。"])}
    </div>
    <div class="biz-cards">
      <a class="biz-card reveal" href="medical.html">
        ${ph("의료가전 부품 대표 사진<br>(제어 보드 · 리모컨 · 투광기)", "800 × 1067")}
        <span class="num">01</span>
        ${T("h3", "biz.med", ["의료가전 부품", "Medical Device Parts", "医疗家电零部件"])}
        ${T("p", "home.biz.medD", ["온열·마사지 의료기기의 제어 보드, 리모컨, 투광기, 케이블", "Control boards, remote controls, light projectors and cables for thermal and massage medical devices", "温热·按摩医疗器械用控制板、遥控器、投光器和线缆"])}
        <span class="more">VIEW MORE</span>
      </a>
      <a class="biz-card reveal" href="appliance.html">
        ${ph("생활가전 부품 대표 사진<br>(정수기 · 공기청정기 PBA)", "800 × 1067")}
        <span class="num">02</span>
        ${T("h3", "biz.app", ["생활가전 부품", "Home Appliance Parts", "生活家电零部件"])}
        ${T("p", "home.biz.appD", ["정수기·공기청정기의 조작부·제어부 PBA, 리모컨, 디스플레이 보드", "Control and operation PBAs, remote controls and display boards for water and air purifiers", "净水器、空气净化器的操作面板与控制 PBA、遥控器、显示板"])}
        <span class="more">VIEW MORE</span>
      </a>
      <a class="biz-card reveal" href="automotive.html">
        ${ph("자동차 전장 부품 대표 사진<br>(오토라이트 센서 · 하네스)", "800 × 1067")}
        <span class="num">03</span>
        ${T("h3", "biz.auto", ["자동차 전장 부품", "Automotive Parts", "汽车电子零部件"])}
        ${T("p", "home.biz.autoD", ["오토라이트 센서, 온도 센서, 차량용 와이어 하네스", "Auto light sensors, temperature sensors and automotive wire harnesses", "自动灯光传感器、温度传感器、汽车线束"])}
        <span class="more">VIEW MORE</span>
      </a>
    </div>
  </div>
</section>

<section class="sec navy">
  <div class="wrap">
    <div class="head reveal">
      <p class="eyebrow">TZ Bitec in Numbers</p>
      ${T("h2", "home.num.t", ["숫자로 보는 티지바이텍", "TZ Bitec in numbers", "数字看 TZ Bitec"])}
    </div>
    <ul class="stats reveal">
      <li><strong>2016</strong>${T("span", "home.num.1", ["천안 공장 생산 개시", "Cheonan plant in production since", "天安工厂投产"])}</li>
      <li><strong>2${T("small", "home.num.u2", ["개", "", "座"])}</strong>${T("span", "home.num.2", ["천안 생산 공장", "plants in Cheonan", "天安生产工厂"])}</li>
      <li><strong>53${T("small", "home.num.u3", ["명", "", "名"])}</strong>${T("span", "home.num.3", ["임직원", "employees", "员工"])}</li>
      <li><strong>IATF</strong>${T("span", "home.num.4", ["16949 자동차 품질경영시스템", "16949 automotive quality management", "16949 汽车质量管理体系"])}</li>
    </ul>
  </div>
</section>

<section class="sec soft">
  <div class="wrap">
    <div class="head center reveal">
      <p class="eyebrow">Why TZ Bitec</p>
      ${T("h2", "home.why.t", ["티지바이텍을 선택하는 이유", "Why TZ Bitec", "选择 TZ Bitec 的理由"])}
    </div>
    <ul class="strengths">
      <li class="strength reveal">${ph("생산라인 사진", "400 × 400")}<div>
        ${T("h3", "why.1.t", ["사내 일관 생산", "In-house, end-to-end production", "厂内一体化生产"])}
        ${T("p", "why.1.d", ["부품 입고부터 조립, 검사, 출하까지 전 공정을 천안 공장에서 직접 관리합니다.", "From incoming parts to assembly, testing and shipping, we run every process ourselves at our Cheonan plants.", "从零部件入库到组装、检验、出货，所有工序均在天安工厂直接管理。"])}</div></li>
      <li class="strength reveal">${ph("품질 검사 사진", "400 × 400")}<div>
        ${T("h3", "why.2.t", ["자동차 수준의 품질 체계", "Automotive-grade quality system", "汽车级质量体系"])}
        ${T("p", "why.2.d", ["IATF 16949, ISO 9001, ISO 14001 인증을 티지바이텍 명의로 보유하고 있습니다.", "TZ Bitec holds IATF 16949, ISO 9001 and ISO 14001 certification in its own name.", "TZ Bitec 以本公司名义持有 IATF 16949、ISO 9001、ISO 14001 认证。"])}</div></li>
      <li class="strength reveal">${ph("연구소 · 특허 관련 사진", "400 × 400")}<div>
        ${T("h3", "why.3.t", ["자체 연구개발", "Our own R&amp;D", "自主研发"])}
        ${T("p", "why.3.d", ["2023년 기업부설연구소를 설립하고 센서 특허를 등록했습니다.", "We set up a corporate R&amp;D center in 2023 and have registered a sensor patent.", "2023 年成立企业附属研究所，并获得传感器专利注册。"])}</div></li>
      <li class="strength reveal">${ph("그룹 해외 법인 사진", "400 × 400")}<div>
        ${T("h3", "why.4.t", ["그룹 글로벌 네트워크", "Group global network", "集团全球网络"])}
        ${T("p", "why.4.d", ["TZ Corporation 그룹의 한국·중국·베트남 생산 법인과 함께 물량과 일정에 맞는 생산지를 제안합니다.", "Together with TZ Corporation's plants in Korea, China and Vietnam, we propose the right production site for your volume and schedule.", "与 TZ Corporation 集团在韩国、中国、越南的生产法人一起，根据产量和日程推荐合适的生产基地。"])}</div></li>
    </ul>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="head head-row reveal">
      <div><p class="eyebrow">Customers</p>${T("h2", "home.cus.t", ["함께하는 고객사", "Our Customers", "合作客户"])}</div>
      <a class="more" href="customers.html">VIEW MORE</a>
    </div>
    <ul class="logos reveal">
      ${logo("ceragem", "Ceragem")}${logo("coway", "Coway")}${logo("nidec", "Nidec Mobility Korea")}${logo("koreahitek", "Korea Hitek")}
    </ul>
  </div>
</section>

${ctaBand()}`);

/* =====================================================================
   COMPANY
   ===================================================================== */
page("company.html", "greeting",
  ["인사말 | 티지바이텍㈜", "Greeting | TZ Bitec", "致辞 | TZ Bitec"],
  ["티지바이텍 대표이사 인사말", "A message from the CEOs of TZ Bitec", "TZ Bitec 代表理事致辞"],
`<section class="sec">
  <div class="wrap">
    ${pageTitle("CEO Message", "greet", ["인사말", "Greeting", "致辞"])}
    <div class="split">
      ${ph("대표이사 사진", "800 × 1000", "ratio-34")}
      <div class="reveal">
        ${T("h3", "greet.h", ["정직하게 만들고,<br><em>끝까지 책임지는</em> 파트너", "Made honestly,<br>a partner <em>responsible to the end</em>", "诚实制造，<br><em>负责到底</em>的合作伙伴"])}
        ${T("p", "greet.p1", ["티지바이텍 홈페이지를 찾아 주셔서 감사합니다.", "Thank you for visiting TZ Bitec.", "感谢您访问 TZ Bitec 网站。"])}
        ${T("p", "greet.p2", ["티지바이텍은 2016년 천안 공장에서 생산을 시작해 2020년 법인으로 출범한 TZ Corporation 그룹의 한국 생산 법인입니다. 의료가전과 생활가전의 제어 기판과 리모컨, 와이어 하네스, 그리고 자동차용 센서까지 고객의 제품 안에 들어가는 전자부품을 만들고 있습니다.",
          "TZ Bitec is the Korean manufacturing company of the TZ Corporation group. Production began at our Cheonan plant in 2016, and the company was incorporated in 2020. We make the electronic components that go inside our customers' products: control boards, remote controls and wire harnesses for medical and home appliances, and sensors for vehicles.",
          "TZ Bitec 是 TZ Corporation 集团在韩国的生产法人，2016 年在天安工厂开始生产，2020 年成立法人。我们生产装入客户产品中的电子零部件：医疗家电与生活家电的控制板、遥控器、线束，以及汽车用传感器。"])}
        ${T("p", "greet.p3", ["2023년에는 기업부설연구소를 세워 센서 기술을 직접 개발하기 시작했고, 2025년에는 2공장을 가동하며 생산 능력을 넓혔습니다.",
          "In 2023 we set up a corporate R&amp;D center to develop sensor technology ourselves, and in 2025 we expanded our capacity by starting production at Plant 2.",
          "2023 年我们成立企业附属研究所，开始自主开发传感器技术；2025 年第二工厂投产，进一步扩大了产能。"])}
        ${T("p", "greet.p4", ["고객이 요구하는 품질과 납기를 지키는 것, 그것이 저희가 일하는 기준입니다. 앞으로도 믿고 맡길 수 있는 파트너가 되겠습니다. 감사합니다.",
          "Keeping the quality and delivery dates our customers ask for is the standard we work by. We will keep being a partner you can rely on. Thank you.",
          "守住客户要求的质量与交期，是我们工作的标准。今后我们也将继续做值得信赖的合作伙伴。谢谢。"])}
        <p class="sign">${T("span", "greet.sign", ["티지바이텍㈜ 대표이사", "CEOs, TZ Bitec Co., Ltd.", "TZ Bitec 株式会社 代表理事"])}${T("strong", "greet.names", ["김홍우 · 김홍민", "Kim Hong-woo · Kim Hong-min", "Kim Hong-woo · Kim Hong-min"])}</p>
      </div>
    </div>
  </div>
</section>

<section class="sec soft">
  <div class="wrap">
    <div class="head center reveal">
      <p class="eyebrow">Core Values</p>
      ${T("h2", "val.t", ["TZ 그룹 핵심가치", "TZ Group Core Values", "TZ 集团核心价值"])}
    </div>
    <ul class="values">
      <li class="value reveal">${ph("핵심가치 이미지 1", "800 × 500")}<div class="body"><p class="k">Customer Value</p>
        ${T("h3", "val.1.t", ["최고의 고객가치 실현", "Customer Value First", "实现客户价值最大化"])}
        ${T("p", "val.1.d", ["품질보증과 납기 준수, 고객의 다양한 요구에 바로 응답하는 실천 경영", "Quality assurance, on-time delivery and fast response to every customer need", "保证质量、遵守交期，迅速响应客户的多样化需求"])}</div></li>
      <li class="value reveal">${ph("핵심가치 이미지 2", "800 × 500")}<div class="body"><p class="k">Integrity</p>
        ${T("h3", "val.2.t", ["정도경영 실천", "Integrity", "践行正道经营"])}
        ${T("p", "val.2.d", ["정직하고 공정하며 투명한 경영으로 믿고 맡길 수 있는 협력사", "Honest, fair and transparent management you can rely on", "以诚实、公正、透明的经营赢得信赖"])}</div></li>
      <li class="value reveal">${ph("핵심가치 이미지 3", "800 × 500")}<div class="body"><p class="k">People</p>
        ${T("h3", "val.3.t", ["인재경영 실천", "People", "践行人才经营"])}
        ${T("p", "val.3.d", ["시장의 변화를 읽고 이끄는, 실행력 있는 인재 육성", "Developing people who read market change, lead it and act on it", "培养洞察并引领市场变化、执行力强的人才"])}</div></li>
    </ul>
  </div>
</section>`);

const SPEC = [
  ["ov.name", ["회사명", "Company", "公司名称"], ["티지바이텍 주식회사 (TZ Bitec Co., Ltd.)", "TZ Bitec Co., Ltd.", "TZ Bitec 株式会社 (TZ Bitec Co., Ltd.)"]],
  ["ov.ceo", ["대표이사", "CEO", "代表理事"], ["김홍우, 김홍민 (각자대표)", "Kim Hong-woo, Kim Hong-min (Co-CEOs)", "Kim Hong-woo、Kim Hong-min（共同代表）"]],
  ["ov.est", ["설립일", "Founded", "成立"], ["2020년 10월 (천안 공장 2016년 9월 가동)", "October 2020 (Cheonan plant operating since September 2016)", "2020 年 10 月（天安工厂 2016 年 9 月投产）"]],
  ["ov.cap", ["자본금", "Capital", "注册资本"], ["19억 9천만 원", "KRW 1.99 billion", "19.9 亿韩元"]],
  ["ov.staff", ["임직원", "Employees", "员工"], ["53명", "53", "53 名"]],
  ["ov.biz", ["주요 사업", "Business", "主营业务"], ["자동차 부품 및 의료가전 전자부품 제조, 전기·전자부품 수출입", "Automotive parts and medical-appliance electronic components; import and export of electrical and electronic parts", "汽车零部件、医疗家电电子零部件制造，电气电子零部件进出口"]],
  ["ov.items", ["주요 품목", "Products", "主要产品"], ["PCBA(제어 보드), 리모컨, 와이어 하네스·케이블, 투광기, 오토라이트 센서, 온도 센서", "PCBAs (control boards), remote controls, wire harnesses and cables, light projectors, auto light sensors, temperature sensors", "PCBA（控制板）、遥控器、线束·线缆、投光器、自动灯光传感器、温度传感器"]],
  ["ov.cert", ["인증", "Certifications", "认证"], ["IATF 16949:2016 · ISO 9001:2015 · ISO 14001:2015", "IATF 16949:2016 · ISO 9001:2015 · ISO 14001:2015", "IATF 16949:2016 · ISO 9001:2015 · ISO 14001:2015"]],
  ["ov.p1", ["1공장", "Plant 1", "第一工厂"], [ADDR1, "135 Jeongja 1-gil, Jiksan-eup, Seobuk-gu, Cheonan-si, Chungcheongnam-do, Korea", "韩国忠清南道天安市西北区稷山邑亭子 1 街 135"]],
  ["ov.p2", ["2공장", "Plant 2", "第二工厂"], [ADDR2, "71 Samgok 2-gil, Seonggeo-eup, Seobuk-gu, Cheonan-si, Chungcheongnam-do, Korea", "韩国忠清南道天安市西北区城居邑三谷 2 街 71"]],
  ["ov.tel", ["연락처", "Contact", "联系方式"], ["T. 041-584-9307 · F. 041-584-9309", "T. +82-41-584-9307 · F. +82-41-584-9309", "电话 +82-41-584-9307 · 传真 +82-41-584-9309"]]
];
page("overview.html", "overview",
  ["회사개요 | 티지바이텍㈜", "Overview | TZ Bitec", "公司概况 | TZ Bitec"],
  ["티지바이텍 회사개요: 설립, 자본금, 임직원, 사업 분야, 인증", "TZ Bitec at a glance: founding, capital, staff, business and certifications", "TZ Bitec 公司概况：成立、注册资本、员工、业务与认证"],
`<section class="sec">
  <div class="wrap">
    ${pageTitle("Overview", "ov", ["회사개요", "Company Overview", "公司概况"])}
    <div class="split">
      ${ph("회사 전경 사진 (1공장 또는 2공장 외관)", "1200 × 800", "ratio-32")}
      <div class="reveal">
        ${T("h3", "ov.h", ["TZ Corporation 그룹의<br><em>한국 생산 법인</em>", "The Korean manufacturing company<br>of <em>the TZ Corporation group</em>", "TZ Corporation 集团的<br><em>韩国生产法人</em>"])}
        ${T("p", "ov.lead", ["티지바이텍은 2002년 설립된 TZ Corporation 그룹의 한국 생산 법인입니다. 그룹이 20년 넘게 쌓아 온 전자부품 제조 노하우를 바탕으로, 국내 고객사에 가장 가까운 곳에서 빠르고 정확하게 부품을 공급합니다.",
          "TZ Bitec is the Korean manufacturing company of the TZ Corporation group, founded in 2002. Built on more than 20 years of group expertise in electronics manufacturing, we supply components quickly and precisely, right next to our customers in Korea.",
          "TZ Bitec 是创立于 2002 年的 TZ Corporation 集团在韩国的生产法人。凭借集团 20 余年积累的电子零部件制造经验，我们在离韩国客户最近的地方快速、精准地供应零部件。"])}
        <dl class="kv">
          <div><dt>${T("span", "ov.k1", ["설립", "Founded", "成立"])}</dt><dd>2020.10</dd></div>
          <div><dt>${T("span", "ov.k2", ["임직원", "Employees", "员工"])}</dt><dd>53${T("small", "ov.k2u", ["명", "", "名"])}</dd></div>
          <div><dt>${T("span", "ov.k3", ["자본금", "Capital", "注册资本"])}</dt><dd>${T("span", "ov.k3v", ["19.9<small>억 원</small>", "1.99<small> bn KRW</small>", "19.9<small> 亿韩元</small>"])}</dd></div>
          <div><dt>${T("span", "ov.k4", ["생산 공장", "Plants", "生产工厂"])}</dt><dd>2${T("small", "ov.k4u", ["개", "", "座"])}</dd></div>
        </dl>
      </div>
    </div>
  </div>
</section>

<section class="sec soft">
  <div class="wrap">
    ${T("h3", "ov.spec", ["기업 정보", "Company Information", "企业信息"], 'class="title-line reveal"')}
    <dl class="spec reveal">
      ${SPEC.map(([k, dt, dd]) => "<div>" + T("dt", k, dt) + T("dd", k + "V", dd) + "</div>").join("\n      ")}
    </dl>
  </div>
</section>`);

const HIST = [
  { years: "2023 — 2025", key: "hg1", tag: ["자동차 전장 진출과 2공장 가동", "Into automotive, and Plant 2", "进军汽车电子，第二工厂投产"], img: "2공장 외관 또는 준공 사진", items: [
    ["2025.09", "h.2509", ["천안 성거읍 2공장 설립 및 생산 개시", "Plant 2 established in Seonggeo-eup, Cheonan; production started", "天安城居邑第二工厂成立并投产"], true],
    ["2024.03", "h.2403", ["코리아하이텍㈜ 협력사 등록", "Registered as a supplier to Korea Hitek", "成为 Korea Hitek 供应商"]],
    ["2023.07", "h.2307", ["센서 특허 등록 · 니덱모빌리티코리아㈜ 협력사 등록 및 납품 개시", "Sensor patent registered · Registered as a supplier to Nidec Mobility Korea; deliveries started", "传感器专利注册 · 成为 Nidec Mobility Korea 供应商并开始供货"], true],
    ["2023.05", "h.2305", ["㈜임피단스코리아 지분 20% 취득 (RF 센서, 기판 레벨 센서)", "Acquired a 20% stake in Impedans Korea (RF sensors, board-level sensors)", "取得 Impedans Korea 20% 股份（RF 传感器、板级传感器）"]],
    ["2023.01", "h.2301", ["기업부설연구소 설립 · 센서류 특허 3건 출원", "Corporate R&amp;D center established · 3 sensor patent applications filed", "成立企业附属研究所 · 申请 3 项传感器专利"]]] },
  { years: "2020 — 2022", key: "hg2", tag: ["법인 설립과 자가공장 입주", "Incorporation and our own plant", "法人成立，入驻自有工厂"], img: "1공장 외관 사진", items: [
    ["2022.10", "h.2210", ["벤처기업 인증", "Certified as a venture company", "获得风险企业认证"]],
    ["2022.08", "h.2208", ["스마트팩토리(ERP) 지원사업 선정 (충남테크노파크)", "Selected for the Smart Factory (ERP) program (Chungnam Techno Park)", "入选智能工厂（ERP）支持项目（忠南科技园）"]],
    ["2021.10", "h.2110", ["천안 직산읍 자가공장(1공장) 입주", "Moved into our own plant (Plant 1) in Jiksan-eup, Cheonan", "入驻天安稷山邑自有工厂（第一工厂）"], true],
    ["2020.10", "h.2010", ["티지바이텍 주식회사 설립 · 세라젬, 코웨이 협력사 등록", "TZ Bitec Co., Ltd. founded · Registered as a supplier to Ceragem and Coway", "TZ Bitec 株式会社成立 · 成为 Ceragem、Coway 供应商"], true]] },
  { years: "2016", key: "hg3", tag: ["천안에서 시작", "It began in Cheonan", "起步于天安"], img: "초기 천안 공장 사진", items: [
    ["2016.09", "h.1609", ["TZ Corporation 천안 공장 설립 및 생산 개시 · 세라젬 협력사 등록", "TZ Corporation Cheonan plant established and production started · Registered as a Ceragem supplier", "TZ Corporation 天安工厂成立并投产 · 成为 Ceragem 供应商"], true]] }
];
page("history.html", "history",
  ["연혁 | 티지바이텍㈜", "History | TZ Bitec", "发展历程 | TZ Bitec"],
  ["2016년 천안 공장 가동부터 2025년 2공장까지, 티지바이텍의 연혁", "TZ Bitec's history, from the Cheonan plant in 2016 to Plant 2 in 2025", "TZ Bitec 发展历程：从 2016 年天安工厂投产到 2025 年第二工厂"],
`<section class="sec">
  <div class="wrap">
    ${pageTitle("History", "hist", ["연혁", "History", "发展历程"], ["2016년 천안 공장 가동 이후 티지바이텍이 걸어온 길입니다.", "The road TZ Bitec has travelled since the Cheonan plant started in 2016.", "自 2016 年天安工厂投产以来，TZ Bitec 走过的路。"])}
    ${HIST.map(g => `<div class="tl-group">
      <div class="tl-head reveal"><h3>${g.years}</h3>${T("p", g.key, g.tag)}${ph(g.img, "640 × 480", "ratio-43")}</div>
      <ol class="tl reveal">
        ${g.items.map(([d, k, v, key]) => '<li' + (key ? ' class="key"' : "") + '><time>' + d + "</time>" + T("p", k, v) + "</li>").join("\n        ")}
      </ol>
    </div>`).join("\n    ")}
  </div>
</section>`);

const CERTS = [
  ["IATF 16949:2016", "cert.1", ["자동차 산업 품질경영시스템", "Automotive quality management system", "汽车行业质量管理体系"]],
  ["ISO 9001:2015", "cert.2", ["품질경영시스템", "Quality management system", "质量管理体系"]],
  ["ISO 14001:2015", "cert.3", ["환경경영시스템", "Environmental management system", "环境管理体系"]]
];
page("certification.html", "certification",
  ["인증·특허 | 티지바이텍㈜", "Certifications | TZ Bitec", "认证·专利 | TZ Bitec"],
  ["티지바이텍 인증 현황: IATF 16949, ISO 9001, ISO 14001, 벤처기업, 기업부설연구소, 특허", "TZ Bitec certifications: IATF 16949, ISO 9001, ISO 14001, venture company, R&D center, patent", "TZ Bitec 认证：IATF 16949、ISO 9001、ISO 14001、风险企业、企业附属研究所、专利"],
`<section class="sec">
  <div class="wrap">
    ${pageTitle("Certifications", "certp", ["인증·특허", "Certifications &amp; Patents", "认证·专利"], ["IATF 16949, ISO 9001, ISO 14001 인증을 티지바이텍 명의로 보유하고 있습니다.", "TZ Bitec holds IATF 16949, ISO 9001 and ISO 14001 certification in its own name.", "TZ Bitec 以本公司名义持有 IATF 16949、ISO 9001、ISO 14001 认证。"])}
    ${T("h3", "certp.sys", ["경영시스템 인증", "Management System Certifications", "管理体系认证"], 'class="title-line reveal"')}
    <ul class="certs">
      ${CERTS.map(([n, k, v]) => '<li class="cert reveal">' + ph(n + " 인증서 스캔", "600 × 800") + "<h4>" + n + "</h4>" + T("p", k, v) + "</li>").join("\n      ")}
    </ul>
    ${T("h3", "certp.etc", ["기업 인증 · 특허", "Company Certifications &amp; Patents", "企业认证 · 专利"], 'class="title-line reveal" style="margin-top:96px"')}
    <ul class="certs">
      <li class="cert reveal">${ph("벤처기업 확인서 스캔", "600 × 800")}${T("h4", "cert.4.t", ["벤처기업 인증", "Venture Company", "风险企业认证"])}${T("p", "cert.4", ["2022년 10월", "October 2022", "2022 年 10 月"])}</li>
      <li class="cert reveal">${ph("기업부설연구소 인정서 스캔", "600 × 800")}${T("h4", "cert.5.t", ["기업부설연구소", "Corporate R&amp;D Center", "企业附属研究所"])}${T("p", "cert.5", ["2023년 1월 설립", "Established January 2023", "2023 年 1 月成立"])}</li>
      <li class="cert reveal">${ph("특허증 스캔", "600 × 800")}${T("h4", "cert.6.t", ["특허 등록", "Registered Patent", "专利注册"])}${T("p", "cert.6", ["온도센서 구조체 외 · 2023년 7월 등록", "Temperature sensor structure and more · Registered July 2023", "温度传感器结构体等 · 2023 年 7 月注册"])}</li>
    </ul>
  </div>
</section>`);

page("location.html", "location",
  ["오시는 길 | 티지바이텍㈜", "Location | TZ Bitec", "交通指南 | TZ Bitec"],
  ["티지바이텍 천안 1공장(직산읍), 2공장(성거읍) 위치 안내", "Directions to TZ Bitec Plant 1 (Jiksan-eup) and Plant 2 (Seonggeo-eup), Cheonan", "TZ Bitec 天安第一工厂（稷山邑）、第二工厂（城居邑）位置"],
`<section class="sec">
  <div class="wrap">
    ${pageTitle("Location", "loc", ["오시는 길", "Location", "交通指南"])}
    <div class="place reveal">
      ${T("h3", "loc.p1", ["1공장 · 직산읍", "Plant 1 · Jiksan-eup", "第一工厂 · 稷山邑"], 'class="title-line"')}
      ${ph("지도 영역 — 카카오맵 또는 구글맵 임베드 (1공장)", "1280 × 540", "map")}
      <dl>
        <div><dt>${T("span", "loc.addr", ["주소", "Address", "地址"])}</dt><dd>${T("span", "ov.p1V", SPEC[8][2])}</dd></div>
        <div><dt>${T("span", "loc.tel", ["전화 · 팩스", "Phone · Fax", "电话 · 传真"])}</dt><dd>T. 041-584-9307<br>F. 041-584-9309</dd></div>
        <div><dt>${T("span", "loc.map", ["지도 앱으로 보기", "Open in a map app", "在地图应用中查看"])}</dt><dd>${maps(ADDR1)}</dd></div>
      </dl>
    </div>
    <div class="place reveal">
      ${T("h3", "loc.p2", ["2공장 · 성거읍", "Plant 2 · Seonggeo-eup", "第二工厂 · 城居邑"], 'class="title-line"')}
      ${ph("지도 영역 — 카카오맵 또는 구글맵 임베드 (2공장)", "1280 × 540", "map")}
      <dl>
        <div><dt>${T("span", "loc.addr", ["주소", "Address", "地址"])}</dt><dd>${T("span", "ov.p2V", SPEC[9][2])}</dd></div>
        <div><dt>${T("span", "loc.tel", ["전화 · 팩스", "Phone · Fax", "电话 · 传真"])}</dt><dd>T. 041-584-9307<br>F. 041-584-9309</dd></div>
        <div><dt>${T("span", "loc.map", ["지도 앱으로 보기", "Open in a map app", "在地图应用中查看"])}</dt><dd>${maps(ADDR2)}</dd></div>
      </dl>
    </div>
  </div>
</section>`);

/* =====================================================================
   BUSINESS
   ===================================================================== */
function bizIntro(pre, eyebrow, title, img, h3, body, logos) {
  return `<section class="sec">
  <div class="wrap">
    ${pageTitle(eyebrow, pre, title)}
    <div class="split">
      ${ph(img, "1200 × 900", "ratio-43")}
      <div class="reveal">
        ${T("h3", pre + ".h", h3)}
        ${body.map((b, i) => T("p", pre + ".p" + (i + 1), b)).join("\n        ")}
        <ul class="logos" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-top:32px">${logos}</ul>
      </div>
    </div>
  </div>
</section>`;
}
const PRODUCTS_T = ["주요 생산 품목", "Main Products", "主要产品"];

page("medical.html", "medical",
  ["의료가전 부품 | 티지바이텍㈜", "Medical Device Parts | TZ Bitec", "医疗家电零部件 | TZ Bitec"],
  ["온열·마사지 의료기기용 제어 보드(PCBA), 리모컨, 투광기, 케이블 생산", "Control boards (PCBA), remote controls, light projectors and cables for thermal and massage medical devices", "温热·按摩医疗器械用控制板（PCBA）、遥控器、投光器、线缆"],
bizIntro("med", "Medical Device Parts", ["의료가전 부품", "Medical Device Parts", "医疗家电零部件"], "의료가전 부품 대표 이미지 (완제품 적용 컷)",
  ["온열·마사지 의료기기의<br><em>핵심 전자부품</em>", "Key electronic components for<br><em>thermal and massage medical devices</em>", "温热·按摩医疗器械的<br><em>核心电子零部件</em>"],
  [["온열·마사지 의료기기에 들어가는 제어 보드, 리모컨, 투광기, 케이블 등 핵심 부품을 조립·검사하여 공급합니다.",
    "We assemble, test and supply control boards, remote controls, light projectors, cables and other key parts for thermal and massage medical devices.",
    "为温热·按摩类医疗器械组装、检验并供应控制板、遥控器、投光器、线缆等核心零部件。"],
   ["2016년 천안 공장 가동과 함께 세라젬 협력사로 등록되어 지금까지 부품을 공급하고 있습니다.",
    "We have supplied Ceragem since 2016, when the Cheonan plant started production.",
    "自 2016 年天安工厂投产起，我们即成为 Ceragem 供应商，持续供货至今。"]],
  logo("ceragem", "Ceragem")) + `
<section class="sec soft">
  <div class="wrap">
    ${T("h3", "prod.t", PRODUCTS_T, 'class="title-line reveal"')}
    <ul class="cards">
      ${card("med.c1", "리모컨 제품 사진", "900 × 600", ["리모컨", "Remote Controls", "遥控器"], ["의료기기 조작용 리모컨 조립", "Remote controls for operating medical devices", "医疗器械操作用遥控器"])}
      ${card("med.c2", "컨트롤 보드(PCBA) 제품 사진", "900 × 600", ["컨트롤 보드 (PCBA)", "Control Boards (PCBA)", "控制板（PCBA）"], ["의료기기 메인 제어 기판", "Main control boards for medical devices", "医疗器械主控板"])}
      ${card("med.c3", "투광기 제품 사진", "900 × 600", ["투광기", "Light Projectors", "投光器"], ["내부 투광기 · 3구 / 9구 투광기", "Internal projectors · 3- and 9-bulb projectors", "内部投光器 · 3 孔/9 孔投光器"])}
      ${card("med.c4", "유리듬 소부품 사진", "900 × 600", ["유리듬 소부품", "High-Frequency Device Parts", "高频治疗仪零部件"], ["고주파 치료기용 소부품", "Small parts for high-frequency therapy devices", "高频治疗仪用小零部件"])}
      ${card("med.c5", "복부 진동도자 · 커넥터 케이스 사진", "900 × 600", ["진동도자 · 커넥터 케이스", "Vibration Heads · Connector Cases", "振动头 · 连接器外壳"], ["복부 진동도자, 커넥터 케이스 조립", "Abdominal vibration heads and connector cases", "腹部振动头、连接器外壳组装"])}
      ${card("med.c6", "베드 케이블 · 하네스 사진", "900 × 600", ["베드 케이블 · 와이어 하네스", "Bed Cables · Wire Harnesses", "床体线缆 · 线束"], ["온열 의료기기용 케이블 어셈블리", "Cable assemblies for thermal medical devices", "温热医疗器械用线缆组件"])}
    </ul>
  </div>
</section>
${ctaBand()}`);

page("appliance.html", "appliance",
  ["생활가전 부품 | 티지바이텍㈜", "Home Appliance Parts | TZ Bitec", "生活家电零部件 | TZ Bitec"],
  ["정수기·공기청정기용 조작부·제어부 PBA, 리모컨, 디스플레이 보드 생산", "Control PBAs, remote controls and display boards for water and air purifiers", "净水器、空气净化器用操作面板与控制 PBA、遥控器、显示板"],
bizIntro("app", "Home Appliance Parts", ["생활가전 부품", "Home Appliance Parts", "生活家电零部件"], "생활가전 부품 대표 이미지 (정수기 · 공기청정기 적용 컷)",
  ["정수기·공기청정기의<br><em>조작부와 제어부</em>", "The controls and control boards<br>of <em>water and air purifiers</em>", "净水器、空气净化器的<br><em>操作面板与控制板</em>"],
  [["정수기·공기청정기의 조작부와 제어부 기판을 생산합니다. 터치 센서, 조도 센서 절전, LED 상태 표시 기능이 들어간 PBA를 조립·검사합니다.",
    "We produce control and display boards for water and air purifiers, assembling and testing PBAs with touch sensors, light-sensor power saving and LED status indicators.",
    "生产净水器、空气净化器的操作面板与控制板，组装并检验带触摸传感器、光感节能和 LED 状态显示功能的 PBA。"],
   ["2020년 법인 설립과 함께 코웨이 협력사로 등록되었습니다.",
    "We registered as a Coway supplier in 2020, when the company was founded.",
    "2020 年公司成立时即成为 Coway 供应商。"]],
  logo("coway", "Coway")) + `
<section class="sec soft">
  <div class="wrap">
    <div class="split rev">
      ${ph("정수기 조작부 PBA 제품 사진 (확대 컷)", "1200 × 900", "ratio-43")}
      <div class="reveal">
        <p class="eyebrow">Featured</p>
        ${T("h3", "app.f.t", ["정수기 조작부 PBA", "Water Purifier Control PBA", "净水器操作面板 PBA"])}
        <ul class="checks">
          ${T("li", "app.f.1", ["터치 센서 방식의 모드 제어", "Touch-sensor mode control", "触摸传感器模式控制"])}
          ${T("li", "app.f.2", ["조도 센서로 주변이 어두우면 절전", "Power saving with a light sensor when the room is dark", "通过光感传感器在环境变暗时节能"])}
          ${T("li", "app.f.3", ["LED로 작동 상태 표시", "LED status indicators", "LED 显示工作状态"])}
        </ul>
      </div>
    </div>
  </div>
</section>
<section class="sec">
  <div class="wrap">
    ${T("h3", "prod.t", PRODUCTS_T, 'class="title-line reveal"')}
    <ul class="cards c4">
      ${card("app.c1", "공기청정기 컨트롤 PBA 사진", "900 × 600", ["공기청정기 컨트롤 PBA", "Air Purifier Control PBA", "空气净化器控制 PBA"], ["공기청정기 제어부 기판", "Control board for air purifiers", "空气净化器控制板"])}
      ${card("app.c2", "디스플레이 보드 사진", "900 × 600", ["디스플레이 보드", "Display Boards", "显示板"], ["생활가전 표시부 기판", "Display boards for home appliances", "生活家电显示板"])}
      ${card("app.c3", "리모컨 사진", "900 × 600", ["리모컨", "Remote Controls", "遥控器"], ["생활가전용 리모컨 조립", "Remote controls for home appliances", "生活家电用遥控器"])}
      ${card("app.c4", "와이어 하네스 · 케이블 사진", "900 × 600", ["와이어 하네스 · 케이블", "Wire Harnesses · Cables", "线束 · 线缆"], ["가전 내부 배선용 하네스", "Harnesses for internal appliance wiring", "家电内部布线用线束"])}
    </ul>
  </div>
</section>
${ctaBand()}`);

page("automotive.html", "automotive",
  ["자동차 전장 부품 | 티지바이텍㈜", "Automotive Parts | TZ Bitec", "汽车电子零部件 | TZ Bitec"],
  ["IATF 16949 품질 체계로 만드는 오토라이트 센서, 온도 센서, 차량용 와이어 하네스", "Auto light sensors, temperature sensors and wire harnesses made under IATF 16949", "在 IATF 16949 体系下生产的自动灯光传感器、温度传感器和汽车线束"],
bizIntro("auto", "Automotive Parts", ["자동차 전장 부품", "Automotive Parts", "汽车电子零部件"], "자동차 전장 부품 대표 이미지 (차량 적용 컷)",
  ["IATF 16949 품질 체계로 만드는<br><em>차량용 센서와 하네스</em>", "Vehicle sensors and harnesses<br>made under <em>IATF 16949</em>", "在 IATF 16949 体系下制造的<br><em>车用传感器与线束</em>"],
  [["IATF 16949 품질 체계 아래 차량용 센서와 하네스를 생산하고, 기업부설연구소에서 센서 기술을 개발합니다.",
    "Under an IATF 16949 quality system we produce vehicle sensors and harnesses, and our corporate R&amp;D center develops sensor technology.",
    "在 IATF 16949 质量体系下生产车用传感器与线束，并由企业附属研究所开发传感器技术。"],
   ["2023년 니덱모빌리티코리아, 2024년 코리아하이텍 협력사로 등록되었습니다.",
    "We became a supplier to Nidec Mobility Korea in 2023 and to Korea Hitek in 2024.",
    "2023 年成为 Nidec Mobility Korea 供应商，2024 年成为 Korea Hitek 供应商。"]],
  logo("nidec", "Nidec Mobility Korea") + logo("koreahitek", "Korea Hitek")) + `
<section class="sec soft">
  <div class="wrap">
    ${T("h3", "prod.t", PRODUCTS_T, 'class="title-line reveal"')}
    <ul class="cards c4">
      ${card("auto.c1", "오토라이트 센서 제품 사진", "900 × 600", ["오토라이트 센서", "Auto Light Sensors", "自动灯光传感器"], ["주변 밝기에 따라 전조등을 자동 제어", "Switches headlights automatically with ambient light", "根据环境亮度自动控制前大灯"])}
      ${card("auto.c2", "온도 센서 제품 사진", "900 × 600", ["온도 센서", "Temperature Sensors", "温度传感器"], ["특허 기술 '온도센서 구조체' 적용", "Built on our patented temperature sensor structure", "采用专利技术“温度传感器结构体”"])}
      ${card("auto.c3", "차량용 와이어 하네스 사진", "900 × 600", ["차량용 와이어 하네스", "Automotive Wire Harnesses", "汽车线束"], ["차량 전장용 배선 어셈블리", "Wiring assemblies for vehicle electronics", "汽车电子用布线组件"])}
      ${card("auto.c4", "RF · 기판 레벨 센서 사진", "900 × 600", ["RF · 기판 레벨 센서", "RF &amp; Board-Level Sensors", "RF · 板级传感器"], ["㈜임피단스코리아와 협력", "In cooperation with Impedans Korea", "与 Impedans Korea 合作"])}
    </ul>
  </div>
</section>
<section class="sec">
  <div class="wrap">
    <div class="head center reveal"><p class="eyebrow">R&amp;D</p>${T("h2", "auto.rd.t", ["센서 기술 개발", "Sensor Technology Development", "传感器技术开发"])}</div>
    <ul class="feats">
      ${feat("flask", "auto.rd1", ["기업부설연구소", "Corporate R&amp;D Center", "企业附属研究所"], ["2023년 1월 설립, 센서류 특허 3건 출원", "Established January 2023; three sensor patent applications filed", "2023 年 1 月成立，申请 3 项传感器专利"])}
      ${feat("doc", "auto.rd2", ["센서 특허 등록", "Sensor Patent", "传感器专利"], ["2023년 7월 '온도센서 구조체' 특허 등록", "Temperature sensor structure patent registered July 2023", "2023 年 7 月“温度传感器结构体”专利注册"])}
      ${feat("chart", "auto.rd3", ["임피단스코리아 지분 투자", "Stake in Impedans Korea", "投资 Impedans Korea"], ["2023년 5월 지분 20% 취득 — RF 센서, 기판 레벨 센서", "20% stake acquired May 2023 — RF and board-level sensors", "2023 年 5 月取得 20% 股份 — RF 传感器、板级传感器"])}
    </ul>
  </div>
</section>
${ctaBand()}`);

/* =====================================================================
   MANUFACTURING
   ===================================================================== */
const STEPS = [
  ["s1", "수입검사 사진", ["수입 검사", "Incoming Inspection", "来料检验"], ["부품·기판 입고 품질 확인 (IQC)", "Quality check of parts and boards (IQC)", "零部件与基板入库质量确认（IQC）"]],
  ["s2", "PCB 조립 사진", ["PCB 조립", "PCB Assembly", "PCB 组装"], ["부품 삽입 · 솔더링", "Component insertion · Soldering", "元件插装 · 焊接"]],
  ["s3", "제품 조립 사진", ["제품 조립", "Product Assembly", "产品组装"], ["하네스 · 케이스 · 모듈 조립", "Harness, case and module assembly", "线束 · 外壳 · 模块组装"]],
  ["s4", "기능 검사 사진", ["기능 검사", "Function Test", "功能检测"], ["기능 · 성능 시험", "Functional and performance testing", "功能与性能测试"]],
  ["s5", "출하 검사 사진", ["출하 검사", "Outgoing Inspection", "出货检验"], ["외관 · 최종 검사 후 출하 (OQC)", "Visual and final inspection before shipping (OQC)", "外观与最终检验后出货（OQC）"]]
];
page("facility.html", "facility",
  ["생산공정 | 티지바이텍㈜", "Production | TZ Bitec", "生产工艺 | TZ Bitec"],
  ["수입 검사부터 출하 검사까지, 티지바이텍 천안 공장의 일관 생산 공정", "From incoming to outgoing inspection: end-to-end production at TZ Bitec's Cheonan plants", "从来料检验到出货检验：TZ Bitec 天安工厂的一体化生产工艺"],
`<section class="sec">
  <div class="wrap">
    ${pageTitle("Production Process", "fac", ["한 공장 안에서 끝내는 일관 생산체계", "End-to-end production under one roof", "一厂完成的一体化生产体系"],
      ["부품 입고부터 조립, 검사, 출하까지 전 공정을 천안 공장에서 직접 관리해 품질과 납기를 지킵니다.",
       "From incoming parts to assembly, testing and shipping, we manage every process directly at our Cheonan plants to protect quality and delivery dates.",
       "从零部件入库到组装、检验、出货，所有工序均在天安工厂直接管理，确保质量与交期。"])}
    <ol class="process">
      ${STEPS.map(([k, img, t, d]) => '<li class="reveal">' + ph(img, "600 × 600") + T("h4", k + ".t", t) + T("p", k + ".d", d) + "</li>").join("\n      ")}
    </ol>
  </div>
</section>
<section class="sec soft">
  <div class="wrap">
    ${T("h3", "fac.g", ["생산 현장", "On the Production Floor", "生产现场"], 'class="title-line reveal"')}
    <ul class="cards c2">
      ${card("fac.g1", "조립 라인 사진", "1200 × 800", ["조립 라인", "Assembly Line", "组装线"], ["PCB · 하네스 · 모듈 조립", "PCB, harness and module assembly", "PCB · 线束 · 模块组装"])}
      ${card("fac.g2", "검사 라인 사진", "1200 × 800", ["검사 라인", "Inspection Line", "检测线"], ["기능 · 외관 검사", "Functional and visual inspection", "功能 · 外观检验"])}
    </ul>
  </div>
</section>
<section class="sec">
  <div class="wrap">
    <div class="split">
      ${ph("ERP 생산관리 화면 또는 사무 공간 사진", "1200 × 800", "ratio-32")}
      <div class="reveal">
        <p class="eyebrow">Smart Factory</p>
        ${T("h3", "fac.sf.t", ["ERP 기반<br><em>스마트팩토리</em>", "ERP-based<br><em>smart factory</em>", "基于 ERP 的<br><em>智能工厂</em>"])}
        ${T("p", "fac.sf.d", ["2022년 충남테크노파크 스마트팩토리(ERP) 지원사업에 선정되어 ERP로 생산과 자재를 관리하고 있습니다.",
          "Selected for the Chungnam Techno Park Smart Factory (ERP) program in 2022, we manage production and materials with ERP.",
          "2022 年入选忠南科技园智能工厂（ERP）支持项目，以 ERP 管理生产与物料。"])}
      </div>
    </div>
  </div>
</section>
${ctaBand()}`);

page("quality.html", "quality",
  ["품질관리 | 티지바이텍㈜", "Quality | TZ Bitec", "质量管理 | TZ Bitec"],
  ["IATF 16949, ISO 9001, ISO 14001 기반 티지바이텍 품질관리", "TZ Bitec quality management under IATF 16949, ISO 9001 and ISO 14001", "TZ Bitec 基于 IATF 16949、ISO 9001、ISO 14001 的质量管理"],
`<section class="sec">
  <div class="wrap">
    ${pageTitle("Quality", "qa", ["자동차 산업 수준의 품질경영", "Automotive-grade quality management", "汽车行业水平的质量管理"],
      ["IATF 16949, ISO 9001, ISO 14001 인증을 바탕으로 입고부터 출하까지 품질을 관리합니다.",
       "Backed by IATF 16949, ISO 9001 and ISO 14001 certification, we manage quality from incoming parts to shipment.",
       "依托 IATF 16949、ISO 9001、ISO 14001 认证，从入库到出货全程管理质量。"])}
    <ul class="feats">
      ${feat("shield", "qa.1", ["IATF 16949:2016", "IATF 16949:2016", "IATF 16949:2016"], ["자동차 산업 품질경영시스템", "Automotive quality management system", "汽车行业质量管理体系"])}
      ${feat("chart", "qa.2", ["ISO 9001:2015", "ISO 9001:2015", "ISO 9001:2015"], ["품질경영시스템", "Quality management system", "质量管理体系"])}
      ${feat("leaf", "qa.3", ["ISO 14001:2015", "ISO 14001:2015", "ISO 14001:2015"], ["환경경영시스템", "Environmental management system", "环境管理体系"])}
    </ul>
  </div>
</section>
<section class="sec soft">
  <div class="wrap">
    ${T("h3", "qa.flow", ["단계별 검사", "Inspection at Every Stage", "分阶段检验"], 'class="title-line reveal"')}
    <ul class="cards">
      ${card("qa.c1", "수입검사(IQC) 사진", "900 × 600", ["수입 검사 (IQC)", "Incoming Inspection (IQC)", "来料检验（IQC）"], ["입고된 부품과 기판의 품질을 먼저 확인합니다.", "We check the quality of incoming parts and boards first.", "首先确认入库零部件与基板的质量。"])}
      ${card("qa.c2", "공정 · 기능 검사 사진", "900 × 600", ["공정 · 기능 검사", "In-Process &amp; Function Tests", "工序 · 功能检测"], ["조립 후 기능과 성능을 시험합니다.", "After assembly we test function and performance.", "组装后测试功能与性能。"])}
      ${card("qa.c3", "출하검사(OQC) 사진", "900 × 600", ["출하 검사 (OQC)", "Outgoing Inspection (OQC)", "出货检验（OQC）"], ["외관과 최종 검사를 거쳐 출하합니다.", "Products ship after visual and final inspection.", "经外观与最终检验后出货。"])}
    </ul>
    <p class="reveal" style="margin-top:48px;text-align:center">${T("a", "qa.more", ["인증서 보기", "View certificates", "查看证书"], 'class="btn btn-line" href="certification.html"')}</p>
  </div>
</section>
${ctaBand()}`);

page("plants.html", "plants",
  ["1·2공장 | 티지바이텍㈜", "Plants | TZ Bitec", "第一·第二工厂 | TZ Bitec"],
  ["티지바이텍 천안 1공장(직산읍)과 2공장(성거읍) 소개", "TZ Bitec Plant 1 (Jiksan-eup) and Plant 2 (Seonggeo-eup) in Cheonan", "TZ Bitec 天安第一工厂（稷山邑）与第二工厂（城居邑）"],
`<section class="sec">
  <div class="wrap">
    ${pageTitle("Plants", "pl", ["천안 1·2공장", "Cheonan Plants 1 &amp; 2", "天安第一·第二工厂"],
      ["충청남도 천안의 두 공장에서 생산합니다.", "We produce at two plants in Cheonan, Chungcheongnam-do.", "我们在忠清南道天安的两座工厂生产。"])}
    <div class="place reveal">
      ${T("h3", "pl.1", ["1공장 · 직산읍", "Plant 1 · Jiksan-eup", "第一工厂 · 稷山邑"], 'class="title-line"')}
      ${ph("1공장 전경 사진 (외관 · 항공 컷)", "1920 × 820", "ratio-21")}
      <dl class="kv">
        <div><dt>${T("span", "pl.site", ["대지면적", "Site area", "占地面积"])}</dt><dd>3,368<small>㎡</small></dd></div>
        <div><dt>${T("span", "pl.floor1", ["건물 면적", "Floor area", "建筑面积"])}</dt><dd>${T("span", "pl.floor1v", ["310<small>평</small>", "approx. 1,025<small>㎡</small>", "约 1,025<small>㎡</small>"])}</dd></div>
        <div><dt>${T("span", "pl.own", ["자가공장 입주", "Moved in", "入驻"])}</dt><dd>2021.10</dd></div>
        <div><dt>${T("span", "loc.addr", ["주소", "Address", "地址"])}</dt><dd style="font:500 15px var(--font)">${T("span", "ov.p1V", SPEC[8][2])}</dd></div>
      </dl>
    </div>
    <div class="place reveal">
      ${T("h3", "pl.2", ["2공장 · 성거읍", "Plant 2 · Seonggeo-eup", "第二工厂 · 城居邑"], 'class="title-line"')}
      ${ph("2공장 전경 사진 (준공 사진 전까지 설계 조감도 사용 가능)", "1920 × 820", "ratio-21")}
      <dl class="kv">
        <div><dt>${T("span", "pl.site", ["대지면적", "Site area", "占地面积"])}</dt><dd>4,834<small>㎡</small></dd></div>
        <div><dt>${T("span", "pl.bldg", ["건축면적", "Building area", "建筑占地面积"])}</dt><dd>964.68<small>㎡</small></dd></div>
        <div><dt>${T("span", "pl.gfa", ["연면적", "Total floor area", "总建筑面积"])}</dt><dd>1,929.36<small>㎡</small></dd></div>
        <div><dt>${T("span", "pl.str", ["구조", "Structure", "结构"])}</dt><dd>${T("span", "pl.strv", ["철골조 <small>2층</small>", "Steel <small>2 floors</small>", "钢结构 <small>2 层</small>"])}</dd></div>
        <div><dt>${T("span", "pl.h", ["최고 높이", "Max. height", "最高高度"])}</dt><dd>11.4<small>m</small></dd></div>
        <div><dt>${T("span", "pl.park", ["주차", "Parking", "停车位"])}</dt><dd>16${T("small", "pl.parku", ["대", " spaces", " 个"])}</dd></div>
        <div><dt>${T("span", "pl.start", ["생산 개시", "Production since", "投产"])}</dt><dd>2025.09</dd></div>
        <div><dt>${T("span", "loc.addr", ["주소", "Address", "地址"])}</dt><dd style="font:500 15px var(--font)">${T("span", "ov.p2V", SPEC[9][2])}</dd></div>
      </dl>
    </div>
    <p class="reveal" style="margin-top:56px;text-align:center">${T("a", "pl.loc", ["오시는 길 보기", "Get directions", "查看交通指南"], 'class="btn btn-line" href="location.html"')}</p>
  </div>
</section>`);

/* =====================================================================
   CUSTOMERS
   ===================================================================== */
page("customers.html", "clients",
  ["주요 고객사 | 티지바이텍㈜", "Customers | TZ Bitec", "主要客户 | TZ Bitec"],
  ["티지바이텍 주요 고객사: 세라젬, 코웨이, 니덱모빌리티코리아, 코리아하이텍", "TZ Bitec customers: Ceragem, Coway, Nidec Mobility Korea, Korea Hitek", "TZ Bitec 主要客户：Ceragem、Coway、Nidec Mobility Korea、Korea Hitek"],
`<section class="sec">
  <div class="wrap">
    ${pageTitle("Customers", "cus", ["함께하는 고객사", "Our Customers", "合作客户"],
      ["국내 대표 의료기기·생활가전·자동차 부품 기업에 부품을 공급하고 있습니다.", "We supply parts to leading Korean medical device, home appliance and automotive companies.", "我们为韩国领先的医疗器械、生活家电和汽车零部件企业供应零部件。"])}
    <div class="sector reveal"><div>${T("h3", "biz.med", ["의료가전 부품", "Medical Device Parts", "医疗家电零部件"])}${T("p", "cus.s1", ["세라젬 · 2016년부터", "Ceragem · since 2016", "Ceragem · 2016 年起"])}</div>
      <ul class="logos">${logo("ceragem", "Ceragem")}</ul></div>
    <div class="sector reveal"><div>${T("h3", "biz.app", ["생활가전 부품", "Home Appliance Parts", "生活家电零部件"])}${T("p", "cus.s2", ["코웨이 · 2020년부터", "Coway · since 2020", "Coway · 2020 年起"])}</div>
      <ul class="logos">${logo("coway", "Coway")}</ul></div>
    <div class="sector reveal"><div>${T("h3", "biz.auto", ["자동차 전장 부품", "Automotive Parts", "汽车电子零部件"])}${T("p", "cus.s3", ["니덱모빌리티코리아 · 2023년부터<br>코리아하이텍 · 2024년부터", "Nidec Mobility Korea · since 2023<br>Korea Hitek · since 2024", "Nidec Mobility Korea · 2023 年起<br>Korea Hitek · 2024 年起"])}</div>
      <ul class="logos">${logo("nidec", "Nidec Mobility Korea")}${logo("koreahitek", "Korea Hitek")}</ul></div>
  </div>
</section>
<section class="sec soft">
  <div class="wrap">
    <div class="head center reveal"><p class="eyebrow">Group Partners</p>${T("h2", "cus.group", ["TZ Corporation 그룹 주요 파트너", "Key partners of the TZ Corporation group", "TZ Corporation 集团主要合作伙伴"])}</div>
    <ul class="logos sm reveal">
      ${[["samsung", "Samsung"], ["mobis", "Hyundai Mobis"], ["seoulsemi", "Seoul Semiconductor"], ["nec", "NEC"], ["agrify", "Agrify"], ["interflex", "Interflex"], ["impedans", "Impedans"], ["sharp", "Sharp"], ["solid", "SOLiD"], ["kortek", "Kortek"]].map(([f, n]) => logo(f, n)).join("")}
    </ul>
  </div>
</section>
${ctaBand()}`);

function netRow(cls, cc, name, img, loc, kv, desc) {
  return `<div class="net${cls}">
      ${ph(img, "960 × 720")}
      <div class="reveal">
        <p class="cc">${cc}</p><h3>${name}</h3>${loc}
        <dl class="kv">${kv.map(([dt, dd]) => "<div><dt>" + dt + "</dt><dd>" + dd + "</dd></div>").join("")}</dl>
        ${desc}
      </div>
    </div>`;
}
const NK = { est: ["설립", "Founded", "成立"], staff: ["인원", "Staff", "人员"], scale: ["규모", "Scale", "规模"] };
function nk(k) { return T("span", "net.k." + k, NK[k]); }
page("network.html", "network",
  ["글로벌 네트워크 | 티지바이텍㈜", "Global Network | TZ Bitec", "全球网络 | TZ Bitec"],
  ["TZ Corporation 그룹의 한국·중국·베트남 생산 네트워크", "TZ Corporation group's production network in Korea, China and Vietnam", "TZ Corporation 集团在韩国、中国、越南的生产网络"],
`<section class="sec">
  <div class="wrap">
    ${pageTitle("Global Network", "net", ["한국·중국·베트남을 잇는 생산 네트워크", "A production network across Korea, China and Vietnam", "连接韩国、中国、越南的生产网络"],
      ["TZ Corporation 그룹은 3개국 4개 생산 법인을 운영하며, 고객의 물량과 일정에 맞춰 최적의 생산지를 제안합니다.",
       "The TZ Corporation group runs four manufacturing companies in three countries and proposes the best production site for each customer's volume and schedule.",
       "TZ Corporation 集团在三个国家运营四家生产法人，可根据客户的产量与日程推荐最合适的生产基地。"])}
    ${ph("세계 지도 — 한국 · 중국 톈진 · 베트남 하남 · 푸토 위치 표시", "1280 × 560", "ratio-21 reveal")}
    <div style="margin-top:72px">
    ${netRow(" me", "KOREA · TZB", "TZ Bitec", "TZB 천안 공장 사진", T("p", "net.n1.loc", ["충청남도 천안 · 1·2공장", "Cheonan, Korea · Plants 1 &amp; 2", "韩国天安 · 第一·第二工厂"], 'class="loc"'),
      [[nk("est"), "2020"], [nk("staff"), "53"], [nk("scale"), T("span", "net.n1.sc", ["공장 2개", "2 plants", "2 座工厂"])]],
      T("p", "net.n1.d", ["의료가전·생활가전·자동차 전장 부품, 와이어 하네스 · 2016년 천안 공장 가동", "Medical, home appliance and automotive parts; wire harnesses · Cheonan plant operating since 2016", "医疗、生活家电、汽车电子零部件，线束 · 天安工厂 2016 年投产"], 'class="desc"'))}
    ${netRow("", "CHINA · TZE", "TZ Electec", "TZE 톈진 공장 사진", T("p", "net.n2.loc", ["중국 톈진", "Tianjin, China", "中国天津"], 'class="loc"'),
      [[nk("est"), "2003"], [nk("staff"), "142"], [nk("scale"), T("span", "net.n2.sc", ["SMD 6라인", "6 SMD lines", "6 条 SMD 线"])]],
      T("p", "net.n2.d", ["자동차 오토라이트 센서·BCM, 의료기기 하네스, PCBA · 월 32만 5천 pcs 조립", "Automotive auto light sensors and BCMs, medical harnesses, PCBAs · 325,000 pcs assembled per month", "汽车自动灯光传感器·BCM、医疗器械线束、PCBA · 月组装 32.5 万件"], 'class="desc"'))}
    ${netRow("", "VIETNAM · TZH", "TZ Hitec", "TZH 하남 공장 사진", T("p", "net.n3.loc", ["베트남 하남", "Ha Nam, Vietnam", "越南河南"], 'class="loc"'),
      [[nk("est"), "2019"], [nk("staff"), "300"], [nk("scale"), T("span", "net.n3.sc", ["SMD 7라인", "7 SMD lines", "7 条 SMD 线"])]],
      T("p", "net.n3.d", ["LED·식물재배 조명, 차량용 충전기, UVC 모듈 · 부지 15,039㎡", "LED and grow lighting, automotive chargers, UVC modules · Site 15,039㎡", "LED 照明·植物照明、车载充电器、UVC 模块 · 占地 15,039㎡"], 'class="desc"'))}
    ${netRow("", "VIETNAM · TZP", "TZ Powertec", "TZP 푸토 공장 사진", T("p", "net.n4.loc", ["베트남 푸토 (동양전자 베트남)", "Phu Tho, Vietnam (Dongyang Electronics Vietnam)", "越南富寿（东洋电子越南）"], 'class="loc"'),
      [[nk("est"), T("span", "net.n4.est", ["2013 <small>(2022 인수)</small>", "2013 <small>(acquired 2022)</small>", "2013 <small>（2022 年收购）</small>"])], [nk("staff"), "175"], [nk("scale"), T("span", "net.n4.sc", ["월 15만 대", "150,000/month", "月 15 万台"])]],
      T("p", "net.n4.d", ["SMPS, 어댑터, 충전기 · 부지 15,003㎡", "SMPS, adapters and chargers · Site 15,003㎡", "SMPS、适配器、充电器 · 占地 15,003㎡"], 'class="desc"'))}
    </div>
    <div class="hq-box reveal">
      <div><p class="eyebrow">Headquarters</p>${T("h3", "net.hq.t", ["티지코포레이션㈜", "TZ Corporation Co., Ltd.", "TZ Corporation 株式会社"])}
      ${T("p", "net.hq.d", ["서울특별시 금천구 가산디지털2로 14, 1109호 · 2002년 민우통상으로 설립", "Room 1109, 14 Gasan digital 2-ro, Geumcheon-gu, Seoul · Founded in 2002 as Minwoo Trading", "首尔衿川区加山数码 2 路 14，1109 号 · 2002 年以 Minwoo Trading 名义成立"])}</div>
      ${T("a", "net.hq.link", ["그룹 사이트 바로가기 ↗", "Visit the group website ↗", "访问集团网站 ↗"], 'class="btn btn-line" href="https://www.tz-corporation.com/" target="_blank" rel="noopener"')}
    </div>
  </div>
</section>`);

/* =====================================================================
   CONTACT
   ===================================================================== */
function field(id, key, label, input, req, full) {
  return '<div' + (full ? ' class="full"' : "") + '><label for="' + id + '">' + T("span", key, label) + (req ? " <b>*</b>" : "") + "</label>" + input + "</div>";
}
page("contact.html", "contact",
  ["견적·개발 문의 | 티지바이텍㈜", "Contact | TZ Bitec", "询价·开发咨询 | TZ Bitec"],
  ["신규 부품 개발, 양산 견적, 협력 제안 문의", "New part development, production quotes and partnership inquiries", "新零部件开发、量产报价、合作提案咨询"],
`<section class="sec">
  <div class="wrap">
    ${pageTitle("Contact", "con", ["견적·개발 문의", "Quotes &amp; Development Inquiries", "询价·开发咨询"],
      ["신규 부품 개발, 양산 견적, 협력 제안 등 무엇이든 문의해 주세요. 담당자가 빠르게 연락드리겠습니다.",
       "New part development, production quotes, partnership proposals — ask us anything. Our team will get back to you promptly.",
       "新零部件开发、量产报价、合作提案等，欢迎随时咨询。我们的负责人会尽快与您联系。"])}
    <div class="contact-grid">
      <div class="reveal">
        <ul class="c-info">
          <li>${T("strong", "con.tel", ["전화", "Phone", "电话"])}<a href="tel:+82415849307">041-584-9307</a></li>
          <li>${T("strong", "con.fax", ["팩스", "Fax", "传真"])}<span>041-584-9309</span></li>
          <li>${T("strong", "con.mail", ["이메일", "Email", "邮箱"])}<a href="mailto:hmkim@tz-corporation.com">hmkim@tz-corporation.com</a></li>
          <li>${T("strong", "ov.p1", ["1공장", "Plant 1", "第一工厂"])}${T("span", "ov.p1V", SPEC[8][2])}</li>
          <li>${T("strong", "ov.p2", ["2공장", "Plant 2", "第二工厂"])}${T("span", "ov.p2V", SPEC[9][2])}</li>
        </ul>
        ${ph("담당자 또는 사무실 사진", "800 × 500", "ratio-169")}
      </div>
      <form class="inq reveal" id="inquiry" novalidate>
        ${field("company", "f.company", ["회사명", "Company", "公司名称"], '<input id="company" name="company" autocomplete="organization" required>', true)}
        ${field("name", "f.name", ["담당자", "Name", "联系人"], '<input id="name" name="name" autocomplete="name" required>', true)}
        ${field("email", "f.email", ["이메일", "Email", "邮箱"], '<input id="email" name="email" type="email" autocomplete="email" required>', true)}
        ${field("phone", "f.phone", ["연락처", "Phone", "电话"], '<input id="phone" name="phone" type="tel" autocomplete="tel">')}
        ${field("type", "f.type", ["문의 분야", "Inquiry type", "咨询类别"], '<select id="type" name="type">' +
          T("option", "f.o1", ["양산 견적", "Production quote", "量产报价"]) + T("option", "f.o2", ["신규 부품 개발", "New part development", "新零部件开发"]) +
          T("option", "f.o3", ["협력 제안", "Partnership", "合作提案"]) + T("option", "f.o4", ["기타", "Other", "其他"]) + "</select>", false, true)}
        ${field("message", "f.msg", ["문의 내용", "Message", "咨询内容"], '<textarea id="message" name="message" required data-i18n-attr="placeholder:f.msgPh" placeholder="' +
          reg("f.msgPh", ["품목, 예상 수량, 일정을 적어 주시면 더 정확하게 답변드릴 수 있습니다.", "Tell us the item, expected volume and schedule so we can give you a precise answer.", "请填写品名、预计数量和时间安排，以便我们更准确地答复。"]) + '"></textarea>', true, true)}
        <div class="agree"><input type="checkbox" id="agree" name="agree">${T("label", "f.agree", ["문의 응대를 위한 개인정보(회사명, 이름, 연락처, 이메일) 수집·이용에 동의합니다.", "I agree to the collection and use of my personal information (company, name, phone, email) to answer this inquiry.", "同意为答复咨询而收集和使用个人信息（公司名称、姓名、电话、邮箱）。"], 'for="agree"')}</div>
        <p class="form-msg" id="formMsg" role="alert" hidden></p>
        ${T("button", "f.submit", ["문의 보내기", "Send Inquiry", "发送咨询"], 'class="btn btn-coral" type="submit"')}
        ${T("p", "f.hint", ["버튼을 누르면 사용 중인 메일 프로그램이 열립니다.", "Clicking the button opens your email app.", "点击按钮后将打开您的邮件程序。"], 'class="hint"')}
      </form>
    </div>
  </div>
</section>`);

/* ---------- write ---------- */
for (const p of PAGES) fs.writeFileSync(path.join(ROOT, p.file), shell(p));
const js = "/* English and Chinese text for every page. Korean is the text written in the HTML.\n" +
  "   Generated by tools/build-pages.js: edit the content there, then run  node tools/build-pages.js */\n" +
  "window.I18N = " + JSON.stringify(DICT, null, 1) + ";\n";
fs.writeFileSync(path.join(ROOT, "assets/js/i18n.js"), js);
console.log("pages:", PAGES.map(p => p.file).join(", "));
console.log("keys:", Object.keys(KO).length);
