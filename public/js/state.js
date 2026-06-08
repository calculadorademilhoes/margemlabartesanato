// ═══════════ THEME ═══════════
function getTheme(){try{return localStorage.getItem('precpro_theme')||'light';}catch(e){return 'light';}}
function applyTheme(t){document.documentElement.setAttribute('data-theme',t);var b=document.getElementById('theme-toggle');if(b)b.textContent=t==='dark'?'☀':'🌙';}
function toggleTheme(){var n=getTheme()==='dark'?'light':'dark';try{localStorage.setItem('precpro_theme',n);}catch(e){}applyTheme(n);}
applyTheme(getTheme());
function toggleSidebar(){var sb=document.getElementById('sidebar');var ov=document.getElementById('sidebar-overlay');sb.classList.toggle('open');ov.classList.toggle('show');}

// ═══════════ STATE ═══════════
var KEY='precpro_v2';
function loadState(){try{return JSON.parse(localStorage.getItem(KEY))||null;}catch(e){return null;}}
var S=loadState()||{empresas:[],ativaId:null,cfgs:{},custos:[],ingredientes:[],fichas:[],planos:[],dfModo:{},dfParcelas:{},historicoPrecos:[],encomendas:[],estoque:{},faturamento:[],orcamentos:[],clientes:[],_orcCont:{}};

var _saveTimer=null;
function showSaveIndicator(state){
  var el=document.getElementById('save-indicator');if(!el)return;
  el.classList.remove('error');
  if(state==='saving'){el.innerHTML='💾 Salvando...';el.classList.add('saving','show');}
  else if(state==='error'){el.innerHTML='⚠ Erro ao salvar';el.classList.remove('saving');el.classList.add('error','show');}
  else{el.innerHTML='✓ Salvo';el.classList.remove('saving');el.classList.add('show');clearTimeout(_saveTimer);_saveTimer=setTimeout(function(){el.classList.remove('show');},1600);}
}
function save(){
  showSaveIndicator('saving');
  try{
    localStorage.setItem(KEY,JSON.stringify(S));
    _unsavedChanges=false;
    syncToServer(); // debounced 2s — salva no MySQL sem bloquear UI
    setTimeout(function(){showSaveIndicator('saved');},120);
  }catch(e){showSaveIndicator('error');console.error('Save error:',e);}
}
function uid(){return Math.random().toString(36).slice(2)+Date.now().toString(36);}

function defaultCfg(id){
  return {empresaId:id,horasDia:8,diasMes:25,comissao:0.0333,impostoNF:0,cartao:0,impostoLucro:0,faturamentoDesejado:0,
    markups:{premium:{lucro:0.20,comissao:0,impostos:0,cartao:0},basico:{lucro:0.10,comissao:0,impostos:0,cartao:0},comissionado:{lucro:0.05,comissao:0.10,impostos:0,cartao:0},subReceita:{lucro:0,comissao:0,impostos:0,cartao:0}}};
}

var R$=function(v){return new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v||0);};
var clamp=function(v,a,b){return Math.min(Math.max(v,a),b);};

function parseBRL(v){if(!v)return 0;return parseFloat(String(v).replace(/\./g,'').replace(',','.'))||0;}
function formatBRLnum(v){return (v||0).toFixed(2).replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'.');}
function maskMoneyInput(input){var v=input.value.replace(/\D/g,'');v=(parseInt(v||0)/100).toFixed(2);v=v.replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'.');input.value=v;}

function escapeHtml(str){return String(str==null?'':str).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

function formatWhats(v){var d=v.replace(/\D/g,'');if(d.length>11)d=d.slice(0,11);if(d.length>=7)return '('+d.slice(0,2)+') '+d.slice(2,7)+'-'+d.slice(7);if(d.length>=2)return '('+d.slice(0,2)+') '+d.slice(2);return d;}

function normalizeState(){
  if(!S.dfModo)S.dfModo={};if(!S.dfParcelas)S.dfParcelas={};
  if(!S.historicoPrecos)S.historicoPrecos=[];if(!S.encomendas)S.encomendas=[];
  if(!S.estoque)S.estoque={};if(!S.faturamento)S.faturamento=[];
  if(!S.orcamentos)S.orcamentos=[];if(!S.clientes)S.clientes=[];if(!S._orcCont)S._orcCont={};
}
normalizeState();

// Sync para o servidor (debounced 2s)
var _syncTimer=null;
function syncToServer(cb){
  clearTimeout(_syncTimer);
  _syncTimer=setTimeout(function(){
    var session=getSession();if(!session)return;
    fetch('/api/data/'+session.id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(S)})
      .then(function(r){if(r.ok&&cb)cb();})
      .catch(function(e){console.warn('[Sync] Falhou:',e.message);});
  },cb?0:2000); // imediato se callback (logout), debounced nos saves normais
}

// Busca estado do servidor
function fetchServerState(userId,cb){
  fetch('/api/data/'+userId).then(function(r){return r.json();}).then(function(res){
    if(res&&res.dados)cb(res.dados);else cb(null);
  }).catch(function(){cb(null);});
}
