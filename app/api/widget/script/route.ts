import { NextResponse } from "next/server";

/** Отдаёт JS виджета. Ключ виджета передаётся в query: ?key=XXX при подключении скрипта на сайте. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key") ?? "";

  const script = `
(function() {
  var key = ${JSON.stringify(key)};
  if (!key) return;
  var scriptEl = document.currentScript;
  var origin = scriptEl ? new URL(scriptEl.src).origin : '';
  if (!origin) return;

  var style = document.createElement('style');
  style.textContent = '.vt-widget-btn{position:fixed;bottom:20px;right:20px;width:56px;height:56px;border-radius:50%;border:none;background:#2563eb;color:#fff;cursor:pointer;box-shadow:0 4px 12px rgba(37,99,235,0.4);z-index:2147483647;display:flex;align-items:center;justify-content:center;}.vt-widget-btn:hover{background:#1d4ed8;}.vt-widget-frame{position:fixed;bottom:80px;right:20px;width:380px;height:500px;max-height:80vh;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,0.15);z-index:2147483646;background:#fff;}.vt-widget-frame iframe{width:100%;height:100%;border:0;border-radius:12px;}';
  document.head.appendChild(style);

  var btn = document.createElement('button');
  btn.className = 'vt-widget-btn';
  btn.setAttribute('aria-label', 'Открыть чат');
  btn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  document.body.appendChild(btn);

  var frameWrap = null;
  function toggle() {
    if (frameWrap && frameWrap.parentNode) {
      frameWrap.remove();
      frameWrap = null;
      return;
    }
    frameWrap = document.createElement('div');
    frameWrap.className = 'vt-widget-frame';
    var iframe = document.createElement('iframe');
    iframe.src = origin + '/widget/chat?key=' + encodeURIComponent(key);
    frameWrap.appendChild(iframe);
    document.body.appendChild(frameWrap);
  }
  btn.addEventListener('click', toggle);
})();
`.trim();

  return new NextResponse(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
