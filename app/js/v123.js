
(function(){
'use strict';
/* v188: o S é o logo novo (prateleiras com cortes de corredor); favicon icons/stok.svg (PNG -v188 publicado na v189).
   v123: aparelho Apple usa a fonte do sistema (SF); logo = ícone squircle de vidro com o S nas cores do tema (ícone original, não é o da Apple). */
var D=document,H=D.documentElement;
try{var ua=navigator.userAgent||'',pf=navigator.platform||'';if(/iPhone|iPad|iPod|Macintosh|Mac OS X/.test(ua)||/^Mac|iPhone|iPad/.test(pf))H.classList.add('e99-apple')}catch(e){}
var S='M15 12.5H85V27.5H35V37.5H85V47.5H15zM15 52.5H85V87.5H15V72.5H65V62.5H15z';
function tok(n,d){var v='';try{v=getComputedStyle(D.body||H).getPropertyValue(n).trim()}catch(e){}return /^#[0-9a-f]{3,8}$/i.test(v)?v:d}
/* v192: logo vigente = opção A (S de duas caixas, preto sobre quadrado vermelho), igual a icons/stok.svg */
function svg(){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="#F50001"/><path fill="#000" fill-rule="evenodd" d="M10 9h28v14H10zM18 15v4h20v-4zM10 25h28v14H10zM10 29v4h20v-4z"/></svg>'}
var last='';function uri(){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg())}
function paint(){var u=uri();last=u;D.querySelectorAll('.logo img,img[data-e99-logo],img.entry-logo').forEach(function(im){if(im.getAttribute('src')!==u)im.setAttribute('src',u)})}
window.e99LogoV123=function(){paint();return last};
['render','renderAuth'].forEach(function(n){var f=window[n];if(typeof f!=='function')return;window[n]=function(){var r=f.apply(this,arguments);try{paint()}catch(e){}return r}});
if(typeof window.e99ApplySeason==='function'){var as=window.e99ApplySeason;window.e99ApplySeason=function(){var r=as.apply(this,arguments);try{paint()}catch(e){}return r}}
if(typeof window.e99LogoPaint==='function'){var lp=window.e99LogoPaint;window.e99LogoPaint=function(){var r=lp.apply(this,arguments);try{paint()}catch(e){}return r}}
try{new MutationObserver(function(){setTimeout(paint,0)}).observe(H,{attributes:true,attributeFilter:['data-e99-theme']});new MutationObserver(function(ms){if(ms.some(function(m){var t=m.target;return t.tagName==='IMG'&&t.getAttribute('src')!==last&&t.matches('.logo img,img[data-e99-logo],img.entry-logo')}))paint()}).observe(D.documentElement,{attributes:true,attributeFilter:['src'],subtree:true,childList:false})}catch(e){}
/* o tema do mês trocava o ícone da aba por um SVG: fica o ícone novo */
function fav(){var l=D.querySelector('link[rel="icon"]');if(window.e99TitleState&&e99TitleState().on)return;if(l&&l.getAttribute('href')!=='icons/stok.svg'){l.setAttribute('type','image/svg+xml');l.setAttribute('href','icons/stok.svg')}}
setInterval(fav,4000);paint();fav();setTimeout(paint,300);
})();
