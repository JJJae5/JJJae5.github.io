// 하루 브리핑의 '공부 > 언어' 탭 안에서 열렸을 때(iframe 이름 briefing-study)만 동작.
// 높이는 내용만큼 늘리고 스크롤은 바깥 페이지가 맡으므로, 지금 보이는 구간을 바깥에서 받아 글자 상세 창을 그 자리에 띄움 (embed.css 의 --vt, --vh)
if (window.name === "briefing-study" && window.parent !== window) {
  const root = document.documentElement;
  root.classList.add("embed");
  try { const t = parent.document.documentElement.dataset.theme; if (t) root.dataset.theme = t; } catch (_) {}
  const post = (m) => parent.postMessage(m, "*");
  addEventListener("message", (e) => {
    const v = e.source === parent && e.data && e.data.briefingStudyView;
    if (!v) return;
    root.style.setProperty("--vt", v.top + "px"); root.style.setProperty("--vh", v.height + "px");
  });
  addEventListener("DOMContentLoaded", () => {
    const main = document.getElementById("main"), body = document.body;
    const send = () => { const h = body.offsetHeight; if (h) post({ briefingStudyHeight: h }); };
    new ResizeObserver(send).observe(body); send();
    // 화면이 바뀌면(커리큘럼 → 수업 → 결과 …) 바깥 페이지를 이 화면의 처음으로. 같은 화면 안에서 다음 문제로 넘어갈 때는 그대로 둠
    const kind = () => main.querySelector(".result") ? "result" : main.querySelector(".runner") ? "runner" : location.hash || "#home";
    let last = kind();
    new MutationObserver(() => { const k = kind(); if (k !== last) { last = k; post({ briefingStudyTop: true }); } }).observe(main, { childList: true });
  });
}
