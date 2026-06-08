// ═══════════ FICHAS ═══════════
var EMOJI_OPTIONS=['🎂','🧁','🍰','🍩','🥐','🍪','🍫','🍬','🍭','🍮','🥧','🥖','🍞','🥯','🥞','🧇','🍯','🍓','🍒','🍇','🍎','🍌','🥥','🥜','☕','🍵','🥛','🍶','🎁','🌸','🌹','🌻','💐','✨','⭐','💛','🔥','💎','👑','🎀'];
var _fichasFiltro='todas';
function setFichasFiltro(f){_fichasFiltro=f;renderContent();}

function renderFichas(eid){
  var todas=S.fichas.filter(function(f){return f.empresaId===eid;});
  var fichas=todas.filter(function(f){if(_fichasFiltro==='sub')return f.categoria==='sub-receita';if(_fichasFiltro==='produtos')return f.categoria!=='sub-receita';return true;});
  var qtdTodas=todas.length;
  var qtdSub=todas.filter(function(f){return f.categoria==='sub-receita';}).length;
  var qtdProd=qtdTodas-qtdSub;
  var catBadge={premium:'badge-premium',basico:'badge-basico',comissionado:'badge-comissionado','sub-receita':'badge-sub'};
  var catLabels={premium:'Premium',basico:'Básico',comissionado:'Comissionado','sub-receita':'Sub-Receita'};
  var cards=fichas.map(function(f){
    var c=calcCustoFicha(f,eid);var sug=calcSugestao(c.total,f.categoria,eid);
    var preco=f.precoVenda!=null?f.precoVenda:sug;
    var isSub=f.categoria==='sub-receita';
    var mg=preco>0?((preco-c.total)/preco)*100:0;
    var mgC=mg>=20?'var(--green)':mg>=10?'var(--orange)':'var(--red)';
    var rendTxt=(f.rendimento||1)+' '+(f.rendimentoUnidade||'un');
    var nIng=(f.ingredientes||[]).filter(function(i){return i.ingId;}).length;
    var nEmb=(f.embalagens||[]).filter(function(i){return i.ingId;}).length;
    var nSub=(f.subReceitas||[]).filter(function(i){return i.fichaId;}).length;
    var contadores='<div style="font-size:11px;color:var(--text-muted);margin-top:10px">📦 '+nIng+' ingrediente'+(nIng===1?'':'s')+(nSub>0?' • '+nSub+' sub':'')+(nEmb>0?' • '+nEmb+' embalagem'+(nEmb===1?'':'s'):'')+'</div>';
    var bottomInfo=isSub?'<div style="grid-column:span 2;font-size:11px;color:var(--text-muted)">Rend: <strong>'+rendTxt+'</strong> • Custo: <strong style="color:var(--accent)">'+R$((f.rendimento||1)>0?c.total/(f.rendimento||1):0)+'</strong></div>':'<div style="grid-column:span 2;font-size:11px;font-weight:600;color:'+mgC+';text-transform:uppercase;letter-spacing:0.1em">Margem '+mg.toFixed(1)+'%</div>';
    return '<div class="card"><div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px"><span class="badge '+(catBadge[f.categoria]||'badge-basico')+'">'+(catLabels[f.categoria]||f.categoria)+'</span>'+(f.emoji?'<span class="ficha-emoji">'+f.emoji+'</span>':'')+'</div><div style="font-family:var(--font-display);font-size:22px;margin-top:12px;color:var(--ink);line-height:1.1">'+(f.nome||'Sem nome')+'</div>'+contadores+'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;background:var(--bg-soft);border-radius:12px;padding:16px;margin-top:14px"><div><div class="label-eyebrow" style="margin-bottom:4px">Custo</div><div style="font-family:var(--font-display);font-size:18px;color:var(--ink)">'+R$(c.total)+'</div></div><div><div class="label-eyebrow" style="margin-bottom:4px">'+(isSub?'Tipo':'Preço')+'</div><div style="font-family:var(--font-display);font-size:18px;color:var(--accent)">'+(isSub?'Sub':R$(preco))+'</div></div>'+bottomInfo+'</div><div style="display:flex;justify-content:flex-end;gap:6px;margin-top:14px;flex-wrap:wrap"><button class="btn-duplicate" onclick="duplicarFicha(\''+f.id+'\')">⎘ Duplicar</button><button class="btn btn-outline btn-sm" onclick="goTo(\'fichaEditor\',\''+f.id+'\')">Editar</button><button class="btn-icon" onclick="delFicha(\''+f.id+'\')">×</button></div></div>';
  }).join('');
  return '<div class="tabs"><div class="tab '+(_fichasFiltro==='todas'?'active':'')+'" onclick="setFichasFiltro(\'todas\')">Todas ('+qtdTodas+')</div><div class="tab '+(_fichasFiltro==='produtos'?'active':'')+'" onclick="setFichasFiltro(\'produtos\')">Produtos ('+qtdProd+')</div><div class="tab '+(_fichasFiltro==='sub'?'active':'')+'" onclick="setFichasFiltro(\'sub\')">Sub-Receitas ('+qtdSub+')</div></div><div class="filter-bar"><button class="btn btn-primary" onclick="newFicha()" style="margin-left:auto">+ Nova Ficha</button></div>'+(fichas.length===0?'<div class="empty"><div class="empty-icon">◯</div><div class="empty-title">Nenhuma ficha</div></div>':'<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">'+cards+'</div>');
}

function newFicha(){
  var f={id:uid(),empresaId:S.ativaId,nome:'Nova Ficha',tipo:'',categoria:'basico',rendimento:1,rendimentoUnidade:'un',tempoPreparo:0,precoVenda:null,emoji:'',ingredientes:[],subReceitas:[],embalagens:[]};
  S.fichas.push(f);save();goTo('fichaEditor',f.id);
}

function duplicarFicha(fichaId){
  var f=S.fichas.find(function(x){return x.id===fichaId;});
  if(!f){alert('Ficha não encontrada.');return;}
  var copia=JSON.parse(JSON.stringify(f));
  copia.id=uid();
  copia.nome=(f.nome||'Sem nome')+' (cópia)';
  ['ingredientes','embalagens','subReceitas'].forEach(function(k){
    if(Array.isArray(copia[k])){copia[k]=copia[k].map(function(it){return Object.assign({},it,{id:uid()});});}
  });
  S.fichas.push(copia);
  save();renderContent();
}

function delFicha(id){if(!confirm('Excluir?'))return;S.fichas=S.fichas.filter(function(f){return f.id!==id;});save();renderContent();}
function updFicha(field,val){var f=S.fichas.find(function(x){return x.id===currentFichaId;});if(!f)return;f[field]=val;_unsavedChanges=true;save();renderContent();}
function addFichaItem(tipo){
  var f=S.fichas.find(function(x){return x.id===currentFichaId;});
  if(!f)return;
  if(!f[tipo])f[tipo]=[];
  var novoId = uid();
  if(tipo==='subReceitas')f[tipo].push({id:novoId,fichaId:'',qty:0});
  else f[tipo].push({id:novoId,ingId:'',qty:0});
  _unsavedChanges=true;
  save();
  renderContent();
}

function updFichaItem(tipo, itemId, field, val) {
  var f = S.fichas.find(function(x){ return x.id === currentFichaId; });
  if (!f || !f[tipo]) return;
  var it = f[tipo].find(function(i){ return i.id === itemId; });
  if (!it) return;
  it[field] = val;
  var lista = f[tipo];
  var idx = lista.indexOf(it);
  var ehUltima = (idx === lista.length - 1);
  var campoSelecao = (tipo === 'subReceitas') ? 'fichaId' : 'ingId';
  if (ehUltima && field === campoSelecao && val) {
    if (tipo === 'subReceitas') f[tipo].push({ id: uid(), fichaId: '', qty: 0 });
    else f[tipo].push({ id: uid(), ingId: '', qty: 0 });
  }
  _unsavedChanges=true;
  save();renderContent();
}

function delFichaItem(tipo, itemId) {
  var f = S.fichas.find(function(x){ return x.id === currentFichaId; });
  if (!f || !f[tipo]) return;
  f[tipo] = f[tipo].filter(function(i){ return i.id !== itemId; });
  var campoSelecao = (tipo === 'subReceitas') ? 'fichaId' : 'ingId';
  var lista = f[tipo];
  while (lista.length >= 2) {
    var ultima = lista[lista.length - 1];
    var penultima = lista[lista.length - 2];
    if (!ultima[campoSelecao] && !penultima[campoSelecao]) lista.pop();
    else break;
  }
  _unsavedChanges=true;
  save();renderContent();
}

function salvarFicha(){
  var f=S.fichas.find(function(x){return x.id===currentFichaId;});
  if(!f)return alert('Ficha não encontrada.');
  if(!f.nome||f.nome.trim()===''||f.nome==='Nova Ficha')return alert('⚠️ Dê um nome à sua ficha antes de salvar.');
  if(!f.rendimento||f.rendimento<=0)return alert('⚠️ Informe o rendimento da ficha.');
  var ingsPreenchidos=(f.ingredientes||[]).filter(function(i){return i.ingId;});
  var subsPreenchidas=(f.subReceitas||[]).filter(function(i){return i.fichaId;});
  var embsPreenchidas=(f.embalagens||[]).filter(function(i){return i.ingId;});
  var temItens=ingsPreenchidos.length+subsPreenchidas.length+embsPreenchidas.length;
  if(temItens===0){if(!confirm('Esta ficha não tem ingredientes, sub-receitas ou embalagens. Salvar mesmo assim?'))return;}
  var btn=document.getElementById('btn-salvar-ficha');
  if(btn){
    btn.disabled=true;btn.innerHTML='✓ Salvo!';btn.style.background='var(--green)';
    _unsavedChanges=false;
    save();
    setTimeout(function(){goTo('fichas');},800);
  }
}

// Callbacks globais para selects da ficha
function selectFichaIng(itemId, ingId) {
  updFichaItem('ingredientes', itemId, 'ingId', ingId);
}
function selectFichaEmb(itemId, ingId) {
  updFichaItem('embalagens', itemId, 'ingId', ingId);
}
function selectFichaSub(itemId, fichaId) {
  updFichaItem('subReceitas', itemId, 'fichaId', fichaId);
}

function showEmojiPicker(){
  var f=S.fichas.find(function(x){return x.id===currentFichaId;});
  if(!f)return;
  var html='<div style="margin-bottom:12px;color:var(--text-muted);font-size:13px">Escolha um emoji:</div><div class="emoji-picker"><button class="emoji-pick-item '+(!f.emoji?'selected':'')+'" onclick="setFichaEmoji(\'\')" title="Sem emoji">∅</button>'+EMOJI_OPTIONS.map(function(e){return '<button class="emoji-pick-item '+(f.emoji===e?'selected':'')+'" onclick="setFichaEmoji(\''+e+'\')">'+e+'</button>';}).join('')+'</div>';
  openModal('🎨 Escolher Emoji', html, null, '', false);
}
function setFichaEmoji(emoji){
  var f=S.fichas.find(function(x){return x.id===currentFichaId;});
  if(!f)return;
  f.emoji=emoji;_unsavedChanges=true;save();closeModal();renderContent();
}

var _simPrice=null;
function updateSimulator(price){
  _simPrice=parseFloat(price)||0;
  var f=S.fichas.find(function(x){return x.id===currentFichaId;});
  if(!f)return;
  var eid=f.empresaId;
  var c=calcCustoFicha(f,eid);
  var lucroUn=_simPrice-c.total;
  var mg=_simPrice>0?(lucroUn/_simPrice)*100:0;
  var plano=S.planos.find(function(p){return p.fichaId===f.id&&p.empresaId===eid;});
  var qty=plano?plano.qty||0:0;
  var lucroMes=lucroUn*qty;

  var elPrice=document.getElementById('sim-price-display');
  var elMargem=document.getElementById('sim-margem');
  var elLucroUn=document.getElementById('sim-lucro-un');
  var elLucroMes=document.getElementById('sim-lucro-mes');
  if(elPrice)elPrice.textContent=R$(_simPrice);
  if(elMargem){elMargem.textContent=mg.toFixed(1)+'%';elMargem.style.color=mg>=20?'var(--green)':mg>=10?'var(--orange)':'var(--red)';}
  if(elLucroUn){elLucroUn.textContent=R$(lucroUn);elLucroUn.style.color=lucroUn>=0?'var(--green)':'var(--red)';}
  if(elLucroMes){elLucroMes.textContent=qty>0?R$(lucroMes):'—';elLucroMes.style.color=lucroMes>=0?'var(--green)':'var(--red)';}
}
function aplicarPrecoSimulado(){
  if(_simPrice==null||_simPrice<=0){alert('Defina um preço válido no simulador.');return;}
  updFicha('precoVenda',_simPrice);
}

function renderFichaEditor(eid){
  var f=S.fichas.find(function(x){return x.id===currentFichaId;});
  if(!f)return '<div class="empty"><div class="empty-title">Não encontrada</div></div>';
  if(!f.subReceitas)f.subReceitas=[];
  if(!f.ingredientes)f.ingredientes=[];
  if(!f.embalagens)f.embalagens=[];
  if(!f.rendimentoUnidade)f.rendimentoUnidade='un';

  var ultimaIng=f.ingredientes[f.ingredientes.length-1];
  if(!ultimaIng||ultimaIng.ingId)f.ingredientes.push({id:uid(),ingId:'',qty:0});
  var ultimaEmb=f.embalagens[f.embalagens.length-1];
  if(!ultimaEmb||ultimaEmb.ingId)f.embalagens.push({id:uid(),ingId:'',qty:0});

  var ings=S.ingredientes.filter(function(i){return i.empresaId===f.empresaId;});
  var insumos=ings.filter(function(i){return i.tipo==='insumo';});
  var embs=ings.filter(function(i){return i.tipo==='embalagem';});
  var subsDisponiveis=S.fichas.filter(function(x){return x.empresaId===eid&&x.categoria==='sub-receita'&&x.id!==f.id;});
  var c=calcCustoFicha(f,f.empresaId);
  var sug=calcSugestao(c.total,f.categoria,f.empresaId);
  var preco=f.precoVenda!=null?f.precoVenda:sug;
  var lucro=preco-c.total;
  var isSub=f.categoria==='sub-receita';
  var cats=[{v:'basico',l:'Básico'},{v:'premium',l:'Premium'},{v:'comissionado',l:'Comissionado'},{v:'sub-receita',l:'Sub-Receita'}];
  var rendUnids=['g','kg','mL','L','un','porção','fatia'];

  // Opções para selects
  var insumoOpts=insumos.map(function(i){return {id:i.id,label:i.nome,sub:i.unidade+' • '+R$(custoCuUn(i))+'/'+i.unidade};});
  var embOpts=embs.map(function(i){return {id:i.id,label:i.nome,sub:i.unidade+' • '+R$(custoCuUn(i))};});
  var subOpts=subsDisponiveis.map(function(s){var cSub=calcCustoFicha(s,eid);var rSub=s.rendimento||1;var custoUn=rSub>0?cSub.total/rSub:0;return {id:s.id,label:(s.nome||'Sem nome'),sub:(s.rendimentoUnidade||'un')+' • '+R$(custoUn)};});

  // Rows para ingredientes
  var ingsRows=(f.ingredientes||[]).map(function(it){
    var ing=insumos.find(function(i){return i.id===it.ingId;});
    var cu=ing?custoCuUn(ing):0;
    var selectHTML = '<select class="select-ing" onchange="selectFichaIng(\'' + it.id + '\', this.value)">';
    selectHTML += '<option value="">Selecione ingrediente...</option>';
    insumoOpts.forEach(function(o) {
      var sel = o.id === it.ingId ? ' selected' : '';
      selectHTML += '<option value="' + o.id + '"' + sel + '>' + escapeHtml(o.label + ' — ' + o.sub) + '</option>';
    });
    selectHTML += '</select>';
    return '<tr><td style="min-width:220px">'+selectHTML+'</td><td><input type="number" value="'+it.qty+'" step="0.001" onchange="updFichaItem(\'ingredientes\',\''+it.id+'\',\'qty\',+this.value)" style="width:100px"/></td><td class="r">'+R$(cu*it.qty)+'</td><td><button class="btn-icon" onclick="delFichaItem(\'ingredientes\',\''+it.id+'\')">×</button></td></tr>';
  }).join('');

  // Rows para sub-receitas
  var subsRows=(f.subReceitas||[]).map(function(it){
    var sub=S.fichas.find(function(x){return x.id===it.fichaId;});
    var custoUnit=0;var unidadeSub='un';
    if(sub){var cSub=calcCustoFicha(sub,eid);var rendSub=sub.rendimento||1;custoUnit=rendSub>0?cSub.total/rendSub:0;unidadeSub=sub.rendimentoUnidade||'un';}
    var selectHTML = '<select class="select-ing" onchange="selectFichaSub(\'' + it.id + '\', this.value)">';
    selectHTML += '<option value="">Selecione sub-receita...</option>';
    subOpts.forEach(function(o) {
      var sel = o.id === it.fichaId ? ' selected' : '';
      selectHTML += '<option value="' + o.id + '"' + sel + '>' + escapeHtml(o.label + ' — ' + o.sub) + '</option>';
    });
    selectHTML += '</select>';
    return '<tr><td style="min-width:220px">'+selectHTML+'</td><td><input type="number" value="'+it.qty+'" step="0.001" onchange="updFichaItem(\'subReceitas\',\''+it.id+'\',\'qty\',+this.value)" style="width:100px"/> <span style="font-size:11px;color:var(--text-muted)">'+unidadeSub+'</span></td><td class="r">'+R$(custoUnit*(it.qty||0))+'</td><td><button class="btn-icon" onclick="delFichaItem(\'subReceitas\',\''+it.id+'\')">×</button></td></tr>';
  }).join('');

  // Rows para embalagens
  var embsRows=(f.embalagens||[]).map(function(it){
    var ing=embs.find(function(i){return i.id===it.ingId;});
    var cu=ing?custoCuUn(ing):0;
    var selectHTML = '<select class="select-ing" onchange="selectFichaEmb(\'' + it.id + '\', this.value)">';
    selectHTML += '<option value="">Selecione embalagem...</option>';
    embOpts.forEach(function(o) {
      var sel = o.id === it.ingId ? ' selected' : '';
      selectHTML += '<option value="' + o.id + '"' + sel + '>' + escapeHtml(o.label + ' — ' + o.sub) + '</option>';
    });
    selectHTML += '</select>';
    return '<tr><td style="min-width:220px">'+selectHTML+'</td><td><input type="number" value="'+it.qty+'" step="0.001" onchange="updFichaItem(\'embalagens\',\''+it.id+'\',\'qty\',+this.value)" style="width:100px"/></td><td class="r">'+R$(cu*it.qty)+'</td><td><button class="btn-icon" onclick="delFichaItem(\'embalagens\',\''+it.id+'\')">×</button></td></tr>';
  }).join('');

  var plano=S.planos.find(function(p){return p.fichaId===f.id&&p.empresaId===eid;});
  var qty=plano?plano.qty||0:0;
  var precoInicial=preco;
  var minPrice=Math.max(c.total*0.5,0.01);
  var maxPrice=Math.max(c.total*5,precoInicial*2,1);
  var simBlock=isSub?'':'<div class="simulator"><div class="simulator-header"><div class="simulator-title">🎲 Simulador de Preço '+tip('','Deslize para ver impacto de diferentes preços.')+'</div><button class="btn btn-primary btn-sm" onclick="aplicarPrecoSimulado()">Usar este preço</button></div><div class="sim-price-display" id="sim-price-display">'+R$(precoInicial)+'</div><input type="range" class="sim-range" min="'+minPrice.toFixed(2)+'" max="'+maxPrice.toFixed(2)+'" step="0.10" value="'+precoInicial.toFixed(2)+'" oninput="updateSimulator(this.value)"/><div class="sim-range-labels"><span>'+R$(minPrice)+'</span><span>'+R$(maxPrice)+'</span></div><div class="sim-grid"><div class="sim-metric"><div class="sim-metric-label">Margem</div><div class="sim-metric-value" id="sim-margem">—</div></div><div class="sim-metric"><div class="sim-metric-label">Lucro/Un</div><div class="sim-metric-value" id="sim-lucro-un">—</div></div><div class="sim-metric"><div class="sim-metric-label">Lucro/Mês ('+qty+' un)</div><div class="sim-metric-value" id="sim-lucro-mes">—</div></div></div></div>';

  var emojiBtn='<button class="btn btn-outline btn-sm" onclick="showEmojiPicker()">'+(f.emoji||'🎨')+' Emoji</button>'+
    '<button class="btn btn-outline btn-sm" onclick="gerarEtiqueta(\''+f.id+'\')">🏷️ Etiqueta</button>';

  setTimeout(function(){if(!isSub)updateSimulator(precoInicial);},50);

  return '<div style="max-width:920px;margin:0 auto"><div style="display:flex;align-items:center;gap:12px;margin-bottom:24px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" onclick="goTo(\'fichas\')">← Voltar</button>'+(f.emoji?'<span class="ficha-emoji" style="font-size:36px">'+f.emoji+'</span>':'')+'<input type="text" value="'+(f.nome||'')+'" placeholder="Nome do produto" onchange="updFicha(\'nome\',this.value)" style="flex:1;min-width:200px;font-family:var(--font-display);font-size:24px;font-weight:400;border:none;border-bottom:1px solid var(--border2);border-radius:0;padding:8px 0;background:transparent"/>'+emojiBtn+'</div><div class="card" style="margin-bottom:16px"><div class="grid4"><div><label>Tipo</label><input type="text" value="'+(f.tipo||'')+'" onchange="updFicha(\'tipo\',this.value)"/></div><div><label>'+tip('Categoria','Define o markup aplicado.')+'</label><select onchange="updFicha(\'categoria\',this.value)">'+cats.map(function(cc){return '<option value="'+cc.v+'"'+(cc.v===f.categoria?' selected':'')+'>'+cc.l+'</option>';}).join('')+'</select></div><div><label>'+tip('Rendimento','Quantidade que a receita produz.')+'</label><div style="display:flex;gap:6px"><input type="number" min="0" step="0.01" value="'+(f.rendimento||1)+'" onchange="updFicha(\'rendimento\',+this.value)" style="flex:1"/><select onchange="updFicha(\'rendimentoUnidade\',this.value)" style="width:90px">'+rendUnids.map(function(u){return '<option value="'+u+'"'+(u===(f.rendimentoUnidade||'un')?' selected':'')+'>'+u+'</option>';}).join('')+'</select></div></div><div><label>'+tip('Tempo (min)','Minutos de mão de obra.')+'</label><input type="number" min="0" value="'+(f.tempoPreparo||0)+'" onchange="updFicha(\'tempoPreparo\',+this.value)"/></div></div>'+(isSub?'<div class="form-group" style="margin-top:16px"><label>Custo por '+(f.rendimentoUnidade||'un')+'</label><div style="font-family:var(--font-display);font-size:24px;color:var(--accent)">'+R$((f.rendimento||1)>0?c.total/(f.rendimento||1):0)+'</div></div>':'<div class="form-group" style="margin-top:16px"><label>Preço de Venda (sugestão '+R$(sug)+')</label><input type="number" min="0" step="0.01" value="'+(f.precoVenda!=null?f.precoVenda:'')+'" placeholder="'+R$(sug)+'" onchange="updFicha(\'precoVenda\',this.value?+this.value:null)"/></div>')+'</div>'+simBlock+'<div class="grid3" style="margin:16px 0"><div class="pe-metric"><div class="pe-metric-label">Custo Total</div><div class="pe-metric-value">'+R$(c.total)+'</div></div><div class="pe-metric"><div class="pe-metric-label">'+(isSub?'Custo/Un':'Preço')+'</div><div class="pe-metric-value" style="color:var(--accent)">'+(isSub?R$((f.rendimento||1)>0?c.total/(f.rendimento||1):0):R$(preco))+'</div></div><div class="pe-metric"><div class="pe-metric-label">'+(isSub?'Itens':'Lucro')+'</div><div class="pe-metric-value" style="color:'+(lucro>=0?'var(--green)':'var(--red)')+'">'+(isSub?((f.ingredientes||[]).filter(function(i){return i.ingId;}).length+(f.subReceitas||[]).filter(function(i){return i.fichaId;}).length+(f.embalagens||[]).filter(function(i){return i.ingId;}).length):R$(lucro))+'</div></div></div><div class="card" style="margin-bottom:16px"><div class="section-header" style="margin-bottom:16px;padding-bottom:12px"><span class="section-title">Ingredientes</span><button class="btn btn-outline btn-sm" onclick="addFichaItem(\'ingredientes\')">+ Adicionar</button></div>'+((f.ingredientes||[]).length===0?'<p style="color:var(--text-faint)">Nenhum.</p>':'<div style="overflow-x:auto"><table><tbody>'+ingsRows+'</tbody></table></div>')+'</div><div class="card" style="margin-bottom:16px"><div class="section-header" style="margin-bottom:16px;padding-bottom:12px"><span class="section-title">Sub-Receitas</span>'+(subsDisponiveis.length>0?'<button class="btn btn-outline btn-sm" onclick="addFichaItem(\'subReceitas\')">+ Adicionar</button>':'<span style="font-size:11px;color:var(--text-faint)">Crie uma sub-receita primeiro</span>')+'</div>'+((f.subReceitas||[]).length===0?'<p style="color:var(--text-faint)">Nenhuma.</p>':'<div style="overflow-x:auto"><table><tbody>'+subsRows+'</tbody></table></div>')+'</div><div class="card"><div class="section-header" style="margin-bottom:16px;padding-bottom:12px"><span class="section-title">Embalagem</span><button class="btn btn-outline btn-sm" onclick="addFichaItem(\'embalagens\')">+ Adicionar</button></div>'+((f.embalagens||[]).length===0?'<p style="color:var(--text-faint)">Nenhuma.</p>':'<div style="overflow-x:auto"><table><tbody>'+embsRows+'</tbody></table></div>')+'</div><div style="display:flex;justify-content:flex-end;gap:12px;padding:32px 0 16px;margin-top:24px;border-top:1px solid var(--border);flex-wrap:wrap"><button class="btn btn-outline" onclick="goTo(\'fichas\')">Cancelar</button><button class="btn btn-primary" id="btn-salvar-ficha" onclick="salvarFicha()">💾 Salvar Ficha <span style="opacity:0.6;font-size:10px;margin-left:6px">(Ctrl+S)</span></button></div></div>';
}

// ═══════════ RECEITAS ═══════════
var _recSort={col:'nome',dir:'asc'};
function setRecSort(col){if(_recSort.col===col){_recSort.dir=_recSort.dir==='asc'?'desc':'asc';}else{_recSort.col=col;_recSort.dir='asc';}renderContent();}

function renderReceitas(eid){
  var fichas=S.fichas.filter(function(f){return f.empresaId===eid;}).map(function(f){
    var c=calcCustoFicha(f,eid);var sug=calcSugestao(c.total,f.categoria,eid);
    var preco=f.precoVenda!=null?f.precoVenda:sug;
    var lucro=preco-c.total;
    var mg=preco>0?(lucro/preco)*100:0;
    return {f:f,custo:c.total,preco:preco,lucro:lucro,mg:mg};
  });
  fichas.sort(function(a,b){
    var va,vb;
    switch(_recSort.col){
      case 'custo': va=a.custo;vb=b.custo;break;
      case 'preco': va=a.preco;vb=b.preco;break;
      case 'lucro': va=a.lucro;vb=b.lucro;break;
      case 'mg': va=a.mg;vb=b.mg;break;
      default: va=(a.f.nome||'').toLowerCase();vb=(b.f.nome||'').toLowerCase();
    }
    if(va<vb)return _recSort.dir==='asc'?-1:1;
    if(va>vb)return _recSort.dir==='asc'?1:-1;
    return 0;
  });
  var sortIcon=function(col){if(_recSort.col!==col)return '<span class="sort-icon">↕</span>';return '<span class="sort-icon">'+(_recSort.dir==='asc'?'↑':'↓')+'</span>';};
  var sortClass=function(col){return 'sortable'+(_recSort.col===col?' sorted':'');};
  var rows=fichas.map(function(x){return '<tr><td style="color:var(--ink);font-weight:500">'+(x.f.emoji?x.f.emoji+' ':'')+(x.f.nome||'Sem nome')+'</td><td class="r">'+R$(x.custo)+'</td><td class="r">'+R$(x.preco)+'</td><td class="r" style="color:'+(x.lucro>=0?'var(--green)':'var(--red)')+';font-weight:600">'+R$(x.lucro)+'</td><td class="r">'+x.mg.toFixed(1)+'%</td></tr>';}).join('');
  var exportBar='<div class="export-bar no-print"><button class="btn btn-primary btn-sm" onclick="exportarReceitasCSV()">📊 Exportar Excel/CSV</button><button class="btn btn-accent btn-sm" onclick="exportarReceitasPDF()">🖨️ Imprimir / PDF</button><span style="font-size:11px;color:var(--text-faint);margin-left:auto">'+fichas.length+' '+(fichas.length===1?'receita':'receitas')+'</span></div>';
  return exportBar+'<div class="card" style="padding:0;overflow:hidden">'+(fichas.length===0?'<div class="empty"><div class="empty-icon">◯</div><div class="empty-title">Nenhuma receita</div></div>':'<div style="overflow-x:auto"><table><thead><tr><th class="'+sortClass('nome')+'" onclick="setRecSort(\'nome\')">Produto'+sortIcon('nome')+'</th><th class="r '+sortClass('custo')+'" onclick="setRecSort(\'custo\')">Custo'+sortIcon('custo')+'</th><th class="r '+sortClass('preco')+'" onclick="setRecSort(\'preco\')">Preço'+sortIcon('preco')+'</th><th class="r '+sortClass('lucro')+'" onclick="setRecSort(\'lucro\')">Lucro'+sortIcon('lucro')+'</th><th class="r '+sortClass('mg')+'" onclick="setRecSort(\'mg\')">Margem'+sortIcon('mg')+'</th></tr></thead><tbody>'+rows+'</tbody></table></div>')+'</div>';
}

function exportarReceitasCSV(){
  var eid=S.ativaId;
  var fichas=S.fichas.filter(function(f){return f.empresaId===eid;});
  if(fichas.length===0){alert('Nenhuma receita para exportar.');return;}
  var headers=['Produto','Categoria','Rendimento','Unidade','Custo Total','Preço Venda','Lucro','Margem %'];
  var rows=fichas.map(function(f){var c=calcCustoFicha(f,eid);var sug=calcSugestao(c.total,f.categoria,eid);var preco=f.precoVenda!=null?f.precoVenda:sug;var lucro=preco-c.total;var mg=preco>0?(lucro/preco)*100:0;return [f.nome||'Sem nome',f.categoria||'',f.rendimento||1,f.rendimentoUnidade||'un',c.total.toFixed(2),preco.toFixed(2),lucro.toFixed(2),mg.toFixed(1)];});
  var csv='﻿'+[headers].concat(rows).map(function(r){return r.map(function(c){var s=String(c).replace(/"/g,'""');return /[";\n,]/.test(s)?'"'+s+'"':s;}).join(';');}).join('\n');
  var blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  var url=URL.createObjectURL(blob);
  var a=document.createElement('a');a.href=url;a.download='quadro-receitas-'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);
}
function exportarReceitasPDF(){window.print();}

// ── ETIQUETA DO PRODUTO ─────────────────────────────────────
function gerarEtiqueta(fichaId){
  var f=S.fichas.find(function(x){return x.id===fichaId;});if(!f)return;
  var eid=f.empresaId;var emp=(S.empresas||[]).find(function(e){return e.id===eid;});
  var c=calcCustoFicha(f,eid);var sug=calcSugestao(c.total,f.categoria,eid);
  var preco=f.precoVenda!=null?f.precoVenda:sug;
  var ings=S.ingredientes.filter(function(i){return i.empresaId===eid&&i.tipo==='insumo';});
  var listaIngs=(f.ingredientes||[]).filter(function(it){return it.ingId;}).map(function(it){var ing=ings.find(function(i){return i.id===it.ingId;});return ing?ing.nome:'';}).filter(Boolean).join(', ');
  var html='<div id="etiqueta-visual" style="font-family:Outfit,sans-serif;width:400px;background:#fff;border:2px solid #1A1208;border-radius:12px;overflow:hidden;margin:0 auto">'+
    '<div style="background:#1A1208;padding:16px 20px;display:flex;align-items:center;gap:12px">'+
      (f.emoji?'<span style="font-size:28px">'+f.emoji+'</span>':'')+
      '<div><div style="color:#FDFAF5;font-size:16px;font-weight:800;letter-spacing:-0.03em">'+escapeHtml(f.nome||'Produto')+'</div>'+
      '<div style="color:#C07D10;font-size:10px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;margin-top:2px">'+escapeHtml(emp?emp.nome:'')+'</div></div>'+
    '</div>'+
    '<div style="padding:14px 20px">'+
      (listaIngs?'<div style="margin-bottom:10px"><div style="font-size:9px;text-transform:uppercase;letter-spacing:0.15em;color:#9a9489;font-weight:700;margin-bottom:4px">Ingredientes</div><div style="font-size:11px;color:#2D2118;line-height:1.4">'+escapeHtml(listaIngs)+'</div></div>':'')+
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding-top:10px;border-top:1px solid #ede5da">'+
        '<div><div style="font-size:9px;text-transform:uppercase;letter-spacing:0.1em;color:#9a9489;font-weight:700">Rendimento</div><div style="font-size:13px;font-weight:700;color:#1A1208;margin-top:2px">'+(f.rendimento||1)+' '+(f.rendimentoUnidade||'un')+'</div></div>'+
        (f.validade?'<div><div style="font-size:9px;text-transform:uppercase;letter-spacing:0.1em;color:#9a9489;font-weight:700">Validade</div><div style="font-size:13px;font-weight:700;color:#1A1208;margin-top:2px">'+escapeHtml(f.validade)+'</div></div>':'')+
        '<div><div style="font-size:9px;text-transform:uppercase;letter-spacing:0.1em;color:#9a9489;font-weight:700">Preço</div><div style="font-size:15px;font-weight:800;color:#C07D10;margin-top:2px">'+R$(preco)+'</div></div>'+
      '</div>'+
    '</div>'+
    '<div style="background:#F4F1EB;padding:6px 20px;font-size:9px;color:#B0A398;text-align:center">'+escapeHtml(emp?emp.nome:'')+' • '+new Date().toLocaleDateString('pt-BR')+'</div>'+
  '</div>';
  document.getElementById('modal-box').classList.add('modal-lg');
  openModal('🏷️ Etiqueta',html+
    '<div style="display:flex;gap:10px;justify-content:center;margin-top:16px;flex-wrap:wrap">'+
      '<button class="btn btn-primary" onclick="imprimirEtiqueta()">🖨️ Imprimir</button>'+
      '<button class="btn btn-outline" onclick="baixarEtiquetaPNG()">📷 PNG</button>'+
    '</div>',null,'',false);
}
function imprimirEtiqueta(){var el=document.getElementById('etiqueta-visual');if(!el)return;var w=window.open('','_blank');w.document.write('<html><head><title>Etiqueta</title><style>body{margin:20px;font-family:sans-serif}@media print{body{margin:0}}</style></head><body>'+el.outerHTML+'<script>window.onload=function(){window.print();window.close();}<\/script></body></html>');w.document.close();}
function baixarEtiquetaPNG(){var el=document.getElementById('etiqueta-visual');if(!el||typeof html2canvas==='undefined')return;html2canvas(el,{scale:2,backgroundColor:'#fff'}).then(function(c){var a=document.createElement('a');a.download='etiqueta.png';a.href=c.toDataURL('image/png');a.click();toast('📷 Etiqueta salva!');});}
