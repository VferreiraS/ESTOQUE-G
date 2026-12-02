(function(){
'use strict';
/* v181: mensagens temporárias em todas as conversas (pedido do dono).
   Regra: a mensagem vence 48 h depois de lida por TODOS os destinatários (privada: o outro; grupo/equipe: todos os membros atuais
   menos o autor). Hora da leitura de cada um = a última leitura conhecida dele que cobre a mensagem (recibo/“lidos” na nuvem);
   como esse registro avança a cada leitura nova, também vale a 1ª vez que este aparelho viu a mensagem lida por todos (a menor das duas).
   Se alguém nunca leu (ou a hora é desconhecida e o aparelho ainda não viu), a mensagem fica. */
var TTL=48*3600e3,KEY='lojasg.estoque99.temp-seen',seen=null,dirty=0;
function load(){if(seen)return seen;try{var o=JSON.parse(localStorage.getItem(KEY)||'{}');seen=o&&typeof o==='object'?o:{}}catch(e){seen={}}return seen}
function flush(){clearTimeout(dirty);dirty=setTimeout(function(){try{var ks=Object.keys(seen);if(ks.length>3000){ks.sort(function(a,b){return seen[a]-seen[b]});ks.slice(0,ks.length-3000).forEach(function(k){delete seen[k]})}localStorage.setItem(KEY,JSON.stringify(seen))}catch(e){}},300)}
/* times: um item por destinatário — número (ms da leitura), Infinity (leu, hora desconhecida) ou null (não leu) */
function readAt(key,times){if(!Array.isArray(times)||!times.length)return null;var mx=0;for(var i=0;i<times.length;i++){var t=times[i];if(t==null||t!==t)return null;if(t>mx)mx=t}
  var s=load(),now=Date.now();if(!s[key]){s[key]=now;flush()}return Math.min(mx,s[key])}
function left(key,times){var r=readAt(key,times);return r==null?null:r+TTL-Date.now()}
function fmt(ms){if(ms<=0)return 'Some agora';var h=Math.floor(ms/36e5);if(h>=1)return 'Some em '+h+' h'+(h<48&&ms%36e5>=6e4?' '+Math.floor(ms%36e5/6e4)+' min':'');return 'Some em '+Math.max(1,Math.ceil(ms/6e4))+' min'}
var NOTE='Mensagens somem 48 h depois de lidas.';
window.e99Temp={TTL:TTL,NOTE:NOTE,readAt:readAt,left:left,expired:function(key,times){var l=left(key,times);return l!=null&&l<=0},fmt:fmt,
  forget:function(key){var s=load();if(s[key]){delete s[key];flush()}},
  note:function(){return '<p class="e99-temp-note small" role="note"><span aria-hidden="true">⏱</span> '+NOTE+'</p>'},
  clock:function(ms){if(ms==null)return '';var t=fmt(ms);return '<span class="e99-tl" tabindex="0" role="img" title="'+t+'" aria-label="Mensagem temporária. '+t+'"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>'},
  /* time da leitura escondida no campo "at" de lidos/{uid} da equipe: 'ISO|ms36' (≤40; aparelhos antigos comparam o começo) */
  lidoAt:function(iso){return (String(iso||'').slice(0,30)+'|'+Date.now().toString(36)).slice(0,40)},
  lidoParse:function(s){s=String(s||'');var i=s.indexOf('|');if(i<0)return {at:s,t:Infinity};var t=parseInt(s.slice(i+1),36);return {at:s.slice(0,i),t:isFinite(t)&&t>0?t:Infinity}}};
try{var st=document.createElement('style');st.id='v181-temp-css';st.textContent='.e99-temp-note{margin:4px 12px;padding:6px 10px;border-radius:10px;background:rgba(229,9,20,.08);border:1px solid rgba(229,9,20,.25);color:#e6e6e6;font-size:13px;text-align:center}'
  +'.e99-tl{display:inline-flex;align-items:center;justify-content:center;min-width:24px;min-height:24px;margin-left:4px;color:#ff4d57;opacity:.8;vertical-align:middle;cursor:help}.e99-tl:hover,.e99-tl:focus{opacity:1;outline:none}';document.head.appendChild(st)}catch(e){}
})();
