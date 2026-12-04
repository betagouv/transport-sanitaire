const eye='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
const lock='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>';
const info='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.1"/></svg>';
const check='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
const alert='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 10 18H2Z M12 9v5M12 17v.1"/></svg>';
const message=(text,kind='error')=>'<div class="message '+kind+'" role="'+(kind==='error'?'alert':'status')+'">'+(kind==='error'?alert:info)+'<span>'+text+'</span></div>';
const restricted=()=>'<p class="restricted">'+lock+'Accès réservé aux titulaires d’un compte</p>';
function emailField(){return '<div class="field"><label for="email">Adresse email</label><input id="email" type="email" name="email" placeholder="prenom.nom@exemple.fr" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" required aria-describedby="email-error"><p class="field-error" id="email-error" hidden></p></div>'}
function loginForm(){
 return '<h1 id="login-title">Connexion au dashboard</h1><p class="intro">Connectez-vous avec votre compte autorisé.</p><div id="login-notice"></div><form id="login-form" novalidate>'+emailField()+'<div class="field"><label for="password">Mot de passe</label><div class="input-wrap"><input id="password" type="password" name="password" autocomplete="current-password" required aria-describedby="password-error"><button class="show-password" type="button" aria-label="Afficher le mot de passe" aria-pressed="false">'+eye+'</button></div><p class="field-error" id="password-error" hidden></p></div><div class="forgot-row"><a href="#etat=forgot" data-go="forgot">Mot de passe oublié ?</a></div><button class="submit" type="submit" id="login-submit">Se connecter</button></form>'+restricted();
}
function result(icon,title,text,button,key,secondary=false){
 return '<div class="status-icon '+icon+'">'+(icon==='success'?check:icon==='refused'?lock:info)+'</div><h1 id="login-title">'+title+'</h1><p class="status-copy">'+text+'</p>'+(key==='dashboard'?'<a href="./index.html" class="submit">'+button+'</a>':'<button class="submit'+(secondary?' secondary':'')+'" type="button" data-go="'+key+'">'+button+'</button>');
}
export function connexion(card, authenticate) {
 const $=selector=>card.querySelector(selector);
 let revision=0;
 function show(state){
  revision++;
  const email=$('#email')?.value??'';
  if(state==='forgot'||state==='denied'){
   card.innerHTML=state==='forgot'
    ?result('','Mot de passe oublié','Contactez le propriétaire du dashboard. Il pourra attribuer un nouveau mot de passe à votre compte et vous le transmettre.','Retour à la connexion','normal')
    :result('refused','Accès refusé','Ce compte n’est pas autorisé à accéder au dashboard.','Se connecter avec un autre compte','normal');
  }else{
   card.innerHTML=loginForm();
   const notices={
    'signed-out':['Vous êtes déconnecté.','success'],
    expired:['Votre session a expiré. Reconnectez-vous.','info'],
    changed:['Votre mot de passe a été modifié. Reconnectez-vous avec le nouveau mot de passe.','success'],
    network:['Impossible de vous connecter pour le moment. Réessayez.']
   };
   if(notices[state])$('#login-notice').innerHTML=message(...notices[state]);
   if(state==='network')$('#email').value=email;
  }
 }
function validate(form){
 let first;
 for(const input of form.querySelectorAll('input')){
  const isEmail=input.id==='email';
  const error=isEmail?!input.value.trim()?'Renseignez votre adresse email.':input.validity.typeMismatch?'Saisissez une adresse email valide.':'':!input.value?'Renseignez votre mot de passe.':'';
  input.setAttribute('aria-invalid',String(Boolean(error)));
  const note=$('#'+input.id+'-error');note.textContent=error;note.hidden=!error;
  if(error&&!first)first=input;
 }
 first?.focus();
 return !first;
}

 card.addEventListener('click',event=>{
  const go=event.target.closest('[data-go]');
  if(go){event.preventDefault();if(go.getAttribute('aria-disabled')==='true')return;show(go.dataset.go);$('#login-title').tabIndex=-1;$('#login-title').focus();return;}
  if(event.target.closest('.show-password')){
   const input=$('#password'),button=$('.show-password'),visible=input.type==='password';
   input.type=visible?'text':'password';input.classList.toggle('password-visible',visible);
   button.setAttribute('aria-label',visible?'Masquer le mot de passe':'Afficher le mot de passe');button.setAttribute('aria-pressed',String(visible));
  }
 });
 card.addEventListener('input',event=>{
  const input=event.target;if(!input.matches('input[aria-invalid=true]'))return;
  input.removeAttribute('aria-invalid');const error=$('#'+input.id+'-error');error.hidden=true;error.textContent='';
 });
 card.addEventListener('submit',async event=>{
  event.preventDefault();const form=event.target;
  const button=form.querySelector('button[type=submit]');
  if(button.disabled||!validate(form))return;
  const current=revision,email=form.elements.email.value,password=form.elements.password.value;
  button.disabled=true;button.setAttribute('aria-busy','true');button.innerHTML='<span class="spinner" aria-hidden="true"></span>Connexion en cours…';
  for(const field of form.querySelectorAll('input'))field.disabled=true;
  const notice=$('#login-notice');notice.replaceChildren();
  form.querySelector('[data-go=forgot]').setAttribute('aria-disabled','true');
  const timer=setTimeout(()=>{if(current===revision)notice.innerHTML=message('La connexion prend plus de temps que prévu…','info')},2500);
  try{await authenticate(email,password);}
  catch(error){
   if(current!==revision)return;
   if(error.status===403){show('denied');return}
   const text=error.status===401?'Adresse email ou mot de passe incorrect.':error.status===429?'Trop de tentatives. Réessayez dans 15 minutes.':error.name==='TimeoutError'?'La connexion n’a pas abouti. Réessayez.':'Impossible de vous connecter pour le moment. Réessayez.';
   notice.innerHTML=message(text);
  }finally{
   clearTimeout(timer);form.elements.password.value='';
   for(const field of form.querySelectorAll('input,button'))field.disabled=false;
   button.removeAttribute('aria-busy');button.textContent='Se connecter';
   form.querySelector('[data-go=forgot]').removeAttribute('aria-disabled');
   if(form.isConnected&&!card.closest('[hidden]'))form.elements.password.focus();
  }
 });
 return {show};
}
