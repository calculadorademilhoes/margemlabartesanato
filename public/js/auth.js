// ═══════════ AUTH — MySQL ═══════════
var SESSION_KEY='precpro_session';
function getSession(){try{return JSON.parse(localStorage.getItem(SESSION_KEY))||null;}catch(e){return null;}}
function setSession(u){localStorage.setItem(SESSION_KEY,JSON.stringify(u));}
function clearSession(){localStorage.removeItem(SESSION_KEY);}

// Helpers de UI de loading
function setAuthLoading(btn,loading){if(!btn)return;btn.disabled=loading;btn.innerHTML=loading?'<span style="opacity:.6">Aguarde...</span>':btn._origText;}
function storeOrigText(btn){btn._origText=btn.innerHTML;}
function togglePassword(id,btn){var i=document.getElementById(id);if(i.type==='password'){i.type='text';btn.textContent='⊘';}else{i.type='password';btn.textContent='👁';}}
function checkPassStrength(val){var bar=document.getElementById('pass-bar');var hint=document.getElementById('pass-hint');if(!bar||!hint)return;var s=0;if(val.length>=6)s++;if(val.length>=8)s++;if(/[A-Z]/.test(val))s++;if(/[0-9]/.test(val))s++;if(/[^a-zA-Z0-9]/.test(val))s++;var colors=['#A8432A','#C9954A','#C9954A','#6B8E5A','#6B8E5A'];var labels=['Muito fraca','Fraca','Razoável','Boa','Forte'];var widths=['20%','40%','60%','80%','100%'];var i=Math.max(0,Math.min(s-1,4));if(val.length===0){bar.style.width='0%';hint.textContent='Mínimo 6 caracteres';hint.style.color='';return;}bar.style.width=widths[i];bar.style.background=colors[i];hint.textContent=labels[i];hint.style.color=colors[i];}
document.addEventListener('input',function(e){if(e.target.id==='reg-whats')e.target.value=formatWhats(e.target.value);});
function showAuthForm(t){document.getElementById('auth-login').style.display=t==='login'?'block':'none';document.getElementById('auth-register').style.display=t==='register'?'block':'none';hideAuthErrors();}
function hideAuthErrors(){['login-error','register-error','login-success'].forEach(function(id){var el=document.getElementById(id);if(el)el.style.display='none';});}
function showError(f,msg){var el=document.getElementById(f+'-error');var m=document.getElementById(f+'-error-msg');if(el&&m){m.textContent=msg;el.style.display='flex';}}
function showSuccess(f,msg){var el=document.getElementById(f+'-success');var m=document.getElementById(f+'-success-msg');if(el&&m){m.textContent=msg;el.style.display='flex';}}
function validateEmail(e){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);}
function simpleHash(str){var h=0;for(var i=0;i<str.length;i++){var c=str.charCodeAt(i);h=((h<<5)-h)+c;h=h&h;}return 'h_'+Math.abs(h).toString(36);}

function doRegister(){
  hideAuthErrors();
  var nome=document.getElementById('reg-nome').value.trim();
  var empresa=document.getElementById('reg-empresa').value.trim();
  var email=document.getElementById('reg-email').value.trim().toLowerCase();
  var whats=document.getElementById('reg-whats').value.trim();
  var senha=document.getElementById('reg-senha').value;
  var senha2=document.getElementById('reg-senha2').value;
  if(!nome)return showError('register','Informe seu nome');
  if(!empresa)return showError('register','Informe o nome da empresa');
  if(!email||!validateEmail(email))return showError('register','Informe um email válido');
  if(senha.length<6)return showError('register','A senha deve ter no mínimo 6 caracteres');
  if(senha!==senha2)return showError('register','As senhas não conferem');
  var userId=Math.random().toString(36).slice(2)+Date.now().toString(36);
  var btn=document.querySelector('#auth-register .auth-btn');storeOrigText(btn);setAuthLoading(btn,true);
  fetch('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:userId,nome:nome,empresa:empresa,email:email,whatsapp:whats,senhaHash:simpleHash(senha)})
  }).then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d};});}).then(function(res){
    setAuthLoading(btn,false);
    if(!res.ok)return showError('register',res.d.error||'Erro ao criar conta.');
    var user={id:userId,nome:nome,empresa:empresa,email:email,whatsapp:whats,senhaHash:simpleHash(senha)};
    ['reg-nome','reg-empresa','reg-email','reg-whats','reg-senha','reg-senha2'].forEach(function(id){document.getElementById(id).value='';});
    showAuthForm('login');
    document.getElementById('login-email').value=email;
    showSuccess('login','Conta criada! Faça login.');
    initAppForUser(user);
  }).catch(function(){setAuthLoading(btn,false);showError('register','Sem conexão com o servidor.');});
}

function doLogin(){
  hideAuthErrors();
  var email=document.getElementById('login-email').value.trim().toLowerCase();
  var senha=document.getElementById('login-senha').value;
  if(!email)return showError('login','Informe seu email');
  if(!senha)return showError('login','Informe sua senha');
  var btn=document.querySelector('#auth-login .auth-btn');storeOrigText(btn);setAuthLoading(btn,true);
  fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({email:email,senhaHash:simpleHash(senha)})
  }).then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d};});}).then(function(res){
    setAuthLoading(btn,false);
    if(!res.ok)return showError('login',res.d.error||'Erro ao fazer login.');
    var user=res.d;user.senhaHash=simpleHash(senha);
    setSession(user);
    loadStateForUser(user);  // carrega local enquanto busca no servidor
    enterApp();
    // Sincroniza do servidor em background
    fetchServerState(user.id,function(serverState){
      if(serverState){
        S=serverState;
        normalizeState();
        localStorage.setItem(KEY,JSON.stringify(S));
        renderSidebar();renderContent();
      }
    });
  }).catch(function(e){setAuthLoading(btn,false);showError('login','Sem conexão com o servidor.');console.error(e);});
}

function doLogout(){
  if(!confirm('Deseja sair?'))return;
  // Força sync final antes de sair
  syncToServer(function(){
    clearSession();
    document.getElementById('app').style.display='none';
    document.getElementById('auth-screen').style.display='flex';
    showAuthForm('login');
    document.getElementById('login-email').value='';
    document.getElementById('login-senha').value='';
    hideAuthErrors();
  });
}

function initAppForUser(user){
  var eid=uid();
  S={userId:user.id,empresas:[{id:eid,nome:user.empresa,criadaEm:new Date().toISOString()}],ativaId:eid,
    cfgs:{},custos:[],ingredientes:[],fichas:[],planos:[],dfModo:{},dfParcelas:{},
    historicoPrecos:[],encomendas:[],estoque:{},faturamento:[],orcamentos:[],clientes:[],_orcCont:{}};
  S.cfgs[eid]=defaultCfg(eid);
  save();
}

function loadStateForUser(user){
  var saved=loadState();
  if(saved&&saved.userId===user.id){S=saved;normalizeState();}
  else initAppForUser(user);
}

function enterApp(){
  var session=getSession();if(!session)return;
  document.getElementById('auth-screen').style.display='none';
  document.getElementById('app').style.display='flex';
  var initial=session.nome?session.nome[0].toUpperCase():'U';
  document.getElementById('user-name').textContent=session.nome;
  document.getElementById('user-email').textContent=session.email;
  document.getElementById('user-avatar').textContent=initial;
  renderSidebar();renderContent();
}
