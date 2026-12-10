/* v191 · troca emoji usados como ícone por ícones de linha (um só conjunto, SVG inline 24×24, traço 1.8).
   Só aparência: o texto e o comportamento do botão ficam iguais. Observa o DOM com custo mínimo
   (agrupa mutações num quadro de animação). */
(function(){
  var P={
    '🔒':'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    '🔓':'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
    '📷':'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    '📎':'<path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7.5-7.5"/>',
    '🗑️':'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>','🗑':'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    '✏️':'<path d="M4 20h4L19 9l-4-4L4 16z"/>','✏':'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    '📦':'<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
    '🔔':'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    '⚙️':'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    '📄':'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    '🖨️':'<path d="M7 9V3h10v6M7 17H4V9h16v8h-3"/><rect x="7" y="14" width="10" height="7"/>',
    '⬇️':'<path d="M12 4v12M6 11l6 6 6-6M5 20h14"/>','📤':'<path d="M12 16V4M6 9l6-6 6 6M5 20h14"/>'
  };
  var RE=new RegExp('^\\s*('+Object.keys(P).map(function(k){return k.replace(/[️]/g,'\\uFE0F')}).join('|')+')\\s*');
  function svg(k){return '<svg class="e191-ic" viewBox="0 0 24 24" aria-hidden="true">'+P[k]+'</svg>'}
  function fix(root){
    var els=(root||document).querySelectorAll?(root||document).querySelectorAll('button,a,.btn,[role=button]'):[];
    for(var i=0;i<els.length;i++){var el=els[i],t=el.firstChild;
      if(!t||t.nodeType!==3||el.querySelector('.e191-ic'))continue;var m=t.nodeValue.match(RE);if(!m)continue;
      t.nodeValue=t.nodeValue.slice(m[0].length);el.insertAdjacentHTML('afterbegin',svg(m[1]))}
  }
  var q=false;function sched(){if(q)return;q=true;requestAnimationFrame(function(){q=false;try{fix(document.body)}catch(e){}})}
  function start(){fix(document.body);try{new MutationObserver(sched).observe(document.body,{childList:true,subtree:true})}catch(e){}}
  window.e191Icons={fix:fix,map:P};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
