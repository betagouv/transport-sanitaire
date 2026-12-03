import {blocsDePage,cartesSimulations} from './presentation.js';
import {periodeDuDashboard} from './calendrier.js';
import {apiClient,lastSeven} from './client.js';
import measures from './mesures.json';
import {accessTools} from './comptes.js';
import {el,draw} from './rendu.js';
const $=id=>document.getElementById(id);
const pages={simulations:'Simulations',issues_documents:'Issues et documents',vehicles:'Véhicules',establishments:'Activité établissements',product_kpis:'Produit · KPIs',product_paths:'Produit · Parcours'};

const descriptions=['Suivez les simulations initiées, les résultats obtenus et les abandons.','Analysez les résultats d’éligibilité, les documents préparés et leur usage.','Explorez les modes de transport associés aux résultats et aux documents.','Mesurez l’adoption et l’usage par établissement et par service.','Suivez les performances et les interactions dans le simulateur.','Repérez les étapes et les questions où les parcours s’arrêtent.'];
let resetPeriod;
let page=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'simulations',revision=0,abort=new AbortController(),catalog,filters={},signed=false;
const api=apiClient(status=>{signed=false;revision++;abort.abort();$('dashboard').hidden=true;document.querySelector('nav').hidden=true;$('exit').hidden=true;$('manage').hidden=true;$('accounts').close();$('indicator-help').close();$('account-body').replaceChildren();catalog=undefined;$('blocks').replaceChildren();$('entry').hidden=false;$('auth-status').textContent=status===403?'Ce compte ne dispose pas d’un accès actif.':'Connectez-vous pour accéder au dashboard.'});
function reset(){const [a,b]=lastSeven();$('scope').elements.from.value=a;$('scope').elements.to.value=b;filters={establishment_ids:[],service_ids:[],version_ids:[]};resetPeriod?.()}
function select(label,options,value,fn){
 const l=el('label',label),s=el('select');for(const [id,name] of options){const o=el('option',name);o.value=id;s.append(o)}s.value=value;s.onchange=()=>fn(s.value);l.append(s);return l
}
function picker(label,options,selected,change){
 const group=el('details',undefined,'pick'),summary=el('summary'),list=el('div',undefined,'choices');group.append(summary,list);
 const caption=()=>summary.textContent=label+' · '+(selected.length?selected.length:label==='Indicateur'?'Aucun':'Tous');caption();
 for(const r of options){const line=el('label'),check=el('input');check.type='checkbox';check.checked=selected.includes(r.id);check.onchange=()=>{selected=check.checked?[...selected,r.id]:selected.filter(k=>k!==r.id);caption();change(selected)};line.append(check,document.createTextNode(r.label));list.append(line)}return group
}
function renderFilters(){
 const area=$('dimensions');area.replaceChildren();
 for(const [key,dim,name] of [['establishment_ids','establishments','Établissement'],['service_ids','services','Service'],['version_ids','versions','Version']]){
  const options=catalog.references[dim].filter(r=>key!=='service_ids'||!filters.establishment_ids.length||filters.establishment_ids.includes(r.parent_id));
  area.append(picker(name,options,filters[key],ids=>{filters[key]=ids;if(key==='establishment_ids'){filters.service_ids=filters.service_ids.filter(id=>catalog.references.services.some(s=>s.id===id&&(!ids.length||ids.includes(s.parent_id))));renderFilters()}}))
 }
 if(['product_kpis','product_paths'].includes(page))area.append(select('Intention',[['all','Les deux parcours'],['eligibility','Vérifier une éligibilité'],['eligibility_document','Vérifier et prescrire'],['unknown','Non renseigné']],filters.intention||'all',v=>filters.intention=v))
}
function labelFor(id){if(cartesSimulations.has(id))return cartesSimulations.get(id);const r=measures.find(m=>m.id===id);return r?r.title+(['ID09','ID10','ID11'].includes(id)?' · Impression ou téléchargement demandé':''):id}
function localControls(cap,q,change){
 const area=el('div',undefined,'local');
 if(cap.kind==='series'&&cap.metric_ids.length){
  const opts=cap.metric_ids.map(id=>({id,label:labelFor(id)}));const init=cap.block_id==='S_TIME'?['S01','S03','S02'].filter(k=>cap.metric_ids.includes(k)):[cap.metric_ids[0]];
  q.metric_ids=init;area.append(picker('Indicateur',opts,init,a=>{q.metric_ids=a;change()}))
 }
 const grains={day:'Jour',week:'Semaine',month:'Mois',quarter:'Trimestre'},units={count:'Nombre',percent:'Pourcentage',seconds:'Secondes',per_establishment:'Par établissement',pt:'Points'};
 for(const [field,values,names,label] of [['grain',cap.grains,grains,'Granularité'],['measure',cap.measures,units,'Mesure']]){
  if(!values.length||!['series','retention'].includes(cap.kind))continue;const initial=cap.kind==='retention'?(field==='grain'?'week':'percent'):values[0];q[field]=values.includes(initial)?initial:values[0];area.append(select(label,values.map(v=>[v,names[v]||v]),q[field],v=>{q[field]=v;change()}))
 }
 const lists={issue_ids:['issues','Issues'],reason_ids:['reasons','Motifs'],document_ids:['documents','Documents'],transport_mode_ids:['transport_modes','Modes de transport']};
 const enums={phase:{all:'Toutes les parties',P0:'P0',P1:'P1',P2:'P2',P3:'P3'},intention:{all:'Les deux parcours',eligibility:'Vérifier une éligibilité',eligibility_document:'Vérifier et prescrire',unknown:'Non renseigné'},retention_action:{p0_viewed:'P0',p1_started:'P1',r2_viewed:'R2',r3_viewed:'R3'},group_by_service:{true:'Afficher la colonne Service',false:'Regrouper par établissement'},top:{10:'Top 10',20:'Top 20',30:'Top 30',40:'Top 40',all:'Toutes'},font_size_class:{all:'Toutes les tailles',gte_9:'9 pt ou plus',gte_8_lt_9:'8 à moins de 9 pt',gte_7_lt_8:'7 à moins de 8 pt',lt_7:'Moins de 7 pt'},transport_source:{R2:'Éligibilité',R3:'Prescription'}};
 const names={phase:'Partie',intention:'Intention',retention_action:'Action',group_by_service:'Service',top:'Affichage',font_size_class:'Taille',transport_source:'Source'};
 for(const key of cap.local_filter_keys){
  const save=v=>{if(v===undefined)delete q.local_filters[key];else q.local_filters[key]=v;change()};
  if(lists[key]){const [d,l]=lists[key];area.append(picker(l,catalog.references[d],[],save))}
  else if(enums[key]){const entries=Object.entries(enums[key]);if(key==='top')q.local_filters.top=10;
   area.append(select(names[key],entries,entries[0][0],v=>save(key==='group_by_service'?v==='true':key==='top'?(v==='all'?undefined:Number(v)):v)))}
  else if(key==='start_stage_id')area.append(select('Étape atteinte',[['','Toutes les simulations'],...catalog.references.milestones.filter(m=>m.block_id===cap.block_id).map(m=>[m.id,m.label])],'',v=>save(v||undefined)));
  else if(key==='threshold'){const l=el('label','Seuil'),x=el('input');x.type='number';x.min=1;x.value=1;x.onchange=()=>{if(x.checkValidity())save(Number(x.value))};l.append(x);area.append(l)}
 }
 return area
}
async function reload(){
 if(!signed)return;const my=++revision;abort.abort();abort=new AbortController();const signal=abort.signal;
 $('title').textContent=pages[page];$('subtitle').textContent=descriptions[Object.keys(pages).indexOf(page)];$('blocks').replaceChildren();$('status').textContent='Chargement de la période…';
 try{catalog=await api.call('/analytics/catalog',undefined,signal);if(my!==revision)return;renderFilters()}catch{if(my===revision)$('status').textContent='Données indisponibles. Utilisez Appliquer pour réessayer.';return}
 const f={...filters};if(!['product_kpis','product_paths'].includes(page))delete f.intention;
 const period={from:$('scope').elements.from.value,to:$('scope').elements.to.value,timezone:'Europe/Paris'};
 if(period.from>period.to){$('status').textContent='La date de fin doit suivre la date de début.';return}
 try{
  const snapshot=await api.call('/analytics/snapshots',{page,period,filters:f},signal);if(my!==revision)return;
  $('status').textContent='Données arrêtées au '+new Date(snapshot.data_watermark).toLocaleString('fr-FR',{timeZone:'Europe/Paris'});
  const defs=blocsDePage(page,measures);let work=[];
  for(const def of defs){
   const cap=catalog.blocks.find(b=>b.block_id===def.id),card=el('article',undefined,def.kind==='kpi'?'':'wide'),host=el('div');card.dataset.indicateur=def.id;const title=def.id==='V07'?'Répartition globale des modes de transport par type de page de résultat':cartesSimulations.get(def.id)??def.title;card.append(el('h2',title));$('blocks').append(card);
   if(!cap){card.append(el('p','Indisponible · mesure absente du catalogue de cette API.'));continue}
   const q={snapshot_id:snapshot.snapshot_id,block_id:def.id,local_filters:{}};let generation=0,blockCtl;
   async function run(cursor){
    if(my!==revision)return;
    const gen=++generation;blockCtl?.abort();blockCtl=new AbortController();
    const current=()=>my===revision&&gen===generation;
    if(q.metric_ids?.length===0){host.removeAttribute('aria-busy');host.replaceChildren(el('p','Sélectionnez au moins un indicateur.'));return}
    const loop=()=>run();const delay=setTimeout(()=>{if(current())host.textContent='Calcul en cours…'},500),slow=setTimeout(()=>{if(current())host.textContent='Le calcul prend plus de temps que prévu…'},10000);
    host.setAttribute('aria-busy','true');
    try{
     const result=await api.call('/analytics/query',{...q,...(cursor?{cursor}:{})},AbortSignal.any([signal,blockCtl.signal]));
     if(!current())return;
     if(result.meta.snapshot_id!==q.snapshot_id||result.meta.block_id!==q.block_id)throw Error('Réponse hors périmètre');
     host.replaceChildren();const opts={id:def.id,grain:q.grain,measure:q.measure,metricLabel:s=>s.label===s.id?labelFor(s.id):s.label,onSort:key=>{q.sort=[{key,direction:q.sort?.[0]?.key===key&&q.sort[0].direction==='asc'?'desc':'asc'}];run()},next:run};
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
     if(result.meta.comparison.mode==='by_version'){for(const v of result.version_payloads||[]){host.append(el('h3',v.version_id));draw(host,v.data,opts);for(const w of v.quality.warnings)host.append(el('small',w))}}
     else if(result.meta.comparison.mode==='incompatible'){host.append(el('p',result.meta.comparison.message||'Versions incompatibles pour cette mesure.'))}
     else draw(host,result.data,opts);
     if(result.meta.quality.status!=='complete')host.append(el('p',result.meta.quality.status==='unavailable'?'Couverture indisponible':'Couverture partielle','notice'));
     for(const w of result.meta.quality.warnings)host.append(el('small',w));
     if(result.meta.abandonDetails){const c=result.meta.abandonDetails.afterResultInvalidation;card.dataset.invalidations=c.value??'Indisponible'}
    }catch(e){if(!current())return;host.replaceChildren(el('p','Échec du chargement.'));const b=el('button',e.status===409?'Actualiser la période':'Réessayer');b.onclick=e.status===409?reload:loop;host.append(b)}
    finally{clearTimeout(delay);clearTimeout(slow);if(current())host.removeAttribute('aria-busy')}
   }
   card.append(localControls(cap,q,()=>run()),host);
   if(def.kind!=='series'){
    const help=el('button','i','indicator-info');
    help.type='button'; help.setAttribute('aria-label','Comprendre '+title);
    help.setAttribute('aria-haspopup','dialog'); help.title='Comprendre cet indicateur';
    help.onclick=()=>{$('help-title').textContent=title;$('help-definition').textContent=def.id==='V07'?'Répartition des modes parmi les résultats R2 éligibles et parmi les documents R3 en vigueur.':def.definition;$('help-base').textContent=def.id==='V07'?'Chaque barre utilise sa propre base, après exclusion des modes sans objet.':def.base;const detail=$('help-invalidations');detail.hidden=card.dataset.invalidations===undefined;detail.textContent=detail.hidden?'':'Simulations clôturées après invalidation du résultat, sans nouveau résultat · '+card.dataset.invalidations;$('indicator-help').showModal()};
    card.querySelector('h2').append(help);
   }
   work.push(()=>run())
  }
  // Limiter la concurrence pour garder l’API disponible avec 16 cartes par page.
  async function drain(){while(work.length&&my===revision)await work.shift()()}await Promise.all(Array.from({length:4},drain))
 }catch(e){if(my===revision)$('status').textContent='Impossible de charger la période. Utilisez Appliquer pour réessayer.'}
}
async function open(){
 const session=await api.call('/session');
 if(!session.account.id){try{await api.call('/auth/logout',{})}finally{$('auth-status').textContent='Ce compte ne dispose pas d’un accès actif.'}return}
 signed=true;document.querySelector('nav').hidden=false;$('entry').hidden=true;$('dashboard').hidden=false;$('exit').hidden=false;$('manage').hidden=!session.account.proprietaire;await reload()
}
const nav=document.querySelector('nav');function navState(){for(const b of nav.children){if(b.dataset.key===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}}
for(const [key,title] of Object.entries(pages)){const b=el('button',title);b.dataset.key=key;b.onclick=()=>location.hash=key;nav.append(b)}
window.addEventListener('hashchange',()=>{page=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'simulations';navState();reload()});
$('scope').onsubmit=e=>{e.preventDefault();reload()};$('reset').onclick=()=>{reset();reload()};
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
  document.documentElement.dataset.appearance=value;
  $('theme').textContent=value==='dark'?'Apparence claire':'Apparence sombre';
}
function readTheme(){try{return localStorage.getItem('dashboard-theme')||'light'}catch{return 'light'}}
theme(readTheme());
$('theme').onclick=()=>{const v=document.documentElement.dataset.appearance==='dark'?'light':'dark';theme(v);try{localStorage.setItem('dashboard-theme',v)}catch{}};
window.addEventListener('storage',e=>{if(e.key==='dashboard-theme')theme(readTheme())});
reset();resetPeriod=periodeDuDashboard($('period-picker'),$('scope'),reload);$('indicator-help').querySelector('button').onclick=()=>$('indicator-help').close();navState();accessTools(api);try{await open()}catch(e){if(![401,403].includes(e.status))$('auth-status').textContent='Le service de connexion est indisponible.'}
