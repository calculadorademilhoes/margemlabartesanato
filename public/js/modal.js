// ═══════════ MODAL ═══════════
var _modalConfirmCb=null;
function openModal(title,bodyHTML,confirmCb,confirmLabel,showFooter){
  if(confirmLabel===undefined)confirmLabel='Salvar';
  if(showFooter===undefined)showFooter=true;
  document.getElementById('modal-title').textContent=title;
  document.getElementById('modal-body').innerHTML=bodyHTML;
  document.getElementById('modal-footer').style.display=showFooter?'flex':'none';
  document.getElementById('modal-confirm').textContent=confirmLabel;
  _modalConfirmCb=confirmCb;
  document.getElementById('modal-confirm').onclick=function(){if(_modalConfirmCb)_modalConfirmCb();};
  document.getElementById('modal').style.display='flex';
}
function closeModal(){document.getElementById('modal').style.display='none';document.getElementById('modal-box').classList.remove('modal-lg');}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeModal();});
document.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey) && (e.key==='s'||e.key==='S')){e.preventDefault();save();}});

window.addEventListener('beforeunload',function(e){
  if(currentPage==='fichaEditor' && _unsavedChanges){
    e.preventDefault();
    e.returnValue='Você tem alterações não salvas. Deseja sair mesmo assim?';
    return e.returnValue;
  }
});

function tip(label, text){
  return '<span class="tt">'+label+'<span class="tt-icon">?</span><span class="tt-content">'+text+'</span></span>';
}

// ═══════════ TOAST ═══════════
var _toastTimer=null;
function toast(msg){
  var el=document.getElementById('toast');
  if(!el){
    el=document.createElement('div');
    el.id='toast';
    el.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:var(--ink);color:#fff;padding:10px 20px;border-radius:8px;font-size:13px;z-index:99999;opacity:0;transition:opacity .2s;pointer-events:none;white-space:nowrap';
    document.body.appendChild(el);
  }
  el.textContent=msg;
  el.style.opacity='1';
  clearTimeout(_toastTimer);
  _toastTimer=setTimeout(function(){el.style.opacity='0';},2400);
}
