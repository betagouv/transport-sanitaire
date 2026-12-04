function emailValid(value) { return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()); }
function passwordValid(value) { return typeof value === 'string' && value.length >= 12 && value.length <= 128; }
const escape = text => String(text).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const shapes = {
  shield:'<path d="M12 3 4.5 6v5c0 4 2.8 7.7 7.5 10 4.7-2.3 7.5-6 7.5-10V6z"/><path d="m8.6 12 2.2 2.2 4.6-4.6"/>',
  people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', search:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  key:'<circle cx="8" cy="10" r="4"/><path d="m11 13 7 7 3-3-2-2-2 2"/>', user:'<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',
  cross:'<path d="m6 6 12 12M18 6 6 18"/>', arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>'
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24">'+shapes[name]+'</svg>';
const btn = (label, action, style='', attrs='') => '<button type="button" class="am-btn '+style+'" data-am="'+action+'" '+attrs+'>'+label+'</button>';
const feedback = {duplicate:'Cette adresse possède déjà un compte.',email:'Saisissez une adresse email valide.',password:'Saisissez un mot de passe de 12 à 128 caractères.',failure:'La modification a échoué. Réessayez.'};

export class AccessManager {
  constructor(root,api,account,onChanged) {
    this.api=api;this.account=account;this.onChanged=onChanged;this.accounts=[];
    this.root = root;
    this.mode='load'; this.query=''; this.notice='';
    this.events = new AbortController();
    root.addEventListener('click', e => this.click(e), {signal:this.events.signal});
    root.addEventListener('input', e => {
      if(e.target.id==='am-search'){this.query=e.target.value; this.rows();}
      if(e.target.getAttribute('aria-invalid')==='true'){
        e.target.removeAttribute('aria-invalid'); document.getElementById(e.target.id+'-error').textContent='';
      }
    }, {signal:this.events.signal});
    root.addEventListener('submit', e => { if(e.target.id==='am-form'){e.preventDefault();this.submit(e.target);} }, {signal:this.events.signal});
    if(account.proprietaire)this.load();
    this.draw();
  }
  async load(){
    this.mode='load';this.draw();
    try{
      const rows=await this.api.call('/admin/accounts',undefined,this.events.signal);
      this.accounts=rows.map(account=>({...account,id:String(account.id),owner:account.proprietaire}));
      this.mode='normal';
    }catch{this.mode='error';}
    if(!this.events.signal.aborted)this.draw();
  }
  destroy(){this.events.abort();this.dialog?.close();this.root.replaceChildren();}
  draw() {
    const current=this.account;
    if(!current.proprietaire){
      this.root.innerHTML='<section class="am-panel am-state"><span class="am-icon">'+icon('shield')+'</span><h2>Accès réservé au propriétaire</h2><p>Votre compte lecteur vous permet de consulter les six pages du dashboard.</p><a class="am-btn primary" href="#page-0">Revenir aux simulations</a></section>';
      return;
    }
    const owner='<section class="am-panel am-owner"><div class="am-owner-id"><span class="am-icon">'+icon('shield')+'</span><div><div class="am-caption">Votre compte</div><h2>Propriétaire du dashboard</h2><div class="am-address">'+escape(current.email)+'</div></div></div><div class="am-owner-aside"><p>Vous seul pouvez créer et retirer des accès.</p>'+btn('Changer mon mot de passe','self','secondary')+'</div></section>';
    let content;
    if(this.mode==='load'||this.mode==='error'){
      const loading=this.mode==='load';
      content='<section class="am-panel am-state" aria-live="polite"><span class="am-icon">'+icon('people')+'</span><h2>'+(loading?'Chargement des comptes lecteurs…':'Liste des lecteurs indisponible')+'</h2><p>'+(loading?'Les comptes seront affichés ici.':'Vos comptes sont conservés. Vous pouvez relancer le chargement.')+'</p>'+(loading?'':btn('Réessayer','retry','secondary'))+'</section>';
    }else{
      content='<section class="am-panel am-readers"><header><div><h2>Comptes lecteurs <span id="am-count"></span></h2><p>Les lecteurs peuvent consulter les six pages du dashboard.</p></div>'+btn(icon('plus')+'Créer un accès','create','primary')+'</header><div class="am-list-tools"><label class="am-search">'+icon('search')+'<input type="search" id="am-search" aria-label="Rechercher un lecteur par email" placeholder="Rechercher par adresse email" value="'+escape(this.query)+'"></label></div><div id="am-rows"></div></section>';
    }
    this.root.innerHTML='<div class="am"><div id="am-notice" role="status" tabindex="-1" '+(!this.notice?'hidden':'')+'>'+escape(this.notice)+'</div>'+owner+content+'</div>';
    this.rows();
  }
  rows() {
    const box=this.root.querySelector('#am-rows');if(!box)return;
    const users=this.accounts.filter(a=>!a.owner);
    const matches=users.filter(a=>a.email.toLowerCase().includes(this.query.trim().toLowerCase()));
    this.root.querySelector('#am-count').textContent=users.length;
    this.root.querySelector('.am-list-tools').hidden=!users.length;
    if(!matches.length){
      box.innerHTML='<div class="am-empty"><span class="am-icon">'+icon(users.length?'search':'people')+'</span><h3>'+(users.length?'Aucun lecteur trouvé':'Aucun compte lecteur')+'</h3><p>'+(users.length?'Aucune adresse ne correspond à votre recherche.':'Créez un premier accès pour partager la consultation du dashboard.')+'</p>'+(users.length?btn('Effacer la recherche','clear','text'):'')+'</div>';return;
    }
    box.innerHTML='<div class="am-column" aria-hidden="true"><span>Adresse email</span><span>Actions</span></div><ul class="am-list">'+matches.map(a=>'<li><span class="am-person"><span class="am-person-icon">'+icon('user')+'</span>'+escape(a.email)+'</span><div class="am-actions" role="group" aria-label="Actions pour '+escape(a.email)+'">'+btn('Réinitialiser le mot de passe','reset','text','data-id="'+escape(a.id)+'"')+btn('Retirer l’accès','remove','text danger','data-id="'+escape(a.id)+'"')+'</div></li>').join('')+'</ul>';
  }
  click(e) {
    const b=e.target.closest('[data-am]');if(!b)return;
    const action=b.dataset.am;
    if(action==='retry'){this.load();return;}
    if(action==='clear'){this.query='';this.root.querySelector('#am-search').value='';this.rows();this.root.querySelector('#am-search').focus();return;}
    if(action==='cancel'){if(!this.dialog?.querySelector('form[aria-busy]'))this.dialog?.close();return;}
    if(action==='reveal'){
      const input=this.dialog.querySelector('#am-password'),visible=input.type==='password';
      input.type=visible?'text':'password';b.textContent=visible?'Masquer':'Afficher';b.setAttribute('aria-pressed',String(visible));return;
    }
    const target=action==='self'?{...this.account,owner:true}:b.dataset.id?this.accounts.find(a=>a.id===b.dataset.id):null;
    if(b.dataset.id&&!target){this.notice='Ce compte a déjà été retiré. La liste a été actualisée.';this.draw();return;}
    this.open(action==='self'?'reset':action,target);
  }
  open(action,target) {
    this.action=action;this.target=target;
    const create=action==='create', remove=action==='remove', self=target?.owner;
    const title=create?'Créer un accès lecteur':remove?'Retirer cet accès ?':self?'Changer mon mot de passe':'Réinitialiser le mot de passe';
    const intro=create?'Le lecteur pourra se connecter dès la création du compte.':remove?'Ce lecteur perdra immédiatement l’accès au dashboard. Ses sessions ouvertes seront fermées.':self?'Toutes vos sessions seront fermées. Vous devrez vous reconnecter avec votre nouveau mot de passe.':'Les sessions de ce lecteur seront fermées. Il devra utiliser le nouveau mot de passe à sa prochaine connexion.';
    const dialog=document.createElement('dialog');dialog.className='am-dialog';dialog.setAttribute('aria-labelledby','am-dialog-title');dialog.setAttribute('aria-describedby','am-intro');
    dialog.innerHTML='<header><span class="am-icon">'+icon(remove?'user':create?'people':'key')+'</span>'+btn(icon('cross'),'cancel','close','aria-label="Fermer"')+'</header><h2 id="am-dialog-title">'+title+'</h2>'+(target?'<div class="am-target">'+escape(target.email)+'</div>':'')+'<p id="am-intro">'+intro+'</p><form id="am-form" novalidate><div id="am-form-error" role="alert"></div>'+
      (create?'<label for="am-email">Adresse email du lecteur</label><input id="am-email" name="email" type="email" autocomplete="off" placeholder="prenom.nom@example.org" aria-describedby="am-email-error" required><p class="am-field-error" id="am-email-error"></p>':'')+
      (!remove?'<label for="am-password">'+(create?'Mot de passe à attribuer':'Nouveau mot de passe')+'</label><div class="am-password"><input name="password" id="am-password" type="password" autocomplete="new-password" required aria-describedby="am-rule am-password-error">'+btn('Afficher','reveal','text','aria-pressed="false"')+'</div><p class="am-field-error" id="am-password-error"></p><small id="am-rule">De 12 à 128 caractères.</small>':'')+
      (!remove&&!self?'<div class="am-info">Transmettez vous-même le mot de passe au lecteur. Il ne sera plus visible après validation.</div>':'')+
      '<footer>'+btn('Annuler','cancel','secondary')+'<button class="am-btn '+(remove?'destructive':'primary')+'" type="submit">'+(create?'Créer l’accès':remove?'Retirer l’accès':self?'Changer et me reconnecter':'Réinitialiser')+'</button></footer></form>';
    this.root.append(dialog);this.dialog=dialog;
    dialog.addEventListener('cancel',e=>{if(dialog.querySelector('form[aria-busy]'))e.preventDefault();});
    dialog.addEventListener('close',()=>{dialog.remove();if(this.dialog===dialog)this.dialog=null;},{once:true});
    dialog.showModal();(dialog.querySelector('input')||dialog.querySelector('footer button')).focus();
  }
  async submit(form) {
    const button=form.querySelector('button[type=submit]');if(button.disabled)return;
    const action=this.action,target=this.target;
    const field=(id,text)=>{const el=form.querySelector('#am-'+id);el.setAttribute('aria-invalid','true');form.querySelector('#am-'+id+'-error').textContent=text;el.focus();};
    const email=form.elements.email?.value||'',password=form.elements.password?.value||'';
    const invalidEmail=action==='create'&&!emailValid(email);
    const invalidPassword=action!=='remove'&&!passwordValid(password);
    if(invalidPassword)field('password',feedback.password);
    if(invalidEmail)field('email',feedback.email);
    if(invalidEmail||invalidPassword)return;
    const label=button.textContent;
    button.disabled=true;button.textContent='En cours…';form.setAttribute('aria-busy','true');
    try{
      const path='/admin/accounts';
      if(action==='create')await this.api.call(path,{email,password});
      else await this.api.call(path+'/'+encodeURIComponent(target.id)+(action==='remove'?'/revoke':'/password'),action==='remove'?{}:{password});
      if(this.events.signal.aborted)return;
      if(action==='reset'&&target.owner){this.onChanged();return;}
      this.notice=action==='create'?'Accès créé pour '+email.trim().toLowerCase()+'.':action==='remove'?'Accès retiré pour '+target.email+'.':'Mot de passe réinitialisé pour '+target.email+'.';
      if(action==='create')this.query='';
      this.dialog?.close();await this.load();if(!this.events.signal.aborted)this.root.querySelector('#am-notice')?.focus();
    }catch(error){
      if(this.events.signal.aborted)return;
      if(error.status===404||(action==='remove'&&error.status===409)){
        this.mode='normal';this.notice='Ce compte a déjà été retiré. La liste a été actualisée.';
        this.dialog?.close();await this.load();if(!this.events.signal.aborted)this.root.querySelector('#am-notice')?.focus();return;
      }
      if(action==='create'&&error.status===409)field('email',feedback.duplicate);
      else form.querySelector('#am-form-error').textContent=feedback[error.message]||'Impossible de terminer cette action. Réessayez.';
    }finally{button.disabled=false;button.textContent=label;form.removeAttribute('aria-busy');}
  }
}
