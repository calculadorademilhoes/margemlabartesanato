// ═══════════ CALC ═══════════
function calcMarkup(mc,dp){var s=mc.lucro+mc.comissao+mc.impostos+mc.cartao+dp;return s>=1?0:1/(1-s);}
function totalCF(eid){return S.custos.filter(function(c){return c.empresaId===eid;}).reduce(function(a,c){return a+c.valor;},0);}
function custoCuUn(ing){return ing.qtd>0?ing.preco/ing.qtd:0;}

function calcCustoFicha(ficha,eid,_visited){
  if(!ficha) return {mo:0,insumos:0,emb:0,sub:0,total:0};
  var cfg=S.cfgs[eid];if(!cfg)return {mo:0,insumos:0,emb:0,sub:0,total:0};
  _visited=_visited||{};
  if(_visited[ficha.id])return {mo:0,insumos:0,emb:0,sub:0,total:0};
  _visited[ficha.id]=true;
  var ings=S.ingredientes.filter(function(i){return i.empresaId===eid;});
  var moMin=(cfg.horasDia*cfg.diasMes*60)>0?totalCF(eid)/(cfg.horasDia*cfg.diasMes*60):0;
  var moTotal=(ficha.tempoPreparo||0)*moMin;
  var insTotal=(ficha.ingredientes||[]).reduce(function(a,it){var ing=ings.find(function(i){return i.id===it.ingId&&i.tipo==='insumo';});return a+(ing?custoCuUn(ing)*it.qty:0);},0);
  var embTotal=(ficha.embalagens||[]).reduce(function(a,it){var ing=ings.find(function(i){return i.id===it.ingId&&i.tipo==='embalagem';});return a+(ing?custoCuUn(ing)*it.qty:0);},0);
  var subTotal=(ficha.subReceitas||[]).reduce(function(a,it){var subFicha=S.fichas.find(function(f){return f.id===it.fichaId&&f.empresaId===eid;});if(!subFicha)return a;var cSub=calcCustoFicha(subFicha,eid,_visited);var rendSub=subFicha.rendimento||1;var custoPorUn=rendSub>0?cSub.total/rendSub:0;return a+custoPorUn*(it.qty||0);},0);
  var rend=ficha.rendimento||1;
  return {mo:moTotal/rend,insumos:insTotal/rend,emb:embTotal/rend,sub:subTotal/rend,total:(moTotal+insTotal+embTotal+subTotal)/rend};
}

function calcSugestao(custo,cat,eid){
  var cfg=S.cfgs[eid];if(!cfg)return 0;
  var dp=cfg.faturamentoDesejado>0?totalCF(eid)/cfg.faturamentoDesejado:0;
  if(cat==='sub-receita')return custo;
  var mc=cfg.markups[cat]||cfg.markups.basico;
  var mk=calcMarkup(mc,dp);
  return mk>0?custo*mk:custo;
}

function calcPontoEquilibrio(eid){
  var cfg=S.cfgs[eid]||defaultCfg(eid);
  var fichas=S.fichas.filter(function(f){return f.empresaId===eid;});
  var df=totalCF(eid);
  var fat=0,cv=0,qtdTotal=0;
  fichas.forEach(function(f){
    var plano=S.planos.find(function(p){return p.fichaId===f.id&&p.empresaId===eid;});
    var qty=plano?(plano.qty||0):0;
    var c=calcCustoFicha(f,eid);
    var sug=calcSugestao(c.total,f.categoria,eid);
    var preco=f.precoVenda!=null?f.precoVenda:sug;
    fat+=preco*qty;cv+=c.total*qty;qtdTotal+=qty;
  });
  var pctVar=(cfg.comissao||0)+(cfg.impostoNF||0)+(cfg.cartao||0);
  var cvVendas=fat*pctVar;
  var cvTotal=cv+cvVendas;
  var mcPct=fat>0?(fat-cvTotal)/fat:0;
  var pe=mcPct>0?df/mcPct:0;
  var ticketMedio=qtdTotal>0?fat/qtdTotal:0;
  var peUnidades=ticketMedio>0?Math.ceil(pe/ticketMedio):0;
  var progresso=pe>0?clamp((fat/pe)*100,0,200):0;
  var status='nao_atingido';
  if(progresso>=100)status='atingido';
  else if(progresso>=70)status='parcial';
  return {despesasFixas:df,faturamentoAtual:fat,custoVariavelTotal:cvTotal,margemContribuicao:fat-cvTotal,margemContribuicaoPct:mcPct,pontoEquilibrioFaturamento:pe,pontoEquilibrioUnidades:peUnidades,ticketMedio:ticketMedio,qtdTotal:qtdTotal,progresso:progresso,status:status,sobra:fat-pe};
}

function calcTotalEncomenda(enc){
  if(!enc||!enc.produtos)return 0;
  return enc.produtos.reduce(function(s,p){return s+(p.precoUnit||0)*(p.qty||0);},0);
}

function calcTotalOrc(orc){var sub=(orc.itens||[]).reduce(function(s,it){return s+(parseFloat(it.precoUnit)||0)*(parseFloat(it.qty)||0);},0);var desc=orc.descontoTipo==='pct'?sub*((parseFloat(orc.desconto)||0)/100):(parseFloat(orc.desconto)||0);return{subtotal:sub,desconto:desc,total:Math.max(0,sub-desc)};}

// ═══════════ HISTÓRICO DE PREÇOS ═══════════
function addHistoricoPreco(ingId, preco, qtd, origem){
  if(!S.historicoPrecos)S.historicoPrecos=[];
  var custoUn=qtd>0?preco/qtd:0;
  S.historicoPrecos.push({id:uid(),ingredienteId:ingId,preco:preco,qtd:qtd,custoUn:custoUn,data:new Date().toISOString(),origem:origem||'manual'});
}
function getHistoricoIng(ingId){
  return (S.historicoPrecos||[])
    .filter(function(h){return h.ingredienteId===ingId;})
    .sort(function(a,b){return new Date(a.data)-new Date(b.data);});
}
function calcVariacaoPreco(ingId, dias){
  dias=dias||90;
  var hist=getHistoricoIng(ingId);
  if(hist.length<2)return null;
  var agora=new Date();
  var limite=new Date(agora.getTime()-dias*24*60*60*1000);
  var antigos=hist.filter(function(h){return new Date(h.data)<=limite;});
  var recente=hist[hist.length-1];
  var antigo=antigos.length>0?antigos[antigos.length-1]:hist[0];
  if(!antigo||antigo.custoUn===0)return null;
  var variacao=((recente.custoUn-antigo.custoUn)/antigo.custoUn)*100;
  return {variacao:variacao,custoAntigo:antigo.custoUn,custoAtual:recente.custoUn,dataAntiga:antigo.data,dataAtual:recente.data,pontos:hist.length};
}
function sparkline(values, w, h){
  w=w||80;h=h||32;
  if(!values||values.length<2)return '<svg width="'+w+'" height="'+h+'"></svg>';
  var min=Math.min.apply(null,values);
  var max=Math.max.apply(null,values);
  var range=max-min||1;
  var step=values.length>1?w/(values.length-1):0;
  var pts=values.map(function(v,i){var x=i*step;var y=h-((v-min)/range)*(h-4)-2;return x+','+y;}).join(' ');
  var trend=values[values.length-1]>=values[0]?'#A8432A':'#6B8E5A';
  return '<svg class="sparkline" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><polyline fill="none" stroke="'+trend+'" stroke-width="1.5" points="'+pts+'"/><circle cx="'+(values.length-1)*step+'" cy="'+(h-((values[values.length-1]-min)/range)*(h-4)-2)+'" r="2" fill="'+trend+'"/></svg>';
}
function renderTrendBadge(ingId){
  var v=calcVariacaoPreco(ingId,90);
  if(!v)return '';
  var abs=Math.abs(v.variacao);
  if(abs<0.5)return '<span class="price-trend flat">→ estável</span>';
  var cls=v.variacao>0?'up':'down';
  var arrow=v.variacao>0?'↑':'↓';
  return '<span class="price-trend '+cls+'" title="Variação em 90 dias">'+arrow+' '+abs.toFixed(1)+'%</span>';
}

// ═══════════ SELECT NATIVO ═══════════
function buildSelect(options, selectedId, onChangeFn, placeholder) {
  placeholder = placeholder || 'Selecione...';
  var html = '<select class="select-ing" onchange="' + onChangeFn + '(this.value)">';
  html += '<option value="">' + escapeHtml(placeholder) + '</option>';
  options.forEach(function(o) {
    var sel = o.id === selectedId ? ' selected' : '';
    var label = o.label + (o.sub ? ' — ' + o.sub : '');
    html += '<option value="' + o.id + '"' + sel + '>' + escapeHtml(label) + '</option>';
  });
  html += '</select>';
  return html;
}

// ═══════════ DASHBOARD ═══════════
function getFichasMargemBaixa(eid){
  return S.fichas.filter(function(f){
    if(f.empresaId!==eid||f.categoria==='sub-receita')return false;
    var c=calcCustoFicha(f,eid);
    var sug=calcSugestao(c.total,f.categoria,eid);
    var preco=f.precoVenda!=null?f.precoVenda:sug;
    if(preco<=0)return false;
    var mg=((preco-c.total)/preco)*100;
    return mg<10;
  });
}
function getIngredientesAltaSubida(eid){
  return S.ingredientes
    .filter(function(i){return i.empresaId===eid;})
    .map(function(i){var v=calcVariacaoPreco(i.id,90);return v?{ing:i,variacao:v.variacao}:null;})
    .filter(function(x){return x && x.variacao>=10;})
    .sort(function(a,b){return b.variacao-a.variacao;});
}

function renderDashboard(eid){
  if(!eid)return '<div class="empty"><div class="empty-icon">◐</div><div class="empty-title">Bem-vindo!</div><p style="margin-top:8px">Crie sua primeira empresa para começar</p></div>';
  var fichas=S.fichas.filter(function(f){return f.empresaId===eid;});
  var cfg=S.cfgs[eid]||defaultCfg(eid);
  var pe=calcPontoEquilibrio(eid);
  var lo=pe.margemContribuicao-pe.despesasFixas;
  var imp=lo>0?lo*(cfg.impostoLucro||0):0;
  var ll=lo-imp;
  var statusInfo={atingido:{label:'Meta atingida'},parcial:{label:'Quase lá'},nao_atingido:{label:'Abaixo da meta'}}[pe.status];

  var fichasBaixaMargem=getFichasMargemBaixa(eid);
  var ingsSubindo=getIngredientesAltaSubida(eid);

  var hoje=new Date();hoje.setHours(0,0,0,0);
  var em7=new Date(hoje.getTime()+7*24*60*60*1000);
  var enc7=S.encomendas.filter(function(e){
    if(e.empresaId!==eid)return false;
    if(e.status==='entregue'||e.status==='cancelado')return false;
    var d=new Date(e.dataEntrega);
    return d>=hoje && d<=em7;
  }).sort(function(a,b){return new Date(a.dataEntrega)-new Date(b.dataEntrega);});

  var alertas='';
  if(enc7.length>0){
    var proxEnc=enc7[0];
    var dataProx=new Date(proxEnc.dataEntrega);
    var diff=Math.floor((dataProx-hoje)/(24*60*60*1000));
    var dataLabel=diff===0?'HOJE':(diff===1?'amanhã':'em '+diff+' dias');
    alertas+='<div class="alert-banner" style="background:linear-gradient(135deg, var(--blue) 0%, #3A5A7E 100%)"><div class="alert-banner-icon">📅</div><div class="alert-banner-content"><div class="alert-banner-title">'+enc7.length+' '+(enc7.length===1?'encomenda nos próximos 7 dias':'encomendas nos próximos 7 dias')+'</div><div class="alert-banner-text">Próxima: <strong>'+proxEnc.cliente+'</strong> — '+dataLabel+'</div></div><button class="alert-banner-btn" onclick="goTo(\'encomendas\')">Ver agenda</button></div>';
  }
  if(fichasBaixaMargem.length>0){
    alertas+='<div class="alert-banner"><div class="alert-banner-icon">⚠️</div><div class="alert-banner-content"><div class="alert-banner-title">'+fichasBaixaMargem.length+' '+(fichasBaixaMargem.length===1?'ficha com margem baixa':'fichas com margem baixa')+'</div><div class="alert-banner-text">Margem abaixo de 10% — talvez seja hora de revisar o preço de venda</div></div><button class="alert-banner-btn" onclick="showFichasMargemBaixa()">Ver fichas</button></div>';
  }
  // Alerta estoque mínimo
  var ingsBaixoEstoque=S.ingredientes.filter(function(i){
    if(i.empresaId!==eid||!i.estoqueMinimo||i.estoqueMinimo<=0)return false;
    return ((S.estoque&&S.estoque[i.id])||0)<i.estoqueMinimo;
  });
  if(ingsBaixoEstoque.length>0){
    alertas+='<div class="alert-banner" style="background:linear-gradient(135deg,var(--red) 0%,#8B1A1A 100%)">'+
      '<div class="alert-banner-icon">📦</div>'+
      '<div class="alert-banner-content"><div class="alert-banner-title">'+ingsBaixoEstoque.length+' '+(ingsBaixoEstoque.length===1?'ingrediente abaixo do estoque mínimo':'ingredientes abaixo do estoque mínimo')+'</div>'+
      '<div class="alert-banner-text">'+ingsBaixoEstoque.slice(0,3).map(function(i){var est=(S.estoque&&S.estoque[i.id])||0;return i.nome+' ('+est.toFixed(2).replace(/\.?0+$/,'')+'/'+i.estoqueMinimo+' '+i.unidade+')';}).join(' · ')+'</div></div>'+
      '<button class="alert-banner-btn" onclick="setIngTab(\'insumo\');goTo(\'ingredientes\')">Ver estoque</button></div>';
  }
  if(ingsSubindo.length>0){
    alertas+='<div class="alert-banner" style="background:linear-gradient(135deg, #C9954A 0%, #B14A2C 100%)"><div class="alert-banner-icon">📈</div><div class="alert-banner-content"><div class="alert-banner-title">'+ingsSubindo.length+' '+(ingsSubindo.length===1?'ingrediente subiu':'ingredientes subiram')+' nos últimos 90 dias</div><div class="alert-banner-text">'+ingsSubindo.slice(0,3).map(function(x){return x.ing.nome+' (+'+x.variacao.toFixed(0)+'%)';}).join(' · ')+'</div></div><button class="alert-banner-btn" onclick="goTo(\'ingredientes\')">Ver ingredientes</button></div>';
  }

  var encMes=S.encomendas.filter(function(e){
    if(e.empresaId!==eid||e.status==='cancelado')return false;
    var d=new Date(e.dataEntrega);
    return d.getMonth()===hoje.getMonth()&&d.getFullYear()===hoje.getFullYear();
  });
  var fatEncomendas=encMes.reduce(function(s,e){return s+calcTotalEncomenda(e);},0);

  return alertas+
  '<div class="grid4" style="margin-bottom:24px">'+
    '<div class="stat-card" onclick="goTo(\'encomendas\')"><div class="stat-label">Encomendas (mês)</div><div class="stat-value">'+encMes.length+'</div><div class="stat-trend">'+R$(fatEncomendas)+'</div></div>'+
    '<div class="stat-card" onclick="goTo(\'fichas\')"><div class="stat-label">Fichas Técnicas</div><div class="stat-value">'+fichas.length+'</div></div>'+
    '<div class="stat-card"><div class="stat-label">Faturamento Plano</div><div class="stat-value" style="font-size:24px">'+R$(pe.faturamentoAtual)+'</div></div>'+
    '<div class="stat-card"><div class="stat-label">Lucro Líquido</div><div class="stat-value" style="font-size:24px;color:'+(ll>=0?'var(--green)':'var(--red)')+'">'+R$(ll)+'</div></div>'+
  '</div>'+
  '<div class="pe-hero" onclick="goTo(\'pontoEquilibrio\')" style="cursor:pointer">'+
    '<div class="pe-hero-label">Ponto de Equilíbrio Mensal</div>'+
    '<div class="pe-hero-value">'+R$(pe.pontoEquilibrioFaturamento)+'</div>'+
    '<div class="pe-hero-sub">Faturamento mínimo necessário para cobrir todos os custos do mês</div>'+
    '<div class="pe-hero-status">○ '+statusInfo.label+' — '+pe.progresso.toFixed(0)+'%</div>'+
  '</div>';
}

function showFichasMargemBaixa(){
  var eid=S.ativaId;
  var fichas=getFichasMargemBaixa(eid);
  var html='<div style="margin-bottom:16px;color:var(--text-muted);font-size:13px">Fichas com margem inferior a 10% — sugerimos revisar:</div><div style="display:flex;flex-direction:column;gap:8px">'+fichas.map(function(f){
    var c=calcCustoFicha(f,eid);
    var sug=calcSugestao(c.total,f.categoria,eid);
    var preco=f.precoVenda!=null?f.precoVenda:sug;
    var mg=preco>0?((preco-c.total)/preco)*100:0;
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:14px;background:var(--bg-soft);border-radius:10px"><div><div style="font-family:var(--font-display);font-size:16px;color:var(--ink)">'+(f.emoji||'')+' '+(f.nome||'Sem nome')+'</div><div style="font-size:11px;color:var(--text-muted);margin-top:4px">Custo '+R$(c.total)+' • Preço '+R$(preco)+'</div></div><div style="display:flex;align-items:center;gap:10px"><span style="font-family:var(--font-display);font-size:20px;color:var(--red)">'+mg.toFixed(1)+'%</span><button class="btn btn-primary btn-sm" onclick="closeModal();goTo(\'fichaEditor\',\''+f.id+'\')">Editar</button></div></div>';
  }).join('')+'</div>';
  openModal('⚠️ Fichas com Margem Baixa', html, null, '', false);
}
