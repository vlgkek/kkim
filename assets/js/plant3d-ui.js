// Overlay controls for the Plant 2 3D view. Used by index.html (#plant2) and plant2-3d.html.
import { mountPlant3D } from "./plant3d.js";

const T = {
  ko: {
    title: "천안 2공장", sub: "성거읍 삼곡2길 71 · 2025년 9월 가동",
    aerial: "조감", front: "정면", side: "측면", top: "배치",
    rotate: "자동 회전", full: "전체 화면", hint: "드래그해서 돌리고, 휠이나 두 손가락으로 확대하세요",
    site: "대지면적", footprint: "건축면적", floor: "연면적", struct: "구조", height: "최고 높이",
    structV: "철골조 · 지상 2층", note: "건축 도면을 바탕으로 만든 3D 모형입니다. 주변 건물은 단순화했습니다.",
    nogl: "이 브라우저에서는 3D 보기를 지원하지 않습니다."
  },
  en: {
    title: "Cheonan Plant 2", sub: "71 Samgok 2-gil, Seonggeo-eup · In operation since Sept 2025",
    aerial: "Aerial", front: "Front", side: "Side", top: "Site plan",
    rotate: "Auto-rotate", full: "Full screen", hint: "Drag to rotate, scroll or pinch to zoom",
    site: "Site area", footprint: "Building area", floor: "Total floor area", struct: "Structure", height: "Max height",
    structV: "Steel frame · 2 floors", note: "3D model based on the architectural drawings. Surrounding buildings are simplified.",
    nogl: "3D view is not supported in this browser."
  },
  zh: {
    title: "天安第二工厂", sub: "城居邑三谷 2 街 71 · 2025 年 9 月投产",
    aerial: "鸟瞰", front: "正面", side: "侧面", top: "总平面",
    rotate: "自动旋转", full: "全屏", hint: "拖动旋转，滚轮或双指缩放",
    site: "占地面积", footprint: "建筑面积", floor: "总建筑面积", struct: "结构", height: "最高高度",
    structV: "钢结构 · 地上 2 层", note: "根据建筑图纸制作的 3D 模型，周边建筑已简化。",
    nogl: "此浏览器不支持 3D 浏览。"
  }
};

const FACTS = [["site", "4,834 ㎡"], ["footprint", "964.68 ㎡"], ["floor", "1,929.36 ㎡"], ["struct", null], ["height", "11.4 m"]];

function langOf() {
  const l = document.documentElement.lang;
  return T[l] ? l : "ko";
}

function webglOK() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
  catch (e) { return false; }
}

export function mountViewerUI(root, { full = false, capture = false } = {}) {
  root.classList.add("viewer3d");
  const ui = document.createElement("div");
  ui.className = "v3d-ui";
  ui.innerHTML = `
    <div class="v3d-head">
      <h3 class="v3d-title" data-k="title"></h3>
      <p class="v3d-sub" data-k="sub"></p>
    </div>
    <dl class="v3d-facts">${FACTS.map(([k, v]) => `<div><dt data-k="${k}"></dt><dd ${v ? "" : 'data-k="structV"'}>${v || ""}</dd></div>`).join("")}</dl>
    <div class="v3d-bar" role="group" aria-label="View">
      ${["aerial", "front", "side", "top"].map((v, i) => `<button type="button" class="v3d-chip" data-view="${v}" aria-pressed="${i === 0}" data-k="${v}"></button>`).join("")}
      <button type="button" class="v3d-chip" data-act="rotate" aria-pressed="true" data-k="rotate"></button>
      ${full ? "" : `<a class="v3d-chip" href="plant2-3d.html" data-k="full"></a>`}
    </div>
    <p class="v3d-hint" data-k="hint"></p>`;
  root.appendChild(ui);
  // Below the viewer: the same facts (shown on phones instead of the overlay card) and a note.
  const below = document.createElement("div");
  below.className = "v3d-below";
  below.innerHTML = ui.querySelector(".v3d-facts").outerHTML + '<p class="v3d-note" data-k="note"></p>';
  if (!full) root.after(below);

  const paint = () => {
    const t = T[langOf()];
    [root, below].forEach((r) => r.querySelectorAll("[data-k]").forEach((el) => { el.textContent = t[el.dataset.k]; }));
  };
  paint();
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  if (!webglOK()) {
    const p = document.createElement("p"); p.className = "v3d-nogl"; p.textContent = T[langOf()].nogl; root.appendChild(p);
    return null;
  }

  const rotBtn = ui.querySelector('[data-act="rotate"]');
  const view = mountPlant3D(root, {
    capture,
    onAutoRotate: (on) => rotBtn.setAttribute("aria-pressed", String(on))
  });
  rotBtn.setAttribute("aria-pressed", String(view.autoRotate));
  ui.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => {
    ui.querySelectorAll("[data-view]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    view.setAutoRotate(false); rotBtn.setAttribute("aria-pressed", "false");
    view.setView(b.dataset.view);
  }));
  rotBtn.addEventListener("click", () => {
    const on = !view.autoRotate; view.setAutoRotate(on);
    rotBtn.setAttribute("aria-pressed", String(view.autoRotate));
  });
  return view;
}
