/* v187 · camada profissional (pedido do dono: pesquisar repos públicos de estoque e
   adicionar funções que fazem sentido). Ideias reimplementadas com código próprio,
   sem copiar código de terceiros: status offline global (padrão offline-first de
   PWAs de inventário), ajuda de atalhos (?) e impressão limpa (relatórios
   print-ready). Sem mudança de dados, comportamento de negócio ou identidade. */
(function(){
'use strict';
var pill=null,wasOffline=false,hideTimer=0;
function ensurePill(){
  if(pill&&pill.isConnected)return pill;
  pill=document.createElement('div');
  pill.id='e187-net';
  pill.className='e187-net';
  pill.setAttribute('role','status');
  pill.setAttribute('aria-live','polite');
  pill.hidden=true;
  document.body.appendChild(pill);
  return pill;
}
function paint(){
  var p=ensurePill();
  clearTimeout(hideTimer);
  if(navigator.onLine===false){
    wasOffline=true;
    p.textContent='Sem internet — trabalhando offline';
    p.classList.remove('ok');
    p.hidden=false;
  }else if(wasOffline){
    wasOffline=false;
    p.textContent='Conexão restabelecida';
    p.classList.add('ok');
    p.hidden=false;
    hideTimer=setTimeout(function(){p.hidden=true},3000);
  }else{
    p.hidden=true;
  }
}
addEventListener('offline',paint);
addEventListener('online',paint);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',paint);
else paint();

/* Ajuda de atalhos: "?" fora de campos de texto (padrão de apps profissionais).
   Só documenta atalhos que já existem (Ctrl+K e "/" da busca v132, Esc, Ctrl+L do
   bloqueio no PC v182); não cria atalho novo de navegação. */
var dlg=null;
function typing(t){
  return !!(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||'')));
}
function openHelp(){
  if(dlg&&dlg.open)return;
  if(!dlg){
    dlg=document.createElement('dialog');
    dlg.id='e187-atalhos';
    dlg.className='e187-atalhos';
    dlg.setAttribute('aria-labelledby','e187-atalhos-t');
    dlg.innerHTML='<h2 id="e187-atalhos-t">Atalhos do teclado</h2>'
      +'<dl>'
      +'<div><dt><kbd>Ctrl</kbd> + <kbd>K</kbd></dt><dd>Busca geral</dd></div>'
      +'<div><dt><kbd>/</kbd></dt><dd>Busca geral</dd></div>'
      +'<div><dt><kbd>?</kbd></dt><dd>Esta ajuda</dd></div>'
      +'<div><dt><kbd>Esc</kbd></dt><dd>Fechar janela ou voltar</dd></div>'
      +'<div><dt><kbd>Ctrl</kbd> + <kbd>L</kbd></dt><dd>Bloquear o app (só no computador)</dd></div>'
      +'</dl>'
      +'<form method="dialog"><button class="primary" type="submit">Fechar</button></form>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close()});
  }
  try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}
  var b=dlg.querySelector('button');
  if(b)b.focus({preventScroll:true});
}
document.addEventListener('keydown',function(e){
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key!=='?'||typing(e.target))return;
  if(document.querySelector('dialog[open]'))return;
  if(document.body.classList.contains('locked'))return;
  e.preventDefault();
  openHelp();
});
window.e99Atalhos=openHelp;
})();
