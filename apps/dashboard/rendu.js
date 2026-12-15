import {colors,format} from './client.js';
import {lignesDuTableau, tableaux} from './presentation.js';
import {modes, intentions, ecrans, actions} from './libelles-journal.js';
export function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node}
export function table(head,rows,onSort,sort){
 const wrapper=el('div',undefined,'review-table'),t=el('table'),h=el('thead'),tr=el('tr'),body=el('tbody');
 for(const [label,key] of head){const cell=el('th');if(key&&onSort){const active=sort?.key===key,asc=sort?.direction==='asc';const b=el('button',label+' '+(active?(asc?'↑':'↓'):'↕'));b.type='button';b.dataset.sort=key;if(active)cell.setAttribute('aria-sort',asc?'ascending':'descending');b.onclick=()=>onSort(key);cell.append(b)}else cell.textContent=label;tr.append(cell)}
 h.append(tr);t.append(h,body);
 for(const row of rows){const line=el('tr');for(const text of row){const cell=el('td');cell.append(text instanceof Node?text:document.createTextNode(text));line.append(cell)};body.append(line)}
 if(!rows.length){const line=el('tr'),cell=el('td','Aucune donnée dans le périmètre.');cell.colSpan=head.length;line.append(cell);body.append(line)}
 wrapper.append(t);return wrapper
}
const svg=(tag,attributes)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attributes))n.setAttribute(k,v);return n};
function infobulle(graphique) {
 const panneau = el('div', undefined, 'review-tooltip');
 panneau.hidden = true;
 panneau.id = 'chart-tip-' + crypto.randomUUID();
 panneau.setAttribute('role', 'tooltip');
 graphique.append(panneau);
 let actif;
 function fermer() {
  actif?.removeAttribute('aria-describedby');
  actif = undefined;
  panneau.hidden = true;
 }
 return (point, lignes) => {
  point.setAttribute('aria-label', lignes.join(' · '));
  function ouvrir() {
   fermer();
   actif = point;
   panneau.replaceChildren(...lignes.map((ligne, i) => el(i === 0 ? 'strong' : 'span', ligne)));
   panneau.hidden = false;
   point.setAttribute('aria-describedby', panneau.id);
   const rect = point.getBoundingClientRect();
   panneau.style.left = Math.max(8, Math.min(innerWidth - panneau.offsetWidth - 8, rect.right + 8)) + 'px';
   panneau.style.top = Math.max(8, Math.min(innerHeight - panneau.offsetHeight - 8, rect.top)) + 'px';
  }
  point.addEventListener('pointerenter', ouvrir);
  point.addEventListener('pointerleave', () => { if (actif === point && document.activeElement !== point) fermer(); });
  point.addEventListener('focus', ouvrir);
  point.addEventListener('blur', () => { if (actif === point) fermer(); });
  point.addEventListener('keydown', e => { if (e.key === 'Escape') fermer(); });
 };
}
function formatEtat(cell) {
 if (cell?.status === 'not_calculable' && (cell.denominator === 0 || cell.reason_code === 'zero_denominator')) {
  return 'Non calculable (base nulle)';
 }
 return format(cell);
}
function detailsEtablissements(options) {
 const panel = el('section');
 panel.hidden = true;
 let selection = 0;
 return {
  panel,
  open(trigger, serie, point) {
   const active = ++selection;
   const title = el('h3', serie.label + ' · ' + point.period_start +
    (point.period_end && point.period_end !== point.period_start ? ' au ' + point.period_end : ''));
   const total = point.establishment_count;
   const list = el('ul'), status = el('p'), more = el('button', 'Afficher la suite'), close = el('button', 'Fermer');
   title.tabIndex = -1;
   status.setAttribute('role','status');
   panel.hidden = false;
   panel.replaceChildren(title,status,list,more,close);
   close.onclick = () => {
    ++selection;
    panel.replaceChildren(); panel.hidden = true; trigger.focus();
   };
   const showList = (members, append=false) => {
    if (!append) list.replaceChildren();
    for (const member of members) list.append(el('li',member.label));
    const count = list.children.length;
    status.textContent = total === 1 ? '1 établissement' :
     count === total ? total + ' établissements' : count + ' établissements sur ' + total;
   };
   showList(point.establishment_ids.map(id => ({label: options.memberLabel(id)})));
   more.hidden = true;
   title.focus();
   if (point.members_complete !== false) return;
   async function load(cursor) {
    more.hidden = false; more.disabled = true; more.textContent = 'Chargement…';
    try {
     const next = await options.loadMembers(serie.id, point, cursor);
     if (active !== selection || !panel.isConnected) return;
     showList(next.establishments, Boolean(cursor));
     more.hidden = !next.next_cursor;
     more.textContent = 'Afficher la suite';
     more.onclick = () => load(next.next_cursor);
     if (more.hidden && cursor) close.focus();
    } catch (error) {
     if (active !== selection || !panel.isConnected) return;
     status.textContent = error.status === 409 ? 'La période a expiré.' : 'La liste complète est momentanément indisponible.';
     more.textContent = error.status === 409 ? 'Actualiser la période' : 'Réessayer';
     more.onclick = error.status === 409 ? options.refresh : () => load(cursor);
    } finally { more.disabled = false; }
   }
   load(null);
  }
 };
}
function totalPeriode(s) {
 const metrics=new Map(s.period_metrics.map(m=>[m.key,m.cell]));
 const valeur=key=>{const cell=metrics.get(key);return cell?.status==='available'?format(cell):'—'};
 if(metrics.has('average'))return valeur('average');
 if(metrics.has('seconds')){const seconds=metrics.get('seconds').value;return seconds==null?'—':new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(seconds/60)+' min'}
 if(['ID09','ID10','ID11'].includes(s.id)) {
  const d=metrics.get('denominator')?.value, n=metrics.get('count')?.value;
  const base=d==null?'Base indisponible':valeur('denominator')+(d===1?' fiche affichée':' fiches affichées');
  const rate=d===0?'Non calculable':n==null||d==null?'Taux indisponible':valeur('rate');
  return (n==null||d==null?base:valeur('count')+' sur '+base)+' · '+rate;
 }
 if(/^A0[1-3]$/.test(s.id)&&metrics.get('denominator')?.status!=='available')return valeur('count')+' · total déployé indisponible';
 if(/^A0[1-3]$/.test(s.id))return valeur('count')+' / '+valeur('denominator')+' établissements déployés · '+formatEtat(metrics.get('rate'));
 if(metrics.has('rate')&&s.id!=='S01')return valeur('count')+' · '+valeur('rate');
 return valeur('count');
}
function courbeAbsente(series) {
 const cells=series.flatMap(s=>s.points.map(p=>p.cell));
 if(cells.some(c=>c.reason_code==='reference_missing'))return 'Indisponible sur la période : la base du calcul manque.';
 if(cells.some(c=>c.reason_code==='zero_denominator'))return 'Non calculable sur la période : la base est nulle à chaque intervalle observé.';
 return 'Aucune valeur calculable sur la période.';
}
function trend(series, options) {
 const box=el('div'), dates=[...new Set(series.flatMap(s=>s.points.map(p=>p.period_start)))].sort(options.comparePeriods);
 const expliquer = infobulle(box);
 const values = series.flatMap(s=>s.points.filter(p=>p.cell.status==='available').map(p=>p.cell.value));
 const unit=series.flatMap(s=>s.points).find(p=>p.cell.status==='available')?.cell.unit;
 const peak=values.reduce((max,n)=>Math.max(max,n),0);
 const target=Math.max(1,peak/4),scale=10**Math.floor(Math.log10(target));
 const step=unit==='percent'&&peak<=100?25:[1,2,5,10].find(n=>n*scale>=target)*scale;
 const members=options.loadMembers?detailsEtablissements(options):null;
 const plot=svg('svg',{viewBox:'0 0 960 240',role:'group','aria-label':'Évolution par intervalle',class:'review-line'});
 const x=i=>55+(dates.length===1?430:860*i/Math.max(1,dates.length-1)),y=v=>205-v/(4*step)*181;
 const dateFormat=new Intl.DateTimeFormat('fr-FR',['month','quarter'].includes(options.grain)?{month:'short',year:'numeric',timeZone:'UTC'}:{day:'numeric',month:'short',timeZone:'UTC'});
 const dateLabel=options.periodLabel??(date=>dateFormat.format(new Date(date+'T12:00:00Z')));
 for(let g=0;g<=4;g++){
  const value=g*step,label=svg('text',{x:42,y:y(value)+4,'text-anchor':'end'});
  label.textContent=value+(unit==='percent'?' %':'');
  plot.append(svg('line',{x1:50,y1:y(value),x2:922,y2:y(value),class:'gridline','stroke-dasharray':'3 3'}),label);
 }
 const legend=el('ul',undefined,'review-chart-legend'), nonTraces=el('details');
 nonTraces.append(el('summary','Établissements des intervalles sans valeur calculable'));
 for (const [i,s] of series.entries()) {
  let last=null;
  const name=options.metricLabel?.(s)??s.label;
  const color=colors[((options.colorOffset??0)+i)%colors.length], line=el('li');
  const mark=svg('svg',{width:18,height:8,viewBox:'0 0 18 8','aria-hidden':true});
  mark.append(svg('path',{d:'M0 4H18',stroke:color,'stroke-width':2}));
  line.append(mark,document.createTextNode(name+' '));
  if (s.period_metrics) line.append(el('b',totalPeriode(s)));
  legend.append(line);
  const byDate=new Map(s.points.map(p=>[p.period_start,p]));
  for (const [index,date] of dates.entries()) {
   const p=byDate.get(date), hasMembers=members && p?.establishment_count > 0;
   if (!p || p.cell.status !== 'available') {
    last=null;
    if (hasMembers) {
     const button=el('button',name+' · '+dateLabel(date)+' · '+formatEtat(p.cell));
     button.onclick=()=>members.open(button,s,p);nonTraces.append(button);
    }
    continue;
   }
   const point=[x(index),y(p.cell.value)];
   if(last)plot.append(svg('line',{x1:last[0],y1:last[1],x2:point[0],y2:point[1],stroke:color,'stroke-width':2}));
   const circle=svg('circle',{cx:point[0],cy:point[1],r:hasMembers?6:3.5,class:'review-marker',fill:color,tabindex:0});
   const lignes = options.retention ? [dateLabel(date),format(p.cell)+(options.volume?' retours':'')] : [name, dateLabel(date), format(p.cell)];
   for (const m of p.interval_metrics ?? []) {
    if (m.cell.unit !== p.cell.unit || m.key === 'services' || m.key === 'denominator') {
     lignes.push(m.label + ' · ' + formatEtat(m.cell));
    }
   }
   if (/^A0[1-3]$/.test(s.id) && p.cell.denominator != null) lignes.push(p.cell.numerator + ' / ' + p.cell.denominator + ' établissements déployés');
   if (p.details) lignes.push(...p.details);
   if (hasMembers) {
    const labels=p.establishment_ids.slice(0,5).map(options.memberLabel);
    lignes.push(labels.join(', ')+(p.establishment_count>labels.length?'…':''), 'Afficher les établissements');
    circle.setAttribute('role','button');
    circle.style.cursor='pointer';
    circle.onclick=()=>members.open(circle,s,p);
    circle.onkeydown=e=>{
     if(e.key==='Enter'||e.key===' '){e.preventDefault();members.open(circle,s,p)}
    };
   }
   expliquer(circle, lignes);plot.append(circle);last=point;
  }
 }
 for(const [i,date] of dates.entries()){
  if(i%Math.ceil(dates.length/8)!==0)continue;
  const label=svg('text',{x:x(i),y:226,'text-anchor':'middle'});label.textContent=dateLabel(date);plot.append(label);
 }
 if (values.length) box.append(plot);
 else if (!dates.length) box.append(el('p','Aucune donnée dans le périmètre.'));
 else box.append(el('p',courbeAbsente(series),'review-empty'));
 const totals=el('div',undefined,'review-totals');
 if(!options.retention)totals.append(el('strong','Sur la période'));
 legend.setAttribute('aria-label','Légende des courbes');if(!options.retention){totals.append(legend);box.append(totals)}
 if(nonTraces.children.length>1)box.append(nonTraces);
 if(members)box.append(members.panel);
 return box;
}
function barreDistribution(items) {
 const bar=el('div',undefined,'review-distribution-bar');
 if(!items.some(item=>item.share.status==='available'&&item.share.value>0))return el('p','Aucune simulation dans le périmètre.');
 const expliquer=infobulle(bar);
 for(const [index,item] of items.entries()){
  if(item.share.status!=='available'||item.share.value<=0)continue;
  const segment=el('button',undefined,'review-distribution-segment');segment.append(el('span',format(item.share)));segment.tabIndex=0;
  segment.style.width=item.share.value+'%';segment.style.background=colors[index%colors.length];segment.style.color=index===0||index===3?'#fff':'#161616';
  segment.type='button';
  expliquer(segment,[item.label,format(item.share),format(item.count)+(item.count.value===1?' simulation':' simulations')]);
  bar.append(segment);
 }
 return bar;
}
function comparaisonTransports(host,data,options) {
 const traduit=item=>({...item,label:modes[item.label]??item.label});
 const eligibilite=data.eligibility_items.map(traduit),documents=data.items.map(traduit);
 const titre = (text,screen) => {const title=el('div',undefined,'help-title review-mode-subtitle');title.append(el('h3',text),options.boutonMode(text,screen,data));return title};
 host.append(titre('Éligibilité','R2'),barreDistribution(eligibilite),titre('Prescription','R3'),barreDistribution(documents));
 const prescription=new Map(documents.map(item=>[item.label,item]));
 const valeur=item=>{const span=el('span',undefined,'review-distribution-value');span.append(el('strong',format(item?.count)));if(item?.share.status==='available')span.append(' ',el('small',format(item.share)));return span};
 const rows=eligibilite.map((item,i)=>{const swatch=el('i',undefined,'review-distribution-swatch');swatch.style.background=colors[i%colors.length];return [swatch,item.label,valeur(item),valeur(prescription.get(item.label))]});
 const legend=table([[''],['Type de véhicule'],['Simulations Éligibilité'],['Simulations Prescription']],rows);legend.classList.add('review-mode-legend');host.append(legend);
}
function partDansTableau(cell) {
 const available=cell?.status==='available'||cell?.status==='not_applicable';
 const value=cell?.value??0;
 const share=el('span',available?(cell.value==null?'0 %':format(cell)):'Non calculable','review-share');
 const track=el('span'),fill=el('i');track.setAttribute('aria-hidden','true');
 fill.style.width=Math.max(0,Math.min(100,value))+'%';track.append(fill);share.append(track);return share;
}
function summary(host,metrics=[]){for(const m of metrics)host.append(el('small',m.label+' · '+format(m.cell)+' '))}
export function draw(host,data,options={}) {
 if(!data){host.append(el('p','Indisponible'));return}
 if(options.id==='V07'&&data.eligibility_items){comparaisonTransports(host,data,options);return}
 if(data.kind==='kpi'){
  carteIndicateur(host,data.metrics,options.id);
 }else if(data.kind==='table'){
  const focus=options.id==='A16';
  const noms=tableaux[options.id]?.[1]??{};
  const colonnes=focus?data.columns.filter(c=>c.type==='dimension'||['r2','favorable','non'].includes(c.key)):data.columns;
  const lignes=lignesDuTableau(options.id,data.rows);
  const cellules=lignes.map(row=>{
   const dims=new Map(row.dimensions.map(d=>[d.key,d.label]));
   const mesures=new Map(row.metrics.map(m=>[m.key,m.cell]));
   return colonnes.map(c=>{
    if(dims.has(c.key)){
     const label=dims.get(c.key);
     return c.key==='mode'?(modes[label]??label):c.key==='screen'?(ecrans[label]??label):label;
    }
    const valeur=mesures.get(c.key);
    if(c.key==='share'||(c.key==='rate'&&['A09','A11','K09'].includes(options.id)))return partDansTableau(valeur);
    if((options.id==='V08'||options.id==='V09') && valeur?.status==='not_applicable')return '0';
    if(focus && ['favorable','non'].includes(c.key)){
     const groupe=el('div',undefined,'review-count-share');
     groupe.style.setProperty('--share-color',colors[c.key==='favorable'?0:1]);
     groupe.append(el('strong',format(valeur)),partDansTableau(mesures.get(c.key+'_rate')));
     return groupe;
    }
    return valeur?format(valeur):'Indisponible';
   });
  });
  const entetes=colonnes.map(c=>[options.id==='P09'?c.label:noms[c.key]||c.label,c.sortable?c.key:null]);
  host.append(table(entetes,cellules,options.onSort,options.sort));
 }else if(data.kind==='series'){
  const groups=Map.groupBy?Map.groupBy(data.series,s=>s.points[0]?.cell.unit):data.series.reduce((map,s)=>{const u=s.points[0]?.cell.unit;map.set(u,[...(map.get(u)||[]),s]);return map},new Map());
  if(!groups.size)host.append(el('p','Aucune série disponible.'));
  let offset=0;for(const series of groups.values()){host.append(trend(series,{...options,colorOffset:offset}));offset+=series.length}

 }else if(data.kind==='stack'||data.kind==='donut'){
  repartition(host,data,options.id);
 }else if(data.kind==='funnel'){
  host.append(entonnoir(data.stages));
 }else if(data.kind==='retention'){
  if(data.history_start)host.append(el('p','Première action observée depuis le '+new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeZone:'UTC'}).format(new Date(data.history_start))+'.','kpi-note'));
  const volume=options.singleEstablishment||options.measure==='count';
  if(volume)host.append(el('p','Occurrences après la première action, y compris dans la période de départ.','kpi-note'));
  if(!data.points.length){host.append(el('p','Aucun premier événement observé dans la période pour ces filtres.','review-empty'));return}
  const unit=volume?'Nombre de retours':'Rétention';
  const cohort=data.summary.find(m=>m.key==='cohort').cell.value;
  const points=data.points.map(point=>{
   const observables=point.observable_establishments;
   const details=[point.offset===0?cohort+' établissements au départ':format(point.returned_establishments)+' / '+format(observables)+' établissements observables',
    format(point.repeat_actions)+' occurrences après la première'];
   if(observables.value<cohort)details.push((cohort-observables.value)+' établissements sans recul suffisant');
   return {period_start:point.offset,details,cell:point.complete_interval?(volume?point.repeat_actions:point.retention):{status:'not_calculable'}};
  });
  const prefix={day:'J',week:'S',month:'M',quarter:'T'}[options.grain]??'J';
  host.append(trend([{id:'A10',label:unit,points}],{
    retention:true,volume,comparePeriods:(left,right)=>left-right,periodLabel:offset=>prefix+'+'+offset
  }));
  const last=data.points.at(-1), totals=el('div',undefined,'review-totals');
  const missing=last.complete_interval?'':' · '+prefix+'+'+last.offset+' non observable';
  const coverage=data.points.some(p=>p.observable_establishments.value<cohort)?' · Les établissements sans recul suffisant sont écartés du calcul à l’intervalle concerné.':'';
  totals.append(el('strong',cohort+(cohort===1?' établissement':' établissements')+' au départ'),el('span',actions[data.action]+missing+coverage));host.append(totals);

 }
 if(data.summary?.length && !['series','retention','donut'].includes(data.kind) && !['P09','K10','K11'].includes(options.id)){
  const detail=el('details',undefined,'details-calcul');
  detail.append(el('summary',data.kind==='series'?'Totaux de la période':'Détail du calcul'));
  summary(detail,data.summary);host.append(detail);
 }
}

function repartition(host,data,id) {
 const donut=data.kind==='donut', compact=id==='K10';
 const list=el('ul',undefined,'review-breakdown'+(donut||compact?'':' review-distribution-legend'));
 const segments=[], thinBar=el('div',undefined,'review-stack');
 let sum=0,total=0;
 for(const [index,item] of data.items.entries()) {
  const color=colors[index%colors.length],part=item.share.value??0;
  if(item.count.status==='available')total+=item.count.value;
  const row=el('li'),label=el('span',undefined,'review-distribution-category'),swatch=el('i',undefined,'review-distribution-swatch');
  swatch.style.background=color;label.append(swatch,document.createTextNode(id==='K08'?intentions[item.label]??item.label:item.label));
  const value=el('span',undefined,'review-distribution-value');
  if(donut||compact){
   const part=item.share.status==='not_calculable'?'—':formatEtat(item.share);
   value.append(el('strong',format(item.count)+' · '+part));
  }
  else {value.append(el('strong',format(item.count)));if(item.share.status==='available')value.append(' ',el('small',format(item.share)))}
  row.append(label,value);list.append(row);
  if(part>0) {segments.push(color+' '+sum+'% '+(sum+part)+'%');sum+=part;const segment=el('span');segment.style.background=color;segment.style.width=part+'%';thinBar.append(segment)}
 }
 if(donut) {
  const circle=el('div',undefined,'review-donut'), center=el('div');
  center.append(el('strong',String(total)),el('small',id==='K08'?'simulations':'établissements'));
  circle.style.background=segments.length?'conic-gradient('+segments.join(',')+')':'var(--surface-raised)';circle.append(center);host.append(circle);
 } else host.append(compact?thinBar:barreDistribution(data.items));
 host.append(list);
}

function carteIndicateur(host, metrics, id) {
 const byKey = new Map(metrics.map(m => [m.key, m.cell]));
 const count=byKey.get('count') ?? metrics[0]?.cell, base=byKey.get('denominator'), rate=byKey.get('rate');
 const compact = cell => format(cell);
 const n = compact(count), d = compact(base), pct = compact(rate);
 let main=compact(metrics[0]?.cell), note;
 if (id === 'S01') {
  const services=byKey.get('services');
  if(services?.status==='available')note=services.value===1?'1 service a initié une simulation':compact(services)+' services ont initié une simulation';
 } else if (['S08','S03'].includes(id)) {
  note=formatEtat(rate)+' des simulations initiées';
 } else if (['ID09','ID10','ID11'].includes(id)) {
  host.append(el('div','Impression ou téléchargement demandé','kpi-note'));
  note=n+' sur '+d+(base?.value===1?' fiche affichée':' fiches affichées')+' · '+pct;
 } else if (/^ID0[1-4]$/.test(id)) {
  main=pct; note=n+' simulations avec demande / '+d+' exposées';
 } else if (/^P0[1-6]$|^K0[14567]$/.test(id)) {
  main=pct;note=n+' / '+d+' observations de référence';
 } else if (id==='K02'||id==='K03') {
  const seconds=byKey.get('seconds');
  if(seconds?.status==='available')main=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(seconds.value/60)+' min';
  note=d+' durées exploitables';
 } else if (/^A0[1-3]$/.test(id) && base?.status==='unavailable') {
  note='Établissements observés · total déployé indisponible';
 } else if (/^A0[1-3]$/.test(id)) {
  note=n+' / '+d+' établissements déployés · '+formatEtat(rate);
 } else if (id==='A04'||id==='A13') {
  note=n+' / '+d+(id==='A04'?' établissements':' résultats R2')+' · '+pct;
 } else if (/^A0[5-7]$/.test(id)) {
  note=n+' / '+d+' établissements actifs';
 }
 host.append(el('div',main,'kpi-value'));
 if(note)host.append(el('div',note,'kpi-note'));
}

function entonnoir(stages) {
 const scroll=el('div',undefined,'review-funnel-scroll'), graph=el('div',undefined,'review-funnel');
 const scale=el('div',undefined,'funnel-scale'), columns=el('div',undefined,'funnel-columns');
 columns.style.setProperty('--bars',String(stages.length));
 for(const tick of [100,75,50,25,0])scale.append(el('span',tick+' %'));
 graph.append(scale,columns);scroll.append(graph);const expliquer=infobulle(scroll);
 for(const stage of stages){
  const column=el('div',undefined,'funnel-col'),track=el('div',undefined,'funnel-track');
  for(const [cell,count,previous,cls,label] of [
    [stage.loss_from_baseline,stage.lost_from_previous,stage.loss_from_previous,'funnel-loss','Passage non observé'],
    [stage.from_baseline,stage.reached,stage.from_previous,'funnel-full','Conversion']
  ]){
   if(cell.status!=='available'||!cell.value)continue;
   const bar=el('button',undefined,cls);bar.type='button';bar.style.height=cell.value+'%';
   const highlight=()=>{graph.dataset.hover=cls==='funnel-loss'?'loss':'full';column.dataset.active='true'};
   const clear=()=>{delete graph.dataset.hover;delete column.dataset.active};
   bar.addEventListener('pointerenter',highlight);bar.addEventListener('focus',highlight);
   bar.addEventListener('pointerleave',clear);bar.addEventListener('blur',clear);bar.addEventListener('keydown',e=>{if(e.key==='Escape')clear()});
   if(cls==='funnel-loss')bar.style.bottom=(stage.from_baseline.value??0)+'%';
   const lignes=['Cohorte filtrée',stage.label,format(cell)+' · '+label,format(count)+' / '+format(stages[0].reached)+' simulations'+(cls==='funnel-loss'?' sans passage observé':'')];
   if(previous.status!=='not_applicable')lignes.push(formatEtat(previous)+' depuis l’étape précédente');
   expliquer(bar,lignes);
   bar.setAttribute('aria-label',stage.label+' · '+label);
   track.append(bar);
  }
  const badge=el('span',undefined,'funnel-badge');badge.style.bottom=(stage.from_baseline.value??0)+'%';
  badge.append(el('b',formatEtat(stage.from_baseline)),document.createTextNode(formatEtat(stage.reached)));
  track.append(badge);column.append(track,el('div',stage.label,'funnel-label'));columns.append(column);
 }
 const legend=el('div',undefined,'funnel-legend');legend.append(el('span','● Étape atteinte'),el('span','▨ Passage non observé'));const result=document.createDocumentFragment();result.append(scroll,legend);
 return result;
}
