// ═══════════ NAV — ACCORDION ═══════════
var NAV_TREE=[
  {id:'dashboard', label:'Dashboard', solo:true},
  {id:'grp_produtos', label:'Produtos', children:[
    {id:'fichas',       label:'Fichas Técnicas'},
    {id:'receitas',     label:'Quadro de Receitas'},
    {id:'ingredientes', label:'Ingredientes'}
  ]},
  {id:'grp_vendas', label:'Vendas', children:[
    {id:'orcamentos',  label:'Orçamentos'},
    {id:'clientes',    label:'Clientes'},
    {id:'encomendas',  label:'Encomendas'},
    {id:'compras',     label:'Lista de Compras'}
  ]},
  {id:'grp_plan', label:'Planejamento', children:[
    {id:'planejamento', label:'Planejamento Mensal'},
    {id:'faturamento',  label:'Faturamento'}
  ]},
  {id:'grp_fin', label:'Financeiro', children:[
    {id:'contasReceber',   label:'Contas a Receber'},
    {id:'pontoEquilibrio', label:'Ponto de Equilíbrio'},
    {id:'custos',          label:'Despesas Fixas'}
  ]},
  {id:'grp_sis', label:'Sistema', children:[
    {id:'configuracoes', label:'Configurações'},
    {id:'backup',        label:'Backup & Dados'}
  ]}
];

// Estado do accordion — grupos abertos por padrão
var _navOpen={grp_produtos:true};

function getNavParentGroup(pageId){
  var aliases={fichaEditor:'fichas',orcamentoEditor:'orcamentos'};
  var pid=aliases[pageId]||pageId;
  for(var i=0;i<NAV_TREE.length;i++){
    var item=NAV_TREE[i];
    if(item.children){
      for(var j=0;j<item.children.length;j++){
        if(item.children[j].id===pid)return item.id;
      }
    }
  }
  return null;
}

function toggleNavGroup(groupId){
  _navOpen[groupId]=!_navOpen[groupId];
  renderSidebar();
}

var currentPage='dashboard';
var currentFichaId=null;
var _unsavedChanges=false;

var _NAV_TITLES={
  dashboard:'Dashboard',fichas:'Fichas Técnicas',fichaEditor:'Editor de Ficha',
  receitas:'Quadro de Receitas',ingredientes:'Ingredientes',
  orcamentos:'Orçamentos & Pedidos',orcamentoEditor:'Editor de Orçamento',
  clientes:'Clientes',encomendas:'Calendário de Encomendas',
  compras:'Lista de Compras',planejamento:'Planejamento',faturamento:'Faturamento',
  contasReceber:'Contas a Receber',pontoEquilibrio:'Ponto de Equilíbrio',custos:'Despesas Fixas',
  configuracoes:'Configurações',backup:'Backup & Dados'
};

function goTo(page,extra){
  if(currentPage==='fichaEditor' && _unsavedChanges){
    if(!confirm('Você tem alterações não salvas na ficha. Deseja sair mesmo assim?'))return;
  }
  currentPage=page;
  if(extra)currentFichaId=extra;
  _unsavedChanges=false;
  document.getElementById('empresa-dd').style.display='none';
  if(window.innerWidth<=900){
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('show');
  }
  renderSidebar();renderContent();
}

function renderSidebar(){
  var emp=S.empresas.find(function(e){return e.id===S.ativaId;});
  document.getElementById('empresa-nome-btn').textContent=emp?emp.nome:'Selecionar empresa';
  document.getElementById('header-sub').textContent=emp?emp.nome:'';

  var aliases={fichaEditor:'fichas',orcamentoEditor:'orcamentos'};
  var pgActive=aliases[currentPage]||currentPage;

  // Auto-abre o grupo pai da página ativa
  var parentGroup=getNavParentGroup(pgActive);
  if(parentGroup&&_navOpen[parentGroup]===undefined){_navOpen[parentGroup]=true;}

  document.getElementById('nav').innerHTML=NAV_TREE.map(function(item){
    if(item.solo){
      var active=pgActive===item.id;
      return '<button class="nav-solo '+(active?'active':'')+'" onclick="goTo(\''+item.id+'\')">'+item.label+'</button>';
    }
    var isOpen=!!_navOpen[item.id];
    var hasActive=!!(item.children&&item.children.some(function(c){return c.id===pgActive;}));
    var childrenHTML=(item.children||[]).map(function(child){
      var active=pgActive===child.id;
      return '<button class="nav-sub-btn '+(active?'active':'')+'" onclick="goTo(\''+child.id+'\')">'+child.label+'</button>';
    }).join('');
    return '<div class="nav-group">'+
      '<button class="nav-group-btn'+(hasActive?' has-active':'')+(isOpen?' open':'')+'" onclick="toggleNavGroup(\''+item.id+'\')">'+
        '<span>'+item.label+'</span>'+
        '<span class="nav-chevron'+(isOpen?' open':'')+'">›</span>'+
      '</button>'+
      '<div class="nav-sub-wrap'+(isOpen?' open':'')+'"><div class="nav-sub-inner">'+childrenHTML+'</div></div>'+
    '</div>';
  }).join('');

  document.getElementById('header-title').textContent=_NAV_TITLES[currentPage]||currentPage;
}

function renderContent(){
  var eid=S.ativaId;var content=document.getElementById('content');
  if(!eid&&currentPage!=='dashboard'&&currentPage!=='backup'){content.innerHTML='<div class="empty"><div class="empty-icon">◯</div><div class="empty-title">Selecione uma empresa</div></div>';return;}
  var pages={
    dashboard:renderDashboard,configuracoes:renderConfiguracoes,custos:renderCustos,
    ingredientes:renderIngredientes,fichas:renderFichas,fichaEditor:renderFichaEditor,
    receitas:renderReceitas,planejamento:renderPlanejamento,pontoEquilibrio:renderPontoEquilibrio,
    backup:renderBackup,encomendas:renderEncomendas,compras:renderCompras,
    faturamento:renderFaturamento,contasReceber:renderContasReceber,
    orcamentos:renderOrcamentos,orcamentoEditor:renderOrcamentoEditor,clientes:renderClientes
  };
  var fn=pages[currentPage]||renderDashboard;
  content.innerHTML=fn(eid)+renderFooter();
  if(currentPage==='custos')initDFInputs();
}
function renderFooter(){var year=new Date().getFullYear();return '<div class="editorial-footer no-print"><span>'+year+'</span><div class="divider"></div><span>cria PREÇO</span></div>';}

// ═══════════ EMPRESA ═══════════
function addEmpresa(){var inp=document.getElementById('nova-empresa-input');var nome=inp.value.trim();if(!nome)return;var id=uid();S.empresas.push({id:id,nome:nome});S.cfgs[id]=defaultCfg(id);if(!S.ativaId)S.ativaId=id;inp.value='';save();renderSidebar();renderContent();}
function setEmpresaAtiva(id){S.ativaId=id;save();document.getElementById('empresa-dd').style.display='none';renderSidebar();renderContent();}
function delEmpresa(id){if(S.empresas.length<=1){alert('Mantenha ao menos uma empresa.');return;}S.empresas=S.empresas.filter(function(e){return e.id!==id;});if(S.ativaId===id)S.ativaId=S.empresas[0]?S.empresas[0].id:null;save();renderSidebar();renderContent();}
function toggleEmpresaDD(){var dd=document.getElementById('empresa-dd');dd.style.display=dd.style.display==='none'?'block':'none';renderEmpresaList();}
function renderEmpresaList(){var el=document.getElementById('empresa-list');if(!el)return;el.innerHTML=S.empresas.length===0?'<p style="font-size:12px;color:var(--text-faint);text-align:center;padding:14px">Nenhuma</p>':S.empresas.map(function(e){return '<div class="empresa-item"><span onclick="setEmpresaAtiva(\''+e.id+'\')" style="flex:1">'+(S.ativaId===e.id?'● ':'○ ')+e.nome+'</span><button class="btn-icon" onclick="event.stopPropagation();delEmpresa(\''+e.id+'\')" style="color:var(--red)">×</button></div>';}).join('');}
document.addEventListener('click',function(e){var dd=document.getElementById('empresa-dd');var box=document.querySelector('.empresa-box');if(dd&&box&&!box.contains(e.target))dd.style.display='none';});
