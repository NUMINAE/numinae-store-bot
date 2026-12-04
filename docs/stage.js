/* Laptop view for a Telegram Mini App demo.
 * On a wide screen outside Telegram, the page shows a short note on the left and the
 * app inside a phone on the right. The phone holds this same page in a frame, so the
 * app itself runs exactly as it does on a phone. On phones and inside Telegram this
 * file does nothing.
 * Settings come from window.STAGE (set in the page just before this file loads).
 * The phone frame is the Numinae glass-edge frame (phone-frames.css, nph-c). */
(function () {
  "use strict";
  var C = window.STAGE || {};
  var tg = window.Telegram && window.Telegram.WebApp;
  var inTelegram = !!(tg && tg.initData);
  var framed = window.self !== window.top;
  var wide = window.matchMedia("(min-width:900px) and (min-height:560px)");
  if (inTelegram || framed) return;
  if (!wide.matches) {
    // A phone-sized window that is later made wide gets the laptop view.
    wide.addEventListener("change", function () { location.reload(); });
    return;
  }
  window.__STAGE = true;
  var root = document.documentElement;
  root.classList.add("stage");

  var css =
    "html.stage,html.stage body{height:100%;margin:0}" +
    "html.stage body{visibility:hidden;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:clamp(48px,7vw,110px);padding:24px 32px;" +
    "background:var(--st-bg);color:var(--st-fg);font-family:var(--st-font)}" +
    "html.stage body.stage-on{visibility:visible}" +
    ".st-note{width:min(400px,38vw);text-align:left}" +
    ".st-back{display:inline-block;font:500 13px/1.2 var(--st-mono);color:var(--st-mut);text-decoration:none;margin-bottom:26px}" +
    ".st-back:hover{color:var(--st-fg)}" +
    ".st-note h1{margin:0;font:var(--st-h1);letter-spacing:var(--st-h1-ls,-.02em);text-transform:var(--st-h1-tt,none);color:var(--st-fg)}" +
    ".st-note p{margin:20px 0 0;font-size:17px;line-height:1.5;color:var(--st-mut)}" +
    ".st-open{display:inline-flex;align-items:center;gap:10px;margin-top:26px;padding:13px 22px;border-radius:999px;font-weight:600;font-size:16px;line-height:1.2;text-decoration:none;background:var(--st-btn);color:var(--st-btn-fg)}" +
    ".st-open small{font:500 13px/1 var(--st-mono);opacity:.85}" +
    ".st-open:focus-visible,.st-back:focus-visible{outline:2px solid var(--st-fg);outline-offset:3px}" +
    ".st-small{margin-top:26px;font:500 12px/1.5 var(--st-mono);color:var(--st-mut)}" +
    ".st-phone{flex:none}" +
    ".st-phone .nph{--w:var(--st-w);--bar:var(--st-bar);--fg:var(--st-status);--e1:var(--st-e1);--e2:var(--st-e2);--glow:var(--st-glow)}" +
    ".st-phone .nph-c{background:var(--st-frame,linear-gradient(150deg,rgba(255,255,255,.14),rgba(255,255,255,.03) 50%,rgba(255,255,255,.08)));box-shadow:var(--st-shadow,inset 0 1px 0 rgba(255,255,255,.35),0 50px 90px -30px #000)}" +
    ".st-view{width:var(--st-w);height:calc(var(--st-w)*802/390);overflow:hidden}" +
    ".st-view iframe{display:block;border:0;width:390px;height:802px;transform:scale(calc(var(--st-s)));transform-origin:0 0;background:var(--st-bar)}";

  function vars(t) {
    var out = "";
    for (var k in t) out += "--st-" + k + ":" + t[k] + ";";
    return out;
  }
  css += "html.stage{" + vars(C.base || {}) + vars(C.dark || C.light || {}) + "}";
  if (C.light && C.dark) css += "@media (prefers-color-scheme:light){html.stage{" + vars(C.light) + "}}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);
  var link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = C.frames || "phone-frames.css";
  document.head.appendChild(link);

  function size() {
    var w = Math.max(250, Math.min(390, (window.innerHeight - 70) * 0.448));
    root.style.setProperty("--st-w", w + "px");
    root.style.setProperty("--st-s", String(w / 390));
  }
  size();
  window.addEventListener("resize", size);
  wide.addEventListener("change", function () { location.reload(); });

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  document.addEventListener("DOMContentLoaded", function () {
    var b = document.body;
    b.className = "stage-on";
    b.innerHTML =
      '<aside class="st-note" aria-label="About this page">' +
      (C.back ? '<a class="st-back" href="' + esc(C.back[1]) + '">← ' + esc(C.back[0]) + "</a>" : "") +
      "<h1>" + (C.title || []).map(esc).join("<br>") + "</h1>" +
      "<p>" + esc(C.text || "") + "</p>" +
      (C.open ? '<a class="st-open" href="' + esc(C.open[1]) + '" target="_blank" rel="noopener">Open in Telegram <small>' + esc(C.open[0]) + "</small></a>" : "") +
      '<p class="st-small">' + esc(C.small || "") + "</p></aside>" +
      '<div class="st-phone"><div class="nph nph-c"><div class="nph-screen">' +
      '<div class="nph-status" aria-hidden="true"><span>9:41</span><span class="nph-icons"><i></i><b></b></span></div>' +
      '<div class="st-view"><iframe title="' + esc((C.title || []).join(" ")) + '" src="' + esc(location.pathname + location.search + location.hash) + '"></iframe></div>' +
      "</div></div></div>";
  });
})();
