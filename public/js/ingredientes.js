// ═══════════ INGREDIENTES ═══════════
var UNIDS=['g','kg','L','mL','un','cx','pc'];
var _ingTab='insumo';
var _ingSort={col:'nome',dir:'asc'};

function setIngSort(col){
  if(_ingSort.col===col){_ingSort.dir=_ingSort.dir==='asc'?'desc':'asc';}
  else{_ingSort.col=col;_ingSort.dir='asc';}
  renderContent();
}

function renderIngredientes(eid){
  var lista=S.ingredientes.filter(function(i){return i.empresaId===eid&&i.tipo===_ingTab;});
  lista.sort(function(a,b){
    var va,vb;
    switch(_ingSort.col){
      case 'preco': va=a.preco;vb=b.preco;break;
      case 'cu': va=custoCuUn(a);vb=custoCuUn(b);break;
      case 'marca': va=(a.marca||'').toLowerCase();vb=(b.marca||'').toLowerCase();break;
      default: va=(a.nome||'').toLowerCase();vb=(b.nome||'').toLowerCase();
    }
    if(va<vb)return _ingSort.dir==='asc'?-1:1;
    if(va>vb)return _ingSort.dir==='asc'?1:-1;
    return 0;
  });
  var sortIcon=function(col){if(_ingSort.col!==col)return '<span class="sort-icon">↕</span>';return '<span class="sort-icon">'+(_ingSort.dir==='asc'?'↑':'↓')+'</span>';};
  var sortClass=function(col){return 'sortable'+(_ingSort.col===col?' sorted':'');};

  var rows=lista.map(function(i){
    var cu=custoCuUn(i);
    var hist=getHistoricoIng(i.id);
    var trend=renderTrendBadge(i.id);
    var spark=hist.length>=2?sparkline(hist.map(function(h){return h.custoUn;}),60,24):'';
    var estAtual=(S.estoque&&S.estoque[i.id])||0;
    var estMin=i.estoqueMinimo||0;
    var estBaixo=estMin>0&&estAtual<estMin;
    var alertaBadge=estBaixo?'<span style="background:rgba(197,48,48,.12);color:var(--red);font-size:9px;font-weight:700;padding:2px 7px;border-radius:5px;letter-spacing:0.05em">⚠️ BAIXO</span>':'';
    var estoqueCol=estMin>0?'<td class="r" style="color:'+(estBaixo?'var(--red)':'var(--green)')+';font-weight:700">'+estAtual.toFixed(2).replace(/\.?0+$/,'')+' / '+estMin+' '+i.unidade+'</td>':'<td class="r" style="color:var(--text-faint)">—</td>';
    return '<tr'+(estBaixo?' style="background:rgba(197,48,48,.04)"':'')+'><td style="font-weight:600;color:var(--ink)"><div style="display:flex;align-items:center;gap:8px">'+alertaBadge+'<span>'+i.nome+'</span>'+trend+'</div></td><td style="color:var(--text-muted)">'+(i.marca||'—')+'</td><td class="r">'+i.qtd+' '+i.unidade+'</td><td class="r">'+R$(i.preco)+'</td><td class="r" style="color:var(--accent);font-weight:700">'+R$(cu)+'</td>'+estoqueCol+'<td style="text-align:center">'+spark+'</td><td class="r">'+(hist.length>=2?'<button class="btn-icon" onclick="showHistorico(\''+i.id+'\')" title="Ver histórico">📈</button>':'')+'<button class="btn-icon" onclick="editIng(\''+i.id+'\')">✎</button><button class="btn-icon" onclick="delIng(\''+i.id+'\')">×</button></td></tr>';
  }).join('');
  return '<div class="tabs"><div class="tab '+(_ingTab==='insumo'?'active':'')+'" onclick="setIngTab(\'insumo\')">Insumos</div><div class="tab '+(_ingTab==='embalagem'?'active':'')+'" onclick="setIngTab(\'embalagem\')">Embalagens</div></div><div class="filter-bar"><button class="btn btn-primary" onclick="newIng()">+ Adicionar</button><button class="btn btn-nf" onclick="document.getElementById(\'nf-file-input\').click()">Importar NF-e (XML)</button><button class="btn btn-outline" onclick="document.getElementById(\'excel-file-input\').click()">Importar Excel</button><button class="btn btn-outline" onclick="downloadExcelTemplate()">Modelo Excel</button></div><div class="card" style="padding:0;overflow:hidden">'+(lista.length===0?'<div class="empty"><div class="empty-icon">◯</div><div class="empty-title">Nenhum item</div></div>':'<div style="overflow-x:auto"><table><thead><tr><th class="'+sortClass('nome')+'" onclick="setIngSort(\'nome\')">Nome'+sortIcon('nome')+'</th><th class="'+sortClass('marca')+'" onclick="setIngSort(\'marca\')">Marca'+sortIcon('marca')+'</th><th class="r">Qtd</th><th class="r '+sortClass('preco')+'" onclick="setIngSort(\'preco\')">Preço'+sortIcon('preco')+'</th><th class="r '+sortClass('cu')+'" onclick="setIngSort(\'cu\')">Custo/Un'+sortIcon('cu')+'</th><th class="r">Estoque / Mín.</th><th style="text-align:center">90d</th><th class="r">Ações</th></tr></thead><tbody>'+rows+'</tbody></table></div>')+'</div>';
}

function setIngTab(t){_ingTab=t;renderContent();}
function ingModalHTML(data){
  if(!data)data={};
  var unidade=data.unidade||(_ingTab==='insumo'?'kg':'un');
  return '<div class="form-group"><label>Nome *</label><input type="text" id="ing-nome" value="'+(data.nome||'')+'"/></div><div class="grid2"><div class="form-group"><label>Marca</label><input type="text" id="ing-marca" value="'+(data.marca||'')+'"/></div><div class="form-group"><label>Unidade</label><select id="ing-unidade">'+UNIDS.map(function(u){return '<option'+(u===unidade?' selected':'')+'>'+u+'</option>';}).join('')+'</select></div><div class="form-group"><label>Qtd Embalagem</label><input type="number" id="ing-qtd" value="'+(data.qtd||1)+'" min="0" step="0.001"/></div><div class="form-group"><label>Preço (R$)</label><input type="number" id="ing-preco" value="'+(data.preco||0)+'" min="0" step="0.01"/></div><div class="form-group"><label>⚠️ Estoque Mínimo</label><input type="number" id="ing-estmin" value="'+(data.estoqueMinimo||0)+'" min="0" step="0.001" placeholder="0 = sem alerta"/></div><div class="form-group"><label>Estoque Atual</label><input type="number" id="ing-estatu" value="'+(S.estoque&&S.estoque[data.id]||0)+'" min="0" step="0.001"/></div></div>';
}
function newIng(){
  openModal('Novo '+_ingTab,ingModalHTML(),function(){
    var nome=document.getElementById('ing-nome').value.trim();
    if(!nome)return alert('Informe o nome');
    var qtd=parseFloat(document.getElementById('ing-qtd').value)||1;
    var preco=parseFloat(document.getElementById('ing-preco').value)||0;
    var ingId=uid();
    var estMin=parseFloat(document.getElementById('ing-estmin').value)||0;
    var estAtu=parseFloat(document.getElementById('ing-estatu').value)||0;
    S.ingredientes.push({id:ingId,empresaId:S.ativaId,tipo:_ingTab,nome:nome,marca:document.getElementById('ing-marca').value.trim(),unidade:document.getElementById('ing-unidade').value,qtd:qtd,preco:preco,estoqueMinimo:estMin});
    if(estAtu>0){if(!S.estoque)S.estoque={};S.estoque[ingId]=estAtu;}
    if(preco>0)addHistoricoPreco(ingId,preco,qtd,'manual');
    save();closeModal();renderContent();
  });
}
function editIng(id){
  var i=S.ingredientes.find(function(x){return x.id===id;});if(!i)return;
  var precoAntigo=i.preco;var qtdAntiga=i.qtd;
  openModal('Editar',ingModalHTML(i),function(){
    i.nome=document.getElementById('ing-nome').value.trim();
    i.marca=document.getElementById('ing-marca').value.trim();
    i.unidade=document.getElementById('ing-unidade').value;
    i.qtd=parseFloat(document.getElementById('ing-qtd').value)||1;
    i.preco=parseFloat(document.getElementById('ing-preco').value)||0;
    i.estoqueMinimo=parseFloat(document.getElementById('ing-estmin').value)||0;
    var estAtu2=parseFloat(document.getElementById('ing-estatu').value)||0;
    if(!S.estoque)S.estoque={};S.estoque[i.id]=estAtu2;
    if(i.preco!==precoAntigo || i.qtd!==qtdAntiga){addHistoricoPreco(i.id,i.preco,i.qtd,'edicao');}
    save();closeModal();renderContent();
  });
}
function delIng(id){if(!confirm('Excluir?'))return;S.ingredientes=S.ingredientes.filter(function(i){return i.id!==id;});save();renderContent();}

function showHistorico(ingId){
  var ing=S.ingredientes.find(function(x){return x.id===ingId;});
  if(!ing)return;
  var hist=getHistoricoIng(ingId);
  if(hist.length<2){alert('Histórico insuficiente.');return;}
  var v=calcVariacaoPreco(ingId,90);
  var values=hist.map(function(h){return h.custoUn;});
  var sparkBig=sparkline(values,600,140);
  var rows=hist.slice().reverse().map(function(h){
    var dt=new Date(h.data);
    var dateStr=dt.toLocaleDateString('pt-BR')+' '+dt.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
    var origem={manual:'Manual',edicao:'Edição',nfe:'NF-e',excel:'Excel',importacao:'Importação'}[h.origem]||h.origem;
    return '<div class="history-row"><span class="history-date">'+dateStr+' • '+origem+'</span><span class="history-price">'+R$(h.custoUn)+'/'+ing.unidade+'</span></div>';
  }).join('');
  var html='<div style="margin-bottom:16px"><div style="font-family:var(--font-display);font-size:22px;color:var(--ink)">'+ing.nome+'</div><div style="font-size:12px;color:var(--text-muted);margin-top:4px">'+hist.length+' registros de preço</div></div>';
  if(v){
    var arrow=v.variacao>0?'↑':(v.variacao<0?'↓':'→');
    html+='<div style="display:flex;gap:12px;margin-bottom:16px;flex-wrap:wrap"><div class="pe-metric" style="flex:1;min-width:140px"><div class="pe-metric-label">Custo Atual</div><div class="pe-metric-value">'+R$(v.custoAtual)+'</div></div><div class="pe-metric" style="flex:1;min-width:140px"><div class="pe-metric-label">Variação 90d</div><div class="pe-metric-value" style="color:'+(v.variacao>0?'var(--red)':'var(--green)')+'">'+arrow+' '+Math.abs(v.variacao).toFixed(1)+'%</div></div></div>';
  }
  html+='<div class="history-card" style="overflow-x:auto">'+sparkBig+'</div>';
  html+='<div style="margin-top:16px"><div class="label-eyebrow" style="margin-bottom:8px">Registros</div><div class="history-list">'+rows+'</div></div>';
  document.getElementById('modal-box').classList.add('modal-lg');
  openModal('📈 Histórico de Preços', html, null, '', false);
}

// ═══════════ IMPORTAÇÃO NF-e XML ═══════════
function handleNFFile(input){
  var file=input.files[0];if(!file)return;
  var reader=new FileReader();
  reader.onload=function(e){
    try{
      var parser=new DOMParser();
      var xml=parser.parseFromString(e.target.result,'text/xml');
      if(xml.querySelector('parsererror')){alert('XML inválido.');return;}
      var itens=parseNFe(xml);
      if(itens.length===0){alert('Nenhum item encontrado.');return;}
      showImportPreview(itens,'nfe');
    }catch(err){console.error(err);alert('Erro: '+err.message);}
  };
  reader.readAsText(file,'UTF-8');input.value='';
}
function getTagText(parent,tag){if(!parent)return '';var el=parent.getElementsByTagName(tag)[0];return el?el.textContent.trim():'';}
function parseNFe(xml){
  var itens=[];var dets=xml.getElementsByTagName('det');
  var emit=xml.getElementsByTagName('emit')[0];
  var fornecedor=emit?(getTagText(emit,'xFant')||getTagText(emit,'xNome')||'Fornecedor'):'Fornecedor';
  var ide=xml.getElementsByTagName('ide')[0];
  var dhEmi=ide?getTagText(ide,'dhEmi'):'';
  var dataEmissao=dhEmi?dhEmi.substring(0,10):'';
  for(var i=0;i<dets.length;i++){
    var prod=dets[i].getElementsByTagName('prod')[0];if(!prod)continue;
    itens.push({nome:getTagText(prod,'xProd'),ean:(function(c){return (c&&c!=='SEM GTIN')?c:'';})(getTagText(prod,'cEAN')),unidade:normalizarUnidade((getTagText(prod,'uCom')||'UN').toLowerCase()),quantidade:parseFloat(getTagText(prod,'qCom'))||0,valorUnitario:parseFloat(getTagText(prod,'vUnCom'))||0,valorTotal:parseFloat(getTagText(prod,'vProd'))||0,fornecedor:fornecedor,dataCompra:dataEmissao,importar:true});
  }
  return itens;
}
function normalizarUnidade(u){u=(u||'').toString().toLowerCase().trim();var map={'un':'un','und':'un','unid':'un','pc':'pc','pç':'pc','cx':'cx','kg':'kg','g':'g','gr':'g','l':'L','lt':'L','ml':'mL'};return map[u]||'un';}

function handleExcelFile(input){
  var file=input.files[0];if(!file)return;
  if(typeof XLSX==='undefined'){alert('XLSX não carregada.');return;}
  var reader=new FileReader();
  reader.onload=function(e){
    try{
      var data=new Uint8Array(e.target.result);
      var wb=XLSX.read(data,{type:'array'});
      var sheet=wb.Sheets[wb.SheetNames[0]];
      var rows=XLSX.utils.sheet_to_json(sheet,{defval:''});
      if(rows.length===0){alert('Planilha vazia.');return;}
      var itens=parseExcelRows(rows);
      if(itens.length===0){alert('Nenhum ingrediente válido.');return;}
      showImportPreview(itens,'excel');
    }catch(err){console.error(err);alert('Erro: '+err.message);}
  };
  reader.readAsArrayBuffer(file);input.value='';
}
function parseExcelRows(rows){
  var itens=[];
  rows.forEach(function(row){
    var n={};
    Object.keys(row).forEach(function(k){var key=k.toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();n[key]=row[k];});
    var nome=n['nome']||n['ingrediente']||n['produto']||'';
    if(!nome)return;
    var qtd=parseFloat(n['quantidade']||n['qtd']||0)||0;
    var vUnit=parseFloat(n['valor unitario']||n['preco']||n['preco unitario']||0)||0;
    var vTotal=parseFloat(n['valor total']||n['total']||0)||(qtd*vUnit);
    itens.push({nome:nome.toString().trim(),ean:(n['ean']||n['codigo de barras']||'').toString(),unidade:normalizarUnidade((n['unidade']||n['un']||'un').toString()),quantidade:qtd,valorUnitario:vUnit,valorTotal:vTotal,fornecedor:(n['fornecedor']||'').toString(),importar:true});
  });
  return itens;
}
function downloadExcelTemplate(){
  if(typeof XLSX==='undefined'){alert('XLSX não carregada.');return;}
  var template=[{Nome:'Farinha de Trigo',EAN:'7891234567890',Unidade:'kg',Quantidade:5,'Valor Unitario':4.50,'Valor Total':22.50,Fornecedor:'Atacadão'},{Nome:'Açúcar Cristal',EAN:'',Unidade:'kg',Quantidade:2,'Valor Unitario':3.80,'Valor Total':7.60,Fornecedor:'Atacadão'}];
  var ws=XLSX.utils.json_to_sheet(template);var wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,'Ingredientes');
  XLSX.writeFile(wb,'modelo_ingredientes.xlsx');
}

var importBuffer=[];
function showImportPreview(itens,origem){
  importBuffer=itens;
  var html='<div style="margin-bottom:16px;color:var(--text-muted);font-size:13px"><strong>'+itens.length+'</strong> '+(itens.length===1?'item encontrado':'itens encontrados')+' via <strong>'+(origem==='nfe'?'NF-e XML':'Excel')+'</strong></div><div style="margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" onclick="setAllImportTipo(\'insumo\')">Todos como Insumo</button><button class="btn btn-outline btn-sm" onclick="setAllImportTipo(\'embalagem\')">Todos como Embalagem</button></div><div style="max-height:420px;overflow:auto;border:1px solid var(--border2);border-radius:10px"><table style="font-size:12px"><thead style="position:sticky;top:0;z-index:2"><tr><th style="text-align:center;width:34px"><input type="checkbox" checked onchange="toggleAllImport(this.checked)"/></th><th>Nome</th><th style="text-align:center">Tipo</th><th style="text-align:center">Un.</th><th class="r">Qtd</th><th class="r">Total</th></tr></thead><tbody>'+itens.map(function(it,idx){
    var nomeLower=(it.nome||'').toLowerCase();
    var isEmb=/caixa|sacol|sacos|saco|embalag|forma|forminh|colher|garfo|guardanap|fita|laço|laco|papel|filme|bandeja|copo descart|pote/.test(nomeLower);
    it.tipo=it.tipo||(isEmb?'embalagem':'insumo');
    return '<tr><td style="text-align:center"><input type="checkbox" '+(it.importar?'checked':'')+' onchange="importBuffer['+idx+'].importar=this.checked"/></td><td><input type="text" value="'+escapeHtml(it.nome)+'" style="width:100%;font-size:12px" onchange="importBuffer['+idx+'].nome=this.value"/></td><td style="text-align:center"><select onchange="importBuffer['+idx+'].tipo=this.value" style="padding:4px;font-size:11px"><option value="insumo"'+(it.tipo==='insumo'?' selected':'')+'>Insumo</option><option value="embalagem"'+(it.tipo==='embalagem'?' selected':'')+'>Embalagem</option></select></td><td style="text-align:center">'+escapeHtml(it.unidade)+'</td><td class="r">'+(it.quantidade||0).toFixed(3)+'</td><td class="r">'+R$(it.valorTotal)+'</td></tr>';
  }).join('')+'</tbody></table></div>';
  document.getElementById('modal-box').classList.add('modal-lg');
  openModal('Pré-visualização da Importação',html,confirmImport,'Importar Selecionados');
}
function toggleAllImport(checked){importBuffer.forEach(function(it){it.importar=checked;});document.querySelectorAll('#modal-body tbody input[type="checkbox"]').forEach(function(cb){cb.checked=checked;});}
function setAllImportTipo(tipo){importBuffer.forEach(function(it){it.tipo=tipo;});document.querySelectorAll('#modal-body tbody select').forEach(function(sel){sel.value=tipo;});}
function confirmImport(){
  var selecionados=importBuffer.filter(function(it){return it.importar;});
  if(selecionados.length===0){alert('Nenhum item selecionado.');return;}
  var eid=S.ativaId;var novos=0,atualizados=0;
  selecionados.forEach(function(it){
    var existente=S.ingredientes.find(function(ing){if(ing.empresaId!==eid)return false;if(it.ean&&ing.ean&&ing.ean===it.ean)return true;return ing.nome.toLowerCase().trim()===it.nome.toLowerCase().trim();});
    var precoFinal=it.valorTotal||(it.quantidade*it.valorUnitario);
    var qtdFinal=it.quantidade||1;
    if(existente){
      existente.preco=precoFinal;existente.qtd=qtdFinal;
      existente.unidade=it.unidade||existente.unidade;
      if(it.fornecedor)existente.marca=existente.marca||it.fornecedor;
      addHistoricoPreco(existente.id, precoFinal, qtdFinal, 'nfe');
      atualizados++;
    } else {
      var newId=uid();
      S.ingredientes.push({id:newId,empresaId:eid,tipo:it.tipo||'insumo',nome:it.nome,marca:it.fornecedor||'',ean:it.ean||'',unidade:it.unidade||'un',qtd:qtdFinal,preco:precoFinal,ultimaCompra:it.dataCompra||new Date().toISOString().slice(0,10)});
      addHistoricoPreco(newId, precoFinal, qtdFinal, 'nfe');
      novos++;
    }
  });
  save();closeModal();
  alert('✓ Importação concluída\n\n• '+novos+' novo(s)\n• '+atualizados+' atualizado(s)');
  importBuffer=[];renderContent();
}
