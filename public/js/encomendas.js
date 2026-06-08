// ═══════════ 📅 ENCOMENDAS ═══════════
var _calRefDate=new Date();
var _calRefDate_y=_calRefDate.getFullYear();
var _calRefDate_m=_calRefDate.getMonth();

function calcCustoEncomenda(enc, eid){
  if(!enc||!enc.produtos)return 0;
  return enc.produtos.reduce(function(s,p){
    var f=S.fichas.find(function(x){return x.id===p.fichaId;});
    if(!f)return s;
    var c=calcCustoFicha(f,eid);
    return s+c.total*(p.qty||0);
  },0);
}

function formatDateShort(iso){
  if(!iso)return '';
  var d=new Date(iso);
  return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
}

function renderEncomendas(eid){
  var encs=S.encomendas.filter(function(e){return e.empresaId===eid;});
  var hoje=new Date();hoje.setHours(0,0,0,0);

  var pendentes=encs.filter(function(e){return e.status==='pendente';}).length;
  var producao=encs.filter(function(e){return e.status==='producao';}).length;
  var entregueMes=encs.filter(function(e){
    if(e.status!=='entregue')return false;
    var d=new Date(e.dataEntrega);
    return d.getMonth()===hoje.getMonth()&&d.getFullYear()===hoje.getFullYear();
  }).length;

  var fatMes=encs.filter(function(e){
    if(e.status==='cancelado')return false;
    var d=new Date(e.dataEntrega);
    return d.getMonth()===hoje.getMonth()&&d.getFullYear()===hoje.getFullYear();
  }).reduce(function(s,e){return s+calcTotalEncomenda(e);},0);

  var firstDay=new Date(_calRefDate_y, _calRefDate_m, 1);
  var lastDay=new Date(_calRefDate_y, _calRefDate_m+1, 0);
  var startWeek=firstDay.getDay();
  var totalDays=lastDay.getDate();

  var monthName=firstDay.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});

  var weekdays=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  var weekHTML=weekdays.map(function(d){return '<div class="cal-weekday">'+d+'</div>';}).join('');

  var encsByDate={};
  encs.forEach(function(e){
    if(!e.dataEntrega)return;
    var key=e.dataEntrega.substring(0,10);
    if(!encsByDate[key])encsByDate[key]=[];
    encsByDate[key].push(e);
  });

  var daysHTML='';
  var prevMonthLast=new Date(_calRefDate_y, _calRefDate_m, 0).getDate();
  for(var i=startWeek-1;i>=0;i--){
    daysHTML+='<div class="cal-day other-month"><div class="cal-day-num">'+(prevMonthLast-i)+'</div></div>';
  }
  for(var d=1;d<=totalDays;d++){
    var thisDate=new Date(_calRefDate_y,_calRefDate_m,d);
    var key=thisDate.getFullYear()+'-'+String(_calRefDate_m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    var isToday=thisDate.getTime()===hoje.getTime();
    var dayEncs=encsByDate[key]||[];
    var fatDay=dayEncs.reduce(function(s,e){return e.status==='cancelado'?s:s+calcTotalEncomenda(e);},0);

    var eventsHTML='';
    var maxShow=3;
    dayEncs.slice(0,maxShow).forEach(function(e){
      eventsHTML+='<div class="cal-event status-'+e.status+'" onclick="event.stopPropagation();editEncomenda(\''+e.id+'\')">'+escapeHtml(e.cliente)+'</div>';
    });
    if(dayEncs.length>maxShow){
      eventsHTML+='<div class="cal-more" onclick="event.stopPropagation();showDayEncs(\''+key+'\')">+'+(dayEncs.length-maxShow)+' mais</div>';
    }
    var fatHTML=fatDay>0?'<div class="cal-fat-day has-value">'+R$(fatDay)+'</div>':'';
    daysHTML+='<div class="cal-day '+(isToday?'today':'')+'" onclick="newEncomenda(\''+key+'\')"><div class="cal-day-num">'+d+'</div><div class="cal-events">'+eventsHTML+'</div>'+fatHTML+'</div>';
  }
  var totalCells=startWeek+totalDays;
  var remaining=(7-(totalCells%7))%7;
  for(var i=1;i<=remaining;i++){
    daysHTML+='<div class="cal-day other-month"><div class="cal-day-num">'+i+'</div></div>';
  }

  return '<div class="grid4" style="margin-bottom:24px">'+
    '<div class="stat-card"><div class="stat-label">Pendentes</div><div class="stat-value" style="color:var(--orange)">'+pendentes+'</div></div>'+
    '<div class="stat-card"><div class="stat-label">Em Produção</div><div class="stat-value" style="color:var(--blue)">'+producao+'</div></div>'+
    '<div class="stat-card"><div class="stat-label">Entregues no Mês</div><div class="stat-value" style="color:var(--green)">'+entregueMes+'</div></div>'+
    '<div class="stat-card"><div class="stat-label">Fat. do Mês</div><div class="stat-value" style="font-size:24px">'+R$(fatMes)+'</div></div>'+
  '</div>'+
  '<div class="cal-header"><div class="cal-nav"><button class="cal-nav-btn" onclick="navCal(-1)">‹</button><div class="cal-month">'+monthName+'</div><button class="cal-nav-btn" onclick="navCal(1)">›</button><button class="btn btn-outline btn-sm" onclick="navCalHoje()" style="margin-left:8px">Hoje</button></div><button class="btn btn-primary" onclick="newEncomenda()">+ Nova Encomenda</button></div>'+
  '<div class="cal-grid">'+weekHTML+daysHTML+'</div>'+
  '<div style="margin-top:20px;display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:var(--text-muted)"><span style="display:inline-flex;align-items:center;gap:6px"><span style="width:12px;height:12px;background:var(--orange);border-radius:3px"></span>Pendente</span><span style="display:inline-flex;align-items:center;gap:6px"><span style="width:12px;height:12px;background:var(--blue);border-radius:3px"></span>Em produção</span><span style="display:inline-flex;align-items:center;gap:6px"><span style="width:12px;height:12px;background:var(--green);border-radius:3px"></span>Entregue</span><span style="display:inline-flex;align-items:center;gap:6px"><span style="width:12px;height:12px;background:var(--red);border-radius:3px;opacity:0.5"></span>Cancelado</span></div>';
}

function navCal(delta){
  _calRefDate_m+=delta;
  if(_calRefDate_m>11){_calRefDate_m=0;_calRefDate_y++;}
  if(_calRefDate_m<0){_calRefDate_m=11;_calRefDate_y--;}
  renderContent();
}
function navCalHoje(){
  var d=new Date();
  _calRefDate_y=d.getFullYear();
  _calRefDate_m=d.getMonth();
  renderContent();
}

var _encEdit=null;
function newEncomenda(dataISO){
  var defaultDate=dataISO||new Date().toISOString().substring(0,10);
  _encEdit={id:uid(),empresaId:S.ativaId,cliente:'',telefone:'',dataEntrega:defaultDate,horaEntrega:'',status:'pendente',produtos:[{id:uid(),fichaId:'',qty:1,precoUnit:0}],observacoes:'',novo:true};
  showEncomendaModal();
}
function editEncomenda(encId){
  var e=S.encomendas.find(function(x){return x.id===encId;});
  if(!e)return;
  _encEdit=JSON.parse(JSON.stringify(e));
  _encEdit.novo=false;
  showEncomendaModal();
}

// Callback global para seleção de ficha em encomenda
function selectEncFicha(prodId, fichaId) {
  if (!_encEdit) return;
  var p = _encEdit.produtos.find(function(x) { return x.id === prodId; });
  if (!p) return;
  p.fichaId = fichaId;
  if (fichaId) {
    var f = S.fichas.find(function(x) { return x.id === fichaId; });
    if (f) {
      var c = calcCustoFicha(f, _encEdit.empresaId);
      var sug = calcSugestao(c.total, f.categoria, _encEdit.empresaId);
      var preco = f.precoVenda != null ? f.precoVenda : sug;
      if (!p.precoUnit || p.precoUnit === 0) p.precoUnit = preco;
    }
  }
  showEncomendaModal();
}

function showEncomendaModal(){
  var e=_encEdit;if(!e)return;
  var eid=e.empresaId;
  var fichas=S.fichas.filter(function(f){return f.empresaId===eid&&f.categoria!=='sub-receita';});

  var ultima=e.produtos[e.produtos.length-1];
  if(!ultima||ultima.fichaId){
    e.produtos.push({id:uid(),fichaId:'',qty:1,precoUnit:0});
  }

  var fichaOpts = fichas.map(function(f) {
    var c = calcCustoFicha(f, eid);
    var sug = calcSugestao(c.total, f.categoria, eid);
    var preco = f.precoVenda != null ? f.precoVenda : sug;
    return { id: f.id, label: (f.emoji ? f.emoji + ' ' : '') + (f.nome || 'Sem nome'), sub: R$(preco) };
  });

  var produtosHTML = e.produtos.map(function(p) {
    var selectHTML = '<select class="select-ing" onchange="selectEncFicha(\'' + p.id + '\', this.value)">';
    selectHTML += '<option value="">Selecione produto...</option>';
    fichaOpts.forEach(function(o) {
      var sel = o.id === p.fichaId ? ' selected' : '';
      selectHTML += '<option value="' + o.id + '"' + sel + '>' + escapeHtml(o.label + ' — ' + o.sub) + '</option>';
    });
    selectHTML += '</select>';

    var subtotal = (p.precoUnit || 0) * (p.qty || 0);
    return '<div class="encomenda-item"><div class="encomenda-item-info"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:160px">' + selectHTML + '</div><input type="number" min="1" step="1" value="' + (p.qty || 1) + '" onchange="updEncProd(\'' + p.id + '\',\'qty\',+this.value)" style="width:60px" title="Quantidade"/><div class="df-input-money" style="width:120px"><input type="text" value="' + formatBRLnum(p.precoUnit || 0) + '" data-prodid="' + p.id + '" oninput="maskMoneyInput(this);updEncProd(this.dataset.prodid,\'precoUnit\',parseBRL(this.value))" placeholder="Preço un."/></div><span style="font-family:var(--font-display);color:var(--accent);min-width:80px;text-align:right">' + R$(subtotal) + '</span><button class="btn-icon" onclick="delEncProd(\'' + p.id + '\')">×</button></div></div></div>';
  }).join('');

  var total=calcTotalEncomenda(e);
  var custo=calcCustoEncomenda(e,eid);
  var lucro=total-custo;

  var html='<div class="grid2"><div class="form-group"><label>Cliente *</label><input type="text" id="enc-cliente" value="'+escapeHtml(e.cliente)+'" placeholder="Nome do cliente"/></div><div class="form-group"><label>Telefone</label><input type="tel" id="enc-telefone" value="'+escapeHtml(e.telefone||'')+'" placeholder="(11) 99999-9999"/></div></div><div class="grid3"><div class="form-group"><label>Data Entrega *</label><input type="date" id="enc-data" value="'+(e.dataEntrega||'').substring(0,10)+'"/></div><div class="form-group"><label>Hora</label><input type="time" id="enc-hora" value="'+(e.horaEntrega||'')+'"/></div><div class="form-group"><label>Status</label><select id="enc-status"><option value="pendente"'+(e.status==='pendente'?' selected':'')+'>📋 Pendente</option><option value="producao"'+(e.status==='producao'?' selected':'')+'>👩‍🍳 Em Produção</option><option value="entregue"'+(e.status==='entregue'?' selected':'')+'>✅ Entregue</option><option value="cancelado"'+(e.status==='cancelado'?' selected':'')+'>❌ Cancelado</option></select></div></div><div style="margin:16px 0"><label style="margin-bottom:10px">Produtos</label>'+produtosHTML+'</div><div class="form-group"><label>Observações</label><textarea id="enc-obs" rows="2" placeholder="Recheio especial, sem glúten, retirada às 14h...">'+escapeHtml(e.observacoes||'')+'</textarea></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;background:var(--bg-soft);padding:14px;border-radius:10px;margin-top:8px"><div><div class="label-eyebrow">Total</div><div style="font-family:var(--font-display);font-size:20px;color:var(--ink)">'+R$(total)+'</div></div><div><div class="label-eyebrow">Custo</div><div style="font-family:var(--font-display);font-size:20px;color:var(--text-muted)">'+R$(custo)+'</div></div><div><div class="label-eyebrow">Lucro</div><div style="font-family:var(--font-display);font-size:20px;color:'+(lucro>=0?'var(--green)':'var(--red)')+'">'+R$(lucro)+'</div></div></div>'+
    '<div style="margin-top:14px;background:rgba(30,138,85,.06);border:1px solid rgba(30,138,85,.2);border-radius:10px;padding:14px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:var(--green);margin-bottom:10px">💰 Pagamento</div>'+
    '<div class="grid3"><div class="form-group"><label>Status Pagamento</label><select id="enc-pgstatus"><option value="pendente"'+((e.statusPagamento||'pendente')==='pendente'?' selected':'')+'>⏳ Pendente</option><option value="parcial"'+(e.statusPagamento==='parcial'?' selected':'')+'>🔵 Parcial</option><option value="pago"'+(e.statusPagamento==='pago'?' selected':'')+'>✅ Pago</option></select></div>'+
    '<div class="form-group"><label>Valor Pago (R$)</label><input type="number" id="enc-pgvalor" value="'+(e.valorPago||0)+'" min="0" step="0.01" placeholder="0,00"/></div>'+
    '<div class="form-group"><label>Data Pagamento</label><input type="date" id="enc-pgdata" value="'+(e.dataPagamento||'')+'"/></div></div>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">'+
      '<button class="btn btn-outline btn-sm" onclick="marcarPago(\''+e.id+'\','+total+')">✅ Marcar como pago</button>'+
      '<button class="btn btn-outline btn-sm" onclick="updEncPgValor('+total+')">💰 Valor total</button>'+
    '</div></div>';

  if(!e.novo){
    html+='<div style="margin-top:16px;display:flex;justify-content:flex-end"><button class="btn btn-danger btn-sm" onclick="delEncomenda(\''+e.id+'\')">🗑 Excluir encomenda</button></div>';
  }

  document.getElementById('modal-box').classList.add('modal-lg');
  openModal(e.novo?'Nova Encomenda':'Editar Encomenda', html, salvarEncomenda, 'Salvar');
}

function updEncProd(prodId, field, val){
  if(!_encEdit)return;
  var p=_encEdit.produtos.find(function(x){return x.id===prodId;});
  if(!p)return;
  p[field]=val;
  showEncomendaModal();
}

function delEncProd(prodId){
  if(!_encEdit)return;
  _encEdit.produtos=_encEdit.produtos.filter(function(x){return x.id!==prodId;});
  if(_encEdit.produtos.length===0)_encEdit.produtos.push({id:uid(),fichaId:'',qty:1,precoUnit:0});
  showEncomendaModal();
}

function salvarEncomenda(){
  var e=_encEdit;if(!e)return;
  e.cliente=document.getElementById('enc-cliente').value.trim();
  e.telefone=document.getElementById('enc-telefone').value.trim();
  e.dataEntrega=document.getElementById('enc-data').value;
  e.horaEntrega=document.getElementById('enc-hora').value;
  e.status=document.getElementById('enc-status').value;
  e.observacoes=document.getElementById('enc-obs').value.trim();
  e.statusPagamento=document.getElementById('enc-pgstatus').value;
  e.valorPago=parseFloat(document.getElementById('enc-pgvalor').value)||0;
  e.dataPagamento=document.getElementById('enc-pgdata').value;

  if(!e.cliente){alert('Informe o nome do cliente.');return;}
  if(!e.dataEntrega){alert('Informe a data de entrega.');return;}

  e.produtos=e.produtos.filter(function(p){return p.fichaId;});
  if(e.produtos.length===0){alert('Adicione ao menos 1 produto.');return;}

  delete e.novo;

  var existente=S.encomendas.find(function(x){return x.id===e.id;});
  if(existente){Object.assign(existente, e);}
  else{S.encomendas.push(e);}
  save();closeModal();_encEdit=null;renderContent();
}

function delEncomenda(encId){
  if(!confirm('Excluir esta encomenda?'))return;
  S.encomendas=S.encomendas.filter(function(x){return x.id!==encId;});
  save();closeModal();_encEdit=null;renderContent();
}

function showDayEncs(dateKey){
  var encs=S.encomendas.filter(function(e){return e.empresaId===S.ativaId && e.dataEntrega && e.dataEntrega.substring(0,10)===dateKey;});
  var d=new Date(dateKey+'T00:00:00');
  var dataLabel=d.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'});
  var statusLabel={pendente:'Pendente',producao:'Em produção',entregue:'Entregue',cancelado:'Cancelado'};
  var html='<div style="margin-bottom:14px;color:var(--text-muted);font-size:13px;text-transform:capitalize">'+dataLabel+'</div><div style="display:flex;flex-direction:column;gap:8px">'+encs.map(function(e){
    var t=calcTotalEncomenda(e);
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:var(--bg-soft);border-radius:10px;cursor:pointer" onclick="closeModal();editEncomenda(\''+e.id+'\')"><div><div style="font-weight:500;color:var(--ink)">'+escapeHtml(e.cliente)+'</div><div style="font-size:11px;color:var(--text-muted);margin-top:2px">'+(e.horaEntrega||'—')+' • <span class="badge badge-'+e.status+'" style="padding:1px 8px;font-size:9px">'+statusLabel[e.status]+'</span></div></div><div style="font-family:var(--font-display);color:var(--accent);font-size:16px">'+R$(t)+'</div></div>';
  }).join('')+'</div><div style="margin-top:14px"><button class="btn btn-primary" onclick="closeModal();newEncomenda(\''+dateKey+'\')">+ Nova encomenda neste dia</button></div>';
  openModal('📅 Encomendas do dia', html, null, '', false);
}

// ═══════════ 🛒 LISTA DE COMPRAS ═══════════
var _comprasFiltro='encomendas';
var _comprasComprados={};
var _comprasPeriodo=30;

function getConsumoEncomendas(eid, diasFrente){
  var consumo={};
  var hoje=new Date();hoje.setHours(0,0,0,0);
  var limite=new Date(hoje.getTime()+diasFrente*24*60*60*1000);

  var encs=S.encomendas.filter(function(e){
    if(e.empresaId!==eid)return false;
    if(e.status==='entregue'||e.status==='cancelado')return false;
    var d=new Date(e.dataEntrega);
    return d>=hoje && d<=limite;
  });

  encs.forEach(function(e){
    e.produtos.forEach(function(p){
      var f=S.fichas.find(function(x){return x.id===p.fichaId;});
      if(!f)return;
      var multiplier=(p.qty||0);
      consumirFicha(f, multiplier, eid, consumo, 'Encomenda: '+e.cliente+' ('+formatDateShort(e.dataEntrega)+')',{});
    });
  });
  return consumo;
}

function getConsumoPlanejamento(eid){
  var consumo={};
  var planos=S.planos.filter(function(p){return p.empresaId===eid && p.qty>0;});
  planos.forEach(function(plano){
    var f=S.fichas.find(function(x){return x.id===plano.fichaId;});
    if(!f)return;
    consumirFicha(f, plano.qty, eid, consumo, 'Planejamento mensal',{});
  });
  return consumo;
}

function consumirFicha(ficha, multiplier, eid, consumo, fonteLabel, _visited){
  if(!ficha)return;
  _visited=_visited||{};
  if(_visited[ficha.id])return;
  _visited[ficha.id]=true;

  var rendimento = ficha.rendimento || 1;
  var fator = multiplier / rendimento;

  (ficha.ingredientes||[]).forEach(function(it){
    if(!it.ingId)return;
    var qtyTotal=(it.qty||0)*fator;
    if(!consumo[it.ingId])consumo[it.ingId]={qty:0,fontes:{}};
    consumo[it.ingId].qty+=qtyTotal;
    consumo[it.ingId].fontes[fonteLabel]=(consumo[it.ingId].fontes[fonteLabel]||0)+qtyTotal;
  });
  (ficha.embalagens||[]).forEach(function(it){
    if(!it.ingId)return;
    var qtyTotal=(it.qty||0)*fator;
    if(!consumo[it.ingId])consumo[it.ingId]={qty:0,fontes:{}};
    consumo[it.ingId].qty+=qtyTotal;
    consumo[it.ingId].fontes[fonteLabel]=(consumo[it.ingId].fontes[fonteLabel]||0)+qtyTotal;
  });
  (ficha.subReceitas||[]).forEach(function(it){
    var subFicha=S.fichas.find(function(x){return x.id===it.fichaId;});
    if(!subFicha)return;
    var subMultiplier = fator * (it.qty||0);
    consumirFicha(subFicha, subMultiplier, eid, consumo, fonteLabel, Object.assign({},_visited));
  });
}

function getEstoque(ingId){return (S.estoque[ingId]||0);}
function setEstoque(ingId, qty){S.estoque[ingId]=qty;save();}

function renderCompras(eid){
  var consumoEnc=getConsumoEncomendas(eid, _comprasPeriodo);
  var consumoPlan=getConsumoPlanejamento(eid);

  var consumo={};
  if(_comprasFiltro==='encomendas'||_comprasFiltro==='ambos'){
    Object.keys(consumoEnc).forEach(function(id){
      consumo[id]={qty:(consumo[id]?consumo[id].qty:0)+consumoEnc[id].qty,fontes:Object.assign({},(consumo[id]?consumo[id].fontes:{}),consumoEnc[id].fontes)};
    });
  }
  if(_comprasFiltro==='planejamento'||_comprasFiltro==='ambos'){
    Object.keys(consumoPlan).forEach(function(id){
      if(!consumo[id])consumo[id]={qty:0,fontes:{}};
      consumo[id].qty+=consumoPlan[id].qty;
      Object.keys(consumoPlan[id].fontes).forEach(function(k){
        consumo[id].fontes[k]=(consumo[id].fontes[k]||0)+consumoPlan[id].fontes[k];
      });
    });
  }

  var ingsList=Object.keys(consumo).map(function(ingId){
    var ing=S.ingredientes.find(function(x){return x.id===ingId;});
    if(!ing||ing.empresaId!==eid)return null;
    var consumido=consumo[ingId].qty;
    var estoque=getEstoque(ingId);
    var aComprar=Math.max(0, consumido-estoque);
    var custoUn=custoCuUn(ing);
    var custoTotal=aComprar*custoUn;
    return {ing:ing,consumido:consumido,estoque:estoque,aComprar:aComprar,custoUn:custoUn,custoTotal:custoTotal,fontes:consumo[ingId].fontes};
  }).filter(function(x){return x;});

  var insumos=ingsList.filter(function(x){return x.ing.tipo==='insumo';}).sort(function(a,b){return a.ing.nome.localeCompare(b.ing.nome);});
  var embs=ingsList.filter(function(x){return x.ing.tipo==='embalagem';}).sort(function(a,b){return a.ing.nome.localeCompare(b.ing.nome);});

  var totalGeral=ingsList.reduce(function(s,x){return s+x.custoTotal;},0);
  var totalInsumos=insumos.reduce(function(s,x){return s+x.custoTotal;},0);
  var totalEmbs=embs.reduce(function(s,x){return s+x.custoTotal;},0);
  var qtdItensComprar=ingsList.filter(function(x){return x.aComprar>0;}).length;

  var hoje=new Date();hoje.setHours(0,0,0,0);
  var limite=new Date(hoje.getTime()+_comprasPeriodo*24*60*60*1000);
  var qtdEncs=S.encomendas.filter(function(e){
    if(e.empresaId!==eid)return false;
    if(e.status==='entregue'||e.status==='cancelado')return false;
    var d=new Date(e.dataEntrega);
    return d>=hoje && d<=limite;
  }).length;

  var renderRow=function(item){
    var x=item;
    var key=x.ing.id;
    var checked=_comprasComprados[key]?'checked':'';
    var fontes=Object.keys(x.fontes).slice(0,3).join(' • ');
    if(Object.keys(x.fontes).length>3)fontes+=' +'+(Object.keys(x.fontes).length-3);
    return '<div class="compras-card '+(checked?'comprado':'')+'"><div class="compras-check '+(checked?'checked':'')+'" onclick="toggleComprado(\''+key+'\')">✓</div><div style="flex:1;min-width:0"><div class="compras-name">'+escapeHtml(x.ing.nome)+(x.ing.marca?' <span style="color:var(--text-faint);font-weight:400;font-size:12px">('+escapeHtml(x.ing.marca)+')</span>':'')+'</div><div class="compras-qty">Comprar: <strong>'+x.aComprar.toFixed(3).replace(/\.?0+$/,'')+' '+x.ing.unidade+'</strong>'+(x.estoque>0?' <span style="color:var(--green)">(estoque: '+x.estoque.toFixed(2).replace(/\.?0+$/,'')+')</span>':'')+' — Consumo total: '+x.consumido.toFixed(3).replace(/\.?0+$/,'')+' '+x.ing.unidade+'</div><div class="compras-fontes">'+escapeHtml(fontes)+'</div><div class="compras-estoque" style="margin-top:6px;display:flex;align-items:center;gap:6px"><span style="font-size:10px">Estoque atual:</span><input type="number" min="0" step="0.001" class="estoque-input" value="'+x.estoque+'" onchange="updEstoque(\''+key+'\',+this.value)"/></div></div><div class="compras-price">'+R$(x.custoTotal)+'</div></div>';
  };

  return '<div class="grid4" style="margin-bottom:20px"><div class="stat-card"><div class="stat-label">Itens a Comprar</div><div class="stat-value">'+qtdItensComprar+'</div></div><div class="stat-card"><div class="stat-label">Encomendas</div><div class="stat-value">'+qtdEncs+'</div><div class="stat-trend">próximos '+_comprasPeriodo+' dias</div></div><div class="stat-card"><div class="stat-label">Custo Insumos</div><div class="stat-value" style="font-size:24px">'+R$(totalInsumos)+'</div></div><div class="stat-card"><div class="stat-label">Custo Total</div><div class="stat-value" style="font-size:24px;color:var(--accent)">'+R$(totalGeral)+'</div></div></div><div class="filter-bar"><select onchange="setComprasFiltro(this.value)" style="max-width:240px"><option value="encomendas"'+(_comprasFiltro==='encomendas'?' selected':'')+'>📅 Apenas encomendas</option><option value="planejamento"'+(_comprasFiltro==='planejamento'?' selected':'')+'>📊 Apenas planejamento mensal</option><option value="ambos"'+(_comprasFiltro==='ambos'?' selected':'')+'>🔀 Encomendas + Planejamento</option></select><select onchange="setComprasPeriodo(+this.value)" style="max-width:200px"><option value="7"'+(_comprasPeriodo===7?' selected':'')+'>Próximos 7 dias</option><option value="15"'+(_comprasPeriodo===15?' selected':'')+'>Próximos 15 dias</option><option value="30"'+(_comprasPeriodo===30?' selected':'')+'>Próximos 30 dias</option><option value="60"'+(_comprasPeriodo===60?' selected':'')+'>Próximos 60 dias</option><option value="90"'+(_comprasPeriodo===90?' selected':'')+'>Próximos 90 dias</option></select><button class="btn btn-outline btn-sm" onclick="exportarListaCompras()">📊 Exportar CSV</button><button class="btn btn-accent btn-sm" onclick="window.print()">🖨️ Imprimir</button><button class="btn btn-outline btn-sm" onclick="resetComprasMarcacoes()">↻ Resetar marcações</button></div>'+(ingsList.length===0?'<div class="empty"><div class="empty-icon">🛒</div><div class="empty-title">Lista vazia</div><p style="margin-top:8px">'+(qtdEncs===0&&_comprasFiltro==='encomendas'?'Nenhuma encomenda pendente no período selecionado.':'Adicione encomendas ou planejamento para gerar a lista.')+'</p><div style="margin-top:20px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn btn-primary" onclick="goTo(\'encomendas\')">📅 Cadastrar encomendas</button><button class="btn btn-outline" onclick="goTo(\'planejamento\')">📊 Definir planejamento</button></div></div>':(insumos.length>0?'<div class="compras-group-title">🍰 Insumos <span class="compras-group-count">'+insumos.length+' itens • '+R$(totalInsumos)+'</span></div>'+insumos.map(renderRow).join(''):'')+(embs.length>0?'<div class="compras-group-title">📦 Embalagens <span class="compras-group-count">'+embs.length+' itens • '+R$(totalEmbs)+'</span></div>'+embs.map(renderRow).join(''):'')));
}

function setComprasFiltro(v){_comprasFiltro=v;renderContent();}
function setComprasPeriodo(v){_comprasPeriodo=v;renderContent();}
function toggleComprado(id){_comprasComprados[id]=!_comprasComprados[id];renderContent();}
function resetComprasMarcacoes(){_comprasComprados={};renderContent();}
function updEstoque(ingId, qty){setEstoque(ingId, qty);renderContent();}

function exportarListaCompras(){
  var eid=S.ativaId;
  var consumoEnc=getConsumoEncomendas(eid, _comprasPeriodo);
  var consumoPlan=getConsumoPlanejamento(eid);
  var consumo={};
  if(_comprasFiltro==='encomendas'||_comprasFiltro==='ambos'){Object.keys(consumoEnc).forEach(function(id){consumo[id]={qty:(consumo[id]?consumo[id].qty:0)+consumoEnc[id].qty};});}
  if(_comprasFiltro==='planejamento'||_comprasFiltro==='ambos'){Object.keys(consumoPlan).forEach(function(id){if(!consumo[id])consumo[id]={qty:0};consumo[id].qty+=consumoPlan[id].qty;});}

  var rows=Object.keys(consumo).map(function(ingId){
    var ing=S.ingredientes.find(function(x){return x.id===ingId;});
    if(!ing)return null;
    var consumido=consumo[ingId].qty;
    var estoque=getEstoque(ingId);
    var aComprar=Math.max(0, consumido-estoque);
    var custoUn=custoCuUn(ing);
    return [ing.nome, ing.marca||'', ing.tipo, ing.unidade, consumido.toFixed(3), estoque.toFixed(3), aComprar.toFixed(3), custoUn.toFixed(2), (aComprar*custoUn).toFixed(2)];
  }).filter(function(x){return x;});

  var headers=['Nome','Marca','Tipo','Unidade','Consumo','Estoque','A Comprar','Custo Un','Custo Total'];
  var csv='﻿'+[headers].concat(rows).map(function(r){return r.map(function(c){var s=String(c).replace(/"/g,'""');return /[";\n,]/.test(s)?'"'+s+'"':s;}).join(';');}).join('\n');
  var blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  var url=URL.createObjectURL(blob);
  var a=document.createElement('a');a.href=url;a.download='lista-compras-'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);
}

// ═══════════ 💰 CONTAS A RECEBER ═══════════
function marcarPago(encId, total){
  var e=S.encomendas.find(function(x){return x.id===encId;});
  if(!e)return;
  e.statusPagamento='pago';e.valorPago=total;e.dataPagamento=new Date().toISOString().slice(0,10);
  var el1=document.getElementById('enc-pgstatus');var el2=document.getElementById('enc-pgvalor');var el3=document.getElementById('enc-pgdata');
  if(el1)el1.value='pago';if(el2)el2.value=total;if(el3)el3.value=e.dataPagamento;
  save();toast('✅ Marcado como pago!');
}
function updEncPgValor(total){var el=document.getElementById('enc-pgvalor');if(el)el.value=total.toFixed(2);}

function renderContasReceber(eid){
  var encs=S.encomendas.filter(function(e){return e.empresaId===eid&&e.status!=='cancelado';});
  var totalGeral=0,totalRecebido=0,totalPendente=0,totalParcial=0;
  encs.forEach(function(e){
    var t=calcTotalEncomenda(e);var pg=parseFloat(e.valorPago)||0;var st=e.statusPagamento||'pendente';
    totalGeral+=t;
    if(st==='pago')totalRecebido+=t;
    else if(st==='parcial'){totalRecebido+=pg;totalParcial+=(t-pg);}
    else totalPendente+=t;
  });
  var aReceber=totalPendente+totalParcial;

  var _filtro=window._crFiltro||'todos';
  var filtros=[{k:'todos',l:'Todos'},{k:'pendente',l:'Pendente'},{k:'parcial',l:'Parcial'},{k:'pago',l:'Pago'}];
  var tabs='<div class="tabs" style="margin-bottom:16px">'+filtros.map(function(f){
    var cnt=f.k==='todos'?encs.length:encs.filter(function(e){return (e.statusPagamento||'pendente')===f.k;}).length;
    return '<div class="tab '+(_filtro===f.k?'active':'')+'" onclick="window._crFiltro=\''+f.k+'\';renderContent()">'+f.l+' ('+cnt+')</div>';
  }).join('')+'</div>';

  var lista=_filtro==='todos'?encs:encs.filter(function(e){return (e.statusPagamento||'pendente')===_filtro;});
  lista=lista.slice().sort(function(a,b){return (b.dataEntrega||'').localeCompare(a.dataEntrega||'');});

  var pgLabel={pendente:'⏳ Pendente',parcial:'🔵 Parcial',pago:'✅ Pago'};
  var pgCls={pendente:'color:var(--orange)',parcial:'color:var(--blue)',pago:'color:var(--green)'};

  var rows=lista.map(function(e){
    var total=calcTotalEncomenda(e);var pg=parseFloat(e.valorPago)||0;var st=e.statusPagamento||'pendente';
    var restante=st==='pago'?0:st==='parcial'?total-pg:total;
    return '<tr>'+
      '<td style="font-weight:600">'+escapeHtml(e.cliente)+'</td>'+
      '<td>'+((e.dataEntrega||'').substring(0,10)?new Date(e.dataEntrega+'T00:00:00').toLocaleDateString('pt-BR'):'-')+'</td>'+
      '<td style="text-align:right;font-weight:700">'+R$(total)+'</td>'+
      '<td style="text-align:right;color:var(--green)">'+R$(pg)+'</td>'+
      '<td style="text-align:right;color:var(--red);font-weight:700">'+R$(restante)+'</td>'+
      '<td><span style="font-size:11px;font-weight:700;'+pgCls[st]+'">'+pgLabel[st]+'</span></td>'+
      '<td class="r">'+
        (st!=='pago'?'<button class="btn btn-outline btn-sm" onclick="marcarEncPago(\''+e.id+'\','+total+')">✅ Pago</button>':'')+
        '<button class="btn-icon" onclick="editEncomenda(\''+e.id+'\')">✎</button>'+
      '</td>'+
    '</tr>';
  }).join('');

  return '<div class="grid4" style="margin-bottom:24px">'+
    '<div class="stat-card"><div class="stat-label">Total a Receber</div><div class="stat-value" style="font-size:22px;color:var(--red)">'+R$(aReceber)+'</div></div>'+
    '<div class="stat-card"><div class="stat-label">Já Recebido</div><div class="stat-value" style="font-size:22px;color:var(--green)">'+R$(totalRecebido)+'</div></div>'+
    '<div class="stat-card"><div class="stat-label">Pendente</div><div class="stat-value" style="font-size:22px;color:var(--orange)">'+R$(totalPendente)+'</div></div>'+
    '<div class="stat-card"><div class="stat-label">Parcial</div><div class="stat-value" style="font-size:22px;color:var(--blue)">'+R$(totalParcial)+'</div></div>'+
  '</div>'+tabs+
  '<div class="card" style="padding:0;overflow:hidden">'+
  (lista.length===0?'<div class="empty"><div class="empty-icon">💰</div><div class="empty-title">Nada aqui</div></div>':
  '<div style="overflow-x:auto"><table><thead><tr>'+
    '<th>Cliente</th><th>Entrega</th><th style="text-align:right">Total</th><th style="text-align:right">Pago</th><th style="text-align:right">Restante</th><th>Status</th><th class="r">Ações</th>'+
  '</tr></thead><tbody>'+rows+'</tbody></table></div>')+
  '</div>';
}

function marcarEncPago(encId, total){
  var e=S.encomendas.find(function(x){return x.id===encId;});if(!e)return;
  e.statusPagamento='pago';e.valorPago=total;e.dataPagamento=new Date().toISOString().slice(0,10);
  save();toast('✅ Marcado como pago!');renderContent();
}
