// CCE StableOS — "Back to app" bar for print windows (v4.78.0).
// Receipts, statements, contracts and Show Office sheets open in a new
// window. On iPhone (home-screen app) that window has no browser controls,
// so after the print sheet closes there was no way back to the app.
// ccePrintBar.attach(win) adds a sticky bar with a Back pill and a Print
// pill. It is hidden when printing, so the paper is unchanged.
(function(){
  const svg=d=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
  const BACK=svg('<path d="m12 19-7-7 7-7M19 12H5"/>');
  const PRINT=svg('<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>');
  const CSS=[
    '.cce-printbar{position:sticky;top:0;z-index:50;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 16px;padding:10px 16px;padding-top:max(10px,env(safe-area-inset-top));background:#FCFAF4;border-bottom:1px solid #E3D9C6;font-family:Cairo,system-ui,-apple-system,"Segoe UI",Arial,sans-serif}',
    '.cce-pill{-webkit-appearance:none;appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 18px;border-radius:999px;font:700 14px/1 Cairo,system-ui,-apple-system,"Segoe UI",Arial,sans-serif;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}',
    '.cce-pill svg{flex:none}',
    '.cce-pill-back{background:#fff;color:#1E2B4A;border:1.5px solid #1E2B4A}',
    '.cce-pill-print{background:#C9A24C;color:#1E2B4A;border:1.5px solid #C9A24C}',
    '.toolbar .cce-pill{height:40px;padding:0 18px;border-radius:999px;font:700 14px/1 Cairo,system-ui,-apple-system,"Segoe UI",Arial,sans-serif}',
    '.toolbar .cce-pill-back{background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.75)}',
    '.toolbar .cce-pill-print{background:#C9A24C;color:#1E2B4A;border:1.5px solid #C9A24C}',
    '.toolbar .cce-pill-back+span{flex:1;min-width:0;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.toolbar{justify-content:space-between!important}',
    '[dir=rtl] .cce-pill-back svg{transform:scaleX(-1)}',
    '@media print{.cce-printbar,.cce-pill{display:none!important}}'
  ].join('');

  function isArabic(){
    try{return (typeof currentLang!=='undefined'?currentLang:document.documentElement.lang)==='ar';}catch(e){return false;}
  }
  function appUrl(){return location.href.split('#')[0];}
  // Closing works for a window the app opened. If the phone keeps it open,
  // go to the app in this window instead.
  function backHandler(){
    return 'window.close();setTimeout(function(){location.replace('+JSON.stringify(appUrl())+')},400)';
  }
  function backButton(doc,label){
    const b=doc.createElement('button');
    b.type='button';b.className='cce-pill cce-pill-back';b.id='ccePrintBack';
    b.setAttribute('onclick',backHandler());
    b.innerHTML=BACK+'<span>'+label+'</span>';
    return b;
  }

  // options.viewport: give the page phone width (only for pages that fit it).
  function attach(win,options={}){
    if(!win||win.closed)return;
    let doc;
    try{doc=win.document;}catch(e){return;}
    if(!doc||!doc.body||doc.getElementById('ccePrintBack'))return;
    const ar=isArabic();
    const labels=ar?{back:'رجوع للتطبيق',print:'طباعة'}:{back:'Back to app',print:'Print'};
    const style=doc.createElement('style');
    style.id='ccePrintBarCss';style.textContent=CSS;
    (doc.head||doc.documentElement).appendChild(style);
    if(options.viewport&&!doc.querySelector('meta[name=viewport]')){
      const m=doc.createElement('meta');m.name='viewport';m.content='width=device-width,initial-scale=1,viewport-fit=cover';
      (doc.head||doc.documentElement).appendChild(m);
    }
    let bar=doc.querySelector('.toolbar');
    if(bar){
      // Show Office sheets already have a navy toolbar with Print.
      bar.insertBefore(backButton(doc,labels.back),bar.firstChild);
      const print=bar.querySelector('button:not(.cce-pill)');
      if(print){print.className='cce-pill cce-pill-print';print.innerHTML=PRINT+'<span>'+labels.print+'</span>';}
    }else{
      bar=doc.createElement('div');
      bar.className='cce-printbar';bar.id='ccePrintBar';
      if(ar)bar.setAttribute('dir','rtl');
      const print=doc.createElement('button');
      print.type='button';print.className='cce-pill cce-pill-print';
      print.setAttribute('onclick','window.print()');
      print.innerHTML=PRINT+'<span>'+labels.print+'</span>';
      bar.appendChild(backButton(doc,labels.back));
      bar.appendChild(print);
      doc.body.insertBefore(bar,doc.body.firstChild);
    }
    // Wide A4 pages are zoomed out on a phone; keep the bar at finger size.
    let zoom=1;
    if(!options.viewport){
      try{
        const coarse=win.matchMedia&&win.matchMedia('(pointer:coarse)').matches;
        const ratio=doc.documentElement.clientWidth/(win.screen&&win.screen.width||doc.documentElement.clientWidth);
        if(coarse&&ratio>1.2){zoom=Math.min(3,ratio);bar.style.zoom=String(zoom);}
      }catch(e){}
    }
    // Full width: cancel the body's own margin and padding (zoom scales margins).
    if(bar.id==='ccePrintBar'){
      try{
        const cs=win.getComputedStyle(doc.body);
        const px=k=>(parseFloat(cs[k])||0)/zoom;
        bar.style.marginTop=-(px('marginTop')+px('paddingTop'))+'px';
        bar.style.marginLeft=-(px('marginLeft')+px('paddingLeft'))+'px';
        bar.style.marginRight=-(px('marginRight')+px('paddingRight'))+'px';
        bar.style.marginBottom=(16/zoom)+'px';
      }catch(e){}
    }
  }

  window.ccePrintBar=Object.freeze({attach});
})();
