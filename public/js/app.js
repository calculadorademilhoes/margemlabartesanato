// ===== LÓGICA DE SALVAR FICHA =====

// Função para salvar a ficha
function salvarFicha() {
  const form = document.getElementById('formFicha');
  const formData = new FormData(form);
  
  // Converte os dados do formulário em objeto
  const dadosFicha = {};
  formData.forEach((valor, chave) => {
    dadosFicha[chave] = valor;
  });
  
  // Adiciona data de salvamento
  dadosFicha.dataSalvamento = new Date().toISOString();
  
  // Salva no localStorage (memória do navegador)
  localStorage.setItem('fichaVelaAromatica', JSON.stringify(dadosFicha));
  
  // Atualiza status visual
  const status = document.getElementById('saveStatus');
  status.textContent = '✅ Ficha salva com sucesso!';
  status.style.color = 'green';
  
  // Volta ao estado normal após 3 segundos
  setTimeout(() => {
    status.textContent = 'Todas as alterações salvas';
    status.style.color = '';
  }, 3000);
  
  console.log('Ficha salva:', dadosFicha);
}

// Função para voltar à lista de fichas
function voltarFichas() {
  const confirmar = confirm('Deseja sair? Alterações não salvas serão perdidas.');
  if (confirmar) {
    window.location.href = 'index.html'; // ajuste para sua página
  }
}

// Carrega dados salvos ao abrir a página
window.addEventListener('DOMContentLoaded', () => {
  const dadosSalvos = localStorage.getItem('fichaVelaAromatica');
  if (dadosSalvos) {
    const dados = JSON.parse(dadosSalvos);
    Object.keys(dados).forEach(chave => {
      const campo = document.querySelector(`[name="${chave}"]`);
      if (campo) campo.value = dados[chave];
    });
  }
});

// Detecta mudanças nos campos
document.addEventListener('input', (e) => {
  if (e.target.matches('input, textarea, select')) {
    const status = document.getElementById('saveStatus');
    if (status) {
      status.textContent = '⚠️ Alterações não salvas';
      status.style.color = 'orange';
    }
  }
});
// ═══════════ AUTO-SAVE COM FEEDBACK VISUAL ═══════════
var _saveTimer=null;
function showSaveIndicator(state){
  var el=document.getElementById('save-indicator');
  if(!el)return;
  if(state==='saving'){
    el.textContent='💾 Salvando...';
    el.classList.add('saving','show');
  } else {
    el.textContent='✓ Salvo';
    el.classList.remove('saving');
    el.classList.add('show');
    clearTimeout(_saveTimer);
    _saveTimer=setTimeout(function(){el.classList.remove('show');},1500);
  }
}

function save(){
  showSaveIndicator('saving');
  try{
    localStorage.setItem(KEY,JSON.stringify(S));
    setTimeout(function(){showSaveIndicator('saved');},150);
  }catch(e){
    var el=document.getElementById('save-indicator');
    if(el){el.textContent='⚠ Erro ao salvar';el.style.background='#ef4444';el.classList.add('show');}
  }
}
// ═══════════ COMBOBOX COM BUSCA ═══════════
var _comboOpenId=null;

function buildCombo(comboId, options, selectedId, onSelect, placeholder){
  // options = [{id, label, sub}]  /  onSelect = "funcao('id_aqui')" como string
  var sel=options.find(function(o){return o.id===selectedId;});
  var displayText=sel?sel.label:'';
  var ph=placeholder||'Buscar...';

  return '<div class="combo" data-combo="'+comboId+'">'+
    '<input type="text" class="combo-input" id="combo-input-'+comboId+'" '+
      'value="'+displayText.replace(/"/g,'&quot;')+'" placeholder="'+ph+'" '+
      'onfocus="openCombo(\''+comboId+'\')" '+
      'oninput="filterCombo(\''+comboId+'\')" '+
      'onblur="setTimeout(function(){closeCombo(\''+comboId+'\')},180)" '+
      'autocomplete="off"/>'+
    '<span class="combo-arrow">▼</span>'+
    '<div class="combo-list" id="combo-list-'+comboId+'"></div>'+
    '<script type="application/json" id="combo-data-'+comboId+'">'+
      JSON.stringify({options:options,onSelect:onSelect,selectedId:selectedId})+
    '</'+'script>'+
  '</div>';
}

function _getComboData(comboId){
  var el=document.getElementById('combo-data-'+comboId);
  if(!el)return null;
  try{return JSON.parse(el.textContent);}catch(e){return null;}
}

function openCombo(comboId){
  if(_comboOpenId && _comboOpenId!==comboId) closeCombo(_comboOpenId);
  _comboOpenId=comboId;
  var inp=document.getElementById('combo-input-'+comboId);
  if(inp){inp.select();}
  filterCombo(comboId);
}

function closeCombo(comboId){
  var list=document.getElementById('combo-list-'+comboId);
  if(list)list.classList.remove('open');
  // Restaurar texto original se nada foi selecionado
  var data=_getComboData(comboId);
  if(data){
    var sel=data.options.find(function(o){return o.id===data.selectedId;});
    var inp=document.getElementById('combo-input-'+comboId);
    if(inp)inp.value=sel?sel.label:'';
  }
  if(_comboOpenId===comboId)_comboOpenId=null;
}

function filterCombo(comboId){
  var data=_getComboData(comboId);
  if(!data)return;
  var inp=document.getElementById('combo-input-'+comboId);
  var list=document.getElementById('combo-list-'+comboId);
  if(!inp||!list)return;
  var q=(inp.value||'').toLowerCase().trim();
  var filtered=data.options.filter(function(o){
    return !q || o.label.toLowerCase().indexOf(q)>=0;
  });
  if(filtered.length===0){
    list.innerHTML='<div class="combo-empty">Nenhum resultado</div>';
  } else {
    list.innerHTML=filtered.map(function(o){
      var sub=o.sub?'<span class="small">'+o.sub+'</span>':'';
      return '<div class="combo-item" onmousedown="selectCombo(\''+comboId+'\',\''+o.id+'\')">'+
        o.label+sub+'</div>';
    }).join('');
  }
  list.classList.add('open');
}

function selectCombo(comboId,optionId){
  var data=_getComboData(comboId);
  if(!data)return;
  // Executa o callback (string como "updFichaItem('ingredientes','abc','ingId',VAL)")
  // Substituímos VAL pelo id real
  var fn=data.onSelect.replace(/__VAL__/g,"'"+optionId+"'");
  try{ eval(fn); }catch(e){console.error(e);}
}
