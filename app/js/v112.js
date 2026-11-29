
(function(){
'use strict';
/* v178: os botões Lilás/Violeta/Cinza saíram de Preferências (app só preto e vermelho desde a v174); a chave salva continua e qualquer valor cai no mesmo visual. */
/* v112: tema do aparelho (lojasg.estoque99.ui-theme = lilas | violeta | cinza; padrão lilas). (v122: o gráfico do Início saiu.) */
var D=document,K='lojasg.estoque99.ui-theme',LIST=[['lilas','Lilás','#E7B8EF','#0B090D'],['violeta','Violeta + Lima','#C6FF34','#000000'],['cinza','Cinza + Lima','#C7FF2E','#0A0A0A']];
function cur(){var t='';try{t=localStorage.getItem(K)||''}catch(x){}return LIST.some(function(l){return l[0]===t})?t:'lilas'}
function apply(t){D.documentElement.setAttribute('data-e99-theme',t);var bg=(LIST.filter(function(l){return l[0]===t})[0]||LIST[0])[3];var m=D.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',bg)}
window.e99Theme={get:cur,list:function(){return LIST.map(function(l){return l[0]})},set:function(t){if(!LIST.some(function(l){return l[0]===t}))return;try{localStorage.setItem(K,t)}catch(x){}apply(t);
  try{if(typeof render==='function'&&typeof authSession!=='undefined'&&authSession)render()}catch(x){}row()}};
apply(cur());
function row(){var old=D.getElementById('pref-theme-row');if(old)old.remove()}
var r0=render;render=function(){var r=r0.apply(this,arguments);try{row(false)}catch(x){}return r};
if(typeof window.e99PrefsRefresh==='function'){var pr=window.e99PrefsRefresh;window.e99PrefsRefresh=function(){var r=pr.apply(this,arguments);setTimeout(function(){row(false)},90);return r}}
setInterval(function(){if(!D.hidden)try{row(false)}catch(x){}},1500);
})();
