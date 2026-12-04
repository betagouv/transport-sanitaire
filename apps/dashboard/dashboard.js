import {select,picker} from './filtres.js';
import {blocsDePage,cartesSimulations,lignesDePage} from './presentation.js';
import {aideDuBloc,boutonAide,titreDuBloc} from './aides.js';
import {periodeDuDashboard} from './calendrier.js';
import {apiClient,lastSeven} from './client.js';
import measures from './mesures.json';
import {accessTools} from './comptes.js';
import {el,draw} from './rendu.js';
const $=id=>document.getElementById(id);
const pages={simulations:'Simulations',issues_documents:'Issues et documents',vehicles:'Véhicules',establishments:'Activité établissements',product_kpis:'Produit : KPIs',product_paths:'Produit : Parcours'};

const descriptions=['Suivez les simulations initiées, les résultats obtenus et les abandons.','Analysez les résultats d’éligibilité, les documents préparés et leur usage.','Explorez les modes de transport associés aux résultats et aux documents.','Mesurez l’adoption et l’usage par établissement et par service.','Suivez les performances et les interactions dans le simulateur.','Repérez les étapes et les questions où les parcours s’arrêtent.'];
let resetPeriod;
const optionsParBloc=new Map();
function pageDuLien(){const key=location.hash.slice(1);return Object.hasOwn(pages,key)?key:Object.keys(pages)[/^page-([0-5])$/.exec(key)?.[1]]??'simulations'}
let page=pageDuLien(),revision=0,abort=new AbortController(),catalog,filters={},signed=false;
const api=apiClient(status=>{signed=false;optionsParBloc.clear();revision++;abort.abort();$('dashboard').hidden=true;document.querySelector('.sidebar').hidden=true;$('profile-layer').hidePopover();$('exit').hidden=true;$('manage').hidden=true;$('accounts').close();$('indicator-help').close();$('account-body').replaceChildren();catalog=undefined;$('blocks').replaceChildren();$('entry').hidden=false;$('auth-status').textContent=status===403?'Ce compte ne dispose pas d’un accès actif.':'Connectez-vous pour accéder au dashboard.'});
function reset(){optionsParBloc.clear();const [a,b]=lastSeven();$('scope').elements.from.value=a;$('scope').elements.to.value=b;filters={establishment_ids:[],service_ids:[],service_keys:[],version_ids:[]};resetPeriod?.()}
function renderFilters(){
 const area=$('dimensions');area.replaceChildren();
 const refs=catalog.references;
 const noms=new Map(refs.establishments.map(e=>[e.id,e.label]));
 const services=refs.services.map(s=>({
  id:JSON.stringify([s.parent_id,s.id]), parent_id:s.parent_id,
  label:s.label+' · '+(noms.get(s.parent_id)??s.parent_id)
 }));
 for(const [key,items,name,empty] of [
  ['establishment_ids',refs.establishments,'Établissement','Tous les établissements'],
  ['service_keys',services,'Service','Tous les services'],
  ['version_ids',refs.versions,'Version','Toutes les versions']
 ]){
  const options=items.filter(r=>key!=='service_keys'||!filters.establishment_ids.length||filters.establishment_ids.includes(r.parent_id));
  area.append(picker(name,options,filters[key],ids=>{
   filters[key]=ids;
   if(key==='establishment_ids'){
    const actifs=new Set(services.filter(s=>!ids.length||ids.includes(s.parent_id)).map(s=>s.id));
    filters.service_keys=filters.service_keys.filter(id=>actifs.has(id));
    renderFilters();
   }
   reload();
  },empty));
 }
 if(['product_kpis','product_paths'].includes(page))area.append(select('Intention d’entrée',[['all','Toutes les intentions'],['eligibility','Vérifier une éligibilité'],['eligibility_document','Vérifier et prescrire'],['unknown','Non renseigné']],filters.intention||'all',v=>{filters.intention=v;reload()}))
}
function labelFor(id){const speciale={presented_reason:'Simulations avec motif',establishments_over_threshold_r2:'Établissements au seuil de résultats d’éligibilité',establishments_over_threshold_r3:'Établissements au seuil de documents préparés'};if(speciale[id])return speciale[id];if(cartesSimulations.has(id))return cartesSimulations.get(id);const r=measures.find(m=>m.id===id);return r?r.title+(['ID09','ID10','ID11'].includes(id)?' · Impression ou téléchargement demandé':''):id}
function localControls(cap,q,change){
 const area=el('div',undefined,'review-controls');
 if(cap.kind==='series'&&cap.metric_ids.length){
  const opts=cap.metric_ids.map(id=>({id,label:labelFor(id)}));const init=cap.block_id==='S_TIME'?['S01','S03','S02'].filter(k=>cap.metric_ids.includes(k)):[cap.metric_ids[0]];
  q.metric_ids??=init;area.append(picker('Indicateur',opts,q.metric_ids,a=>{q.metric_ids=a;change()},'Aucun indicateur',init))
 }
 const grains={day:'Jour',week:'Semaine',month:'Mois',quarter:'Trimestre'},units={count:'Nombre',percent:'Pourcentage',seconds:'Secondes',per_establishment:'Par établissement',pt:'Points'};
 for(const [field,values,names,label] of [['measure',cap.measures,units,'Mesure'],['grain',cap.grains,grains,'Granularité']]){
  if(!values.length||!['series','retention'].includes(cap.kind))continue;const initial=cap.kind==='retention'?(field==='grain'?'week':'percent'):values[0];q[field]??=values.includes(initial)?initial:values[0];area.append(select(label,values.map(v=>[v,names[v]||v]),q[field],v=>{q[field]=v;change()}))
 }
 const lists={issue_ids:['issues','Issue','Toutes les issues'],reason_ids:['reasons','Motif ou situation','Tous les motifs ou situations'],document_ids:['documents','Document','Tous les documents'],transport_mode_ids:['transport_modes','Mode de transport','Tous les modes']};
 const enums={phase:{all:'Toutes les parties',P0:'P0',P1:'P1',P2:'P2',P3:'P3'},intention:{all:'Les deux parcours',eligibility:'Vérifier une éligibilité',eligibility_document:'Vérifier et prescrire',unknown:'Non renseigné'},retention_action:{p0_viewed:'P0',p1_started:'P1',r2_viewed:'R2',r3_viewed:'R3'},group_by_service:{true:'Afficher la colonne Service',false:'Regrouper par établissement'},top:{10:'Top 10',20:'Top 20',30:'Top 30',40:'Top 40',all:'Toutes'},font_size_class:{all:'Toutes les tailles',gte_9:'9 pt ou plus',gte_8_lt_9:'8 à moins de 9 pt',gte_7_lt_8:'7 à moins de 8 pt',lt_7:'Moins de 7 pt'},transport_source:{R2:'Éligibilité',R3:'Prescription'}};
 const names={phase:'Partie',intention:'Intention',retention_action:'Action',group_by_service:'Service',top:'Affichage',font_size_class:'Taille',transport_source:'Source'};
 for(const key of cap.local_filter_keys){
  if(cap.block_id==='V10' && key===(q.local_filters.transport_source==='R3'?'issue_ids':'document_ids'))continue;
  const save=v=>{if(v===undefined)delete q.local_filters[key];else q.local_filters[key]=v;change(key==='transport_source')};
  if(lists[key]){const [d,l,empty]=lists[key];area.append(picker(l,catalog.references[d],q.local_filters[key]??[],save,empty))}
  else if(enums[key]){const entries=Object.entries(enums[key]);if(key==='top' && !Object.hasOwn(q.local_filters,key))q.local_filters.top=10;
   area.append(select(names[key],entries,String(q.local_filters[key]??entries[0][0]),v=>save(key==='group_by_service'?v==='true':key==='top'?(v==='all'?'all':Number(v)):v)))}
  else if(key==='start_stage_id')area.append(select('Étape atteinte',[['','Toutes les simulations'],...catalog.references.milestones.filter(m=>m.block_id===cap.block_id).map(m=>[m.id,m.label])],q.local_filters[key]??'',v=>save(v||undefined)));
  else if(key==='threshold'){const l=el('label','Seuil'),x=el('input');x.type='number';x.min=1;x.value=q.local_filters[key]??1;x.onchange=()=>{if(x.checkValidity())save(Number(x.value))};l.append(x);area.append(l)}
 }
 return area
}
async function reload(){
 if(!signed)return;const my=++revision;abort.abort();abort=new AbortController();const signal=abort.signal;
 $('title').textContent=pages[page];$('subtitle').textContent=descriptions[Object.keys(pages).indexOf(page)];$('blocks').replaceChildren();$('status').textContent='Chargement de la période…';
 try{const next=await api.call('/analytics/catalog',undefined,signal);if(my!==revision)return;const changed=!catalog||JSON.stringify(next.references)!==JSON.stringify(catalog.references);catalog=next;if(changed||$('dimensions').dataset.page!==page){renderFilters();$('dimensions').dataset.page=page}}catch{if(my===revision)$('status').textContent='Données indisponibles. Utilisez Actualiser pour réessayer.';return}
 const f={...filters};if(!['product_kpis','product_paths'].includes(page))delete f.intention;
 const period={from:$('scope').elements.from.value,to:$('scope').elements.to.value,timezone:'Europe/Paris'};
 if(period.from>period.to){$('status').textContent='La date de fin doit suivre la date de début.';return}
 try{
  const snapshot=await api.call('/analytics/snapshots',{page,period,filters:f},signal);if(my!==revision)return;
  const updated=new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Paris'}).format(new Date(snapshot.data_watermark));
  const scope=['Mis à jour le '+updated+' (heure de Paris)'];
  if(snapshot.initiated!=null)scope.push(snapshot.initiated+(snapshot.initiated===1?' simulation initiée':' simulations initiées')+' sur la sélection');
  if(snapshot.coverage_note)scope.push(snapshot.coverage_note);
  $('status').textContent=scope.join(' · ');
  const defs=blocsDePage(page,measures);let work=[];
  const containers=new Map();
  for(const ids of lignesDePage[page]){const row=el('div',undefined,'review-grid');row.style.setProperty('--cols',String(ids.length));$('blocks').append(row);for(const id of ids)containers.set(id,row)}
  for(const def of defs){
   const cap=catalog.blocks.find(b=>b.block_id===def.id),kpi=def.kind==='kpi';
   const card=el(kpi?'article':'section',undefined,kpi?'card kpi review-kpi':'card panel review-panel');
   const body=el('div',undefined,'block-body'),host=el('div',undefined,'block-content');
   const title=titreDuBloc(def);
   const heading=el('div',undefined,kpi?'kpi-top':'help-title');heading.append(el('h2',title));
   const header=kpi?heading:el('header',undefined,'panel-header');
   if(!kpi)header.append(heading);
   card.dataset.indicateur=def.id;card.append(header,body);body.append(host);containers.get(def.id).append(card);
   if(!cap){card.append(el('p','Indisponible · mesure absente du catalogue de cette API.'));continue}
   const q={...structuredClone(optionsParBloc.get(def.id)??{local_filters:{}}),snapshot_id:snapshot.snapshot_id,block_id:def.id};let generation=0,blockCtl;
   let donneesAide=null, exempleIndisponible='Chargement de la période…';
   const lireAide=(screen,data=donneesAide)=>aideDuBloc(def,data,{
    ...q,screen,intention:f.intention,singleEstablishment:f.establishment_ids.length===1,exempleIndisponible
   });
   async function run(cursor){
    if(my!==revision)return;
    const {snapshot_id,block_id,...selection}=q;optionsParBloc.set(def.id,structuredClone(selection));
    const filtresLocaux={...q.local_filters};if(filtresLocaux.top==='all')delete filtresLocaux.top;
    donneesAide=null; exempleIndisponible='Chargement de la période…';
    const gen=++generation;blockCtl?.abort();blockCtl=new AbortController();
    const current=()=>my===revision&&gen===generation;
    if(q.metric_ids?.length===0){host.removeAttribute('aria-busy');host.replaceChildren(el('p','Sélectionnez au moins un indicateur.'));return}
    const loop=()=>run();const delay=setTimeout(()=>{if(current())host.textContent='Calcul en cours…'},500),slow=setTimeout(()=>{if(current())host.textContent='Le calcul prend plus de temps que prévu…'},10000);
    host.setAttribute('aria-busy','true');
    try{
     const result=await api.call('/analytics/query',{...q,local_filters:filtresLocaux,...(cursor?{cursor}:{})},AbortSignal.any([signal,blockCtl.signal]));
     if(!current())return;
     if(result.meta.snapshot_id!==q.snapshot_id||result.meta.block_id!==q.block_id)throw Error('Réponse hors périmètre');
     host.replaceChildren();const opts={id:def.id,singleEstablishment:f.establishment_ids.length===1,grain:q.grain,measure:q.measure,metricLabel:s=>s.label===s.id?labelFor(s.id):s.label,onSort:key=>{q.sort=[{key,direction:q.sort?.[0]?.key===key&&q.sort[0].direction==='asc'?'desc':'asc'}];run()},next:run};
     if (def.id === 'A12') {
      const labels = new Map(catalog.references.establishments.map(e => [e.id, e.label]));
      const requestSignal = AbortSignal.any([signal, blockCtl.signal]);
      opts.memberLabel = id => labels.get(id) ?? id;
      opts.refresh = reload;
      opts.loadMembers = async (metric, point, cursor) => {
       const response = await api.call('/analytics/members', {
        snapshot_id: q.snapshot_id, block_id: 'A12', metric_id: metric,
        grain: q.grain, local_filters: q.local_filters,
        period_start: point.period_start, period_end: point.period_end,
        ...(cursor ? {cursor} : {})
       }, requestSignal);
       if (response.snapshot_id !== q.snapshot_id) throw Error('Liste hors période');
       return response;
      };
     }
     donneesAide=result.data ?? result.version_payloads?.find(v=>v.data)?.data ?? null;
     exempleIndisponible=result.meta.comparison.mode==='incompatible'?result.meta.comparison.message:undefined;
     opts.boutonMode=(titre,screen,data)=>boutonAide(titre,()=>lireAide(screen,data));
     if(result.meta.comparison.mode==='by_version'){for(const v of result.version_payloads||[]){host.append(el('h3',v.version_id));draw(host,v.data,opts);for(const w of v.quality.warnings)host.append(el('small',w))}}
     else if(result.meta.comparison.mode==='incompatible'){host.append(el('p',result.meta.comparison.message||'Versions incompatibles pour cette mesure.'))}
     else draw(host,result.data,opts);
     const warnings=result.meta.quality.warnings.filter(w=>w!==snapshot.selection_coverage_note);
     const qualite=warnings.join(' ');
     if(qualite&&(!['A01','A02','A03'].includes(def.id)||result.meta.quality.status==='unavailable')){
      const detail=el('details',undefined,'details-calcul');
      detail.append(el('summary',result.meta.quality.status==='unavailable'?'Couverture indisponible':'Couverture partielle'),el('p',qualite));host.append(detail);
     }
     if(result.meta.abandonDetails){
      const detail=el('details',undefined,'details-calcul');
      detail.append(el('summary','Invalidations du résultat'),el('p','Simulations clôturées après invalidation du résultat, sans nouveau résultat · '+(result.meta.abandonDetails.afterResultInvalidation.value??'Indisponible')));
      host.append(detail);
     }
    }catch(e){if(!current())return;donneesAide=null;exempleIndisponible='Échec du chargement.';host.replaceChildren(el('p','Échec du chargement.'));const b=el('button',e.status===409?'Actualiser la période':'Réessayer');b.onclick=e.status===409?reload:loop;host.append(b)}
    finally{clearTimeout(delay);clearTimeout(slow);if(current())host.removeAttribute('aria-busy')}
   }
   function actualiserBloc(nouvelleSource){
    if(nouvelleSource){const nouveaux=localControls(cap,q,actualiserBloc);controls.replaceWith(nouveaux);controls=nouveaux}
    run();
   }
   let controls=localControls(cap,q,actualiserBloc);if(controls.children.length)header.append(controls);
   if(def.kind!=='series' && def.id!=='V07')heading.append(boutonAide(title,()=>lireAide()));
   work.push(()=>run())
  }
  // Limiter la concurrence pour garder l’API disponible avec 16 cartes par page.
  async function drain(){while(work.length&&my===revision)await work.shift()()}await Promise.all(Array.from({length:4},drain))
 }catch(e){if(my===revision)$('status').textContent='Impossible de charger la période. Utilisez Actualiser pour réessayer.'}
}
async function open(){
 const session=await api.call('/session');
 if(!session.account.id){try{await api.call('/auth/logout',{})}finally{$('auth-status').textContent='Ce compte ne dispose pas d’un accès actif.'}return}
 signed=true;document.querySelector('.sidebar').hidden=false;$('entry').hidden=true;$('dashboard').hidden=false;$('exit').hidden=false;$('manage').hidden=!session.account.proprietaire;await reload()
}
const nav=document.querySelector('nav');
function actualiserBarreFixe(){
 const shell=$('dashboard'),bar=$('scope');
 const top=getComputedStyle(shell).overflowY==='auto'?shell.getBoundingClientRect().top+shell.clientTop:0;
 bar.classList.toggle('is-docked',bar.getBoundingClientRect().top<=top+.5);
}
document.addEventListener('scroll',actualiserBarreFixe,{capture:true,passive:true});
window.addEventListener('resize',actualiserBarreFixe);
function navState(){for(const b of nav.children){const active=b.dataset.key===page;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}}
for(const b of nav.children)b.onclick=()=>{location.hash='page-'+Object.keys(pages).indexOf(b.dataset.key)};
window.addEventListener('hashchange',()=>{page=pageDuLien();navState();$('dashboard').scrollTop=0;window.scrollTo(0,0);reload()});
$('scope').onsubmit=e=>{e.preventDefault();reload()};
$('reset').onclick=()=>{reset();renderFilters();reload()};
$('live-refresh').onclick=async()=>{const btn=$('live-refresh');btn.disabled=true;try{await reload()}finally{btn.disabled=false}};
$('show-password').onclick=()=>{
 const password=$('password'),show=password.type==='password';password.type=show?'text':'password';
 $('show-password').setAttribute('aria-pressed',String(show));$('show-password').setAttribute('aria-label',show?'Masquer le mot de passe':'Afficher le mot de passe');
};
$('login').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,btn=$('login-submit');btn.disabled=true;
 try{await api.call('/auth/login',{email:form.elements.email.value,password:form.elements.password.value});form.elements.password.value='';await open()}
 catch(err){$('auth-status').textContent=err.status===403?'Ce compte ne dispose pas d’un accès actif.':err.status===429?'Trop de tentatives. Réessayez dans 15 minutes.':err.status===401?'Adresse e-mail ou mot de passe incorrect.':'Connexion impossible. Réessayez.'}
 finally{form.elements.password.value='';form.elements.password.type='password';$('show-password').setAttribute('aria-pressed','false');$('show-password').setAttribute('aria-label','Afficher le mot de passe');btn.disabled=false}};
$('exit').onclick=async()=>{try{await api.call('/auth/logout',{});location.reload()}catch{$('status').textContent='Déconnexion non confirmée. Réessayez.'}};
function theme(value) {
 const dark=value==='dark';document.documentElement.dataset.theme=dark?'dark':'light';
 document.querySelectorAll('[data-theme-choice]').forEach(input=>{input.checked=input.value===value});
 const img=document.querySelector('[data-theme-logo]');img.src=dark?document.querySelector('.login-wrap .brand-dark').src:document.querySelector('.login-wrap .brand-light').src;
}
function readTheme(){try{return localStorage.getItem('dashboard-theme')||'light'}catch{return 'light'}}
theme(readTheme());
document.querySelectorAll('[data-theme-choice]').forEach(input=>input.onchange=()=>{theme(input.value);try{localStorage.setItem('dashboard-theme',input.value)}catch{}});
window.addEventListener('storage',e=>{if(e.key==='dashboard-theme')theme(readTheme())});
const profile=$('profile-layer'),toggle=$('profile-toggle');
function positionProfile(){const rect=toggle.getBoundingClientRect();profile.style.left=Math.max(16,Math.min(rect.left,innerWidth-Math.min(236,innerWidth-32)-16))+'px';profile.style.bottom=Math.max(12,innerHeight-rect.top+10)+'px'}
profile.addEventListener('beforetoggle',e=>{if(e.newState==='open')positionProfile();toggle.setAttribute('aria-expanded',String(e.newState==='open'))});
window.addEventListener('resize',()=>{if(profile.matches(':popover-open'))positionProfile()});
const aide=$('indicator-help');
aide.addEventListener('click',event=>{
 if(event.target!==aide)return;
 const r=aide.getBoundingClientRect();
 if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)aide.close();
});
reset();resetPeriod=periodeDuDashboard($('period-picker'),$('scope'),reload);$('indicator-help').querySelector('button').onclick=()=>$('indicator-help').close();navState();accessTools(api);try{await open()}catch(e){if(![401,403].includes(e.status))$('auth-status').textContent='Le service de connexion est indisponible.'}
