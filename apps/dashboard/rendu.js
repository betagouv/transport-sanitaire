import {colors,format} from './client.js';
export function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node}
export function table(head,rows,onSort){
 const wrapper=el('div',undefined,'scroll'),t=el('table'),h=el('thead'),tr=el('tr'),body=el('tbody');
 for(const [label,key] of head){const cell=el('th');if(key&&onSort){const b=el('button',label);b.onclick=()=>onSort(key);cell.append(b)}else cell.textContent=label;tr.append(cell)}
 h.append(tr);t.append(h,body);
 for(const row of rows){const line=el('tr');for(const text of row)line.append(el('td',text));body.append(line)}
 wrapper.append(t);return wrapper
}
const svg=(tag,attributes)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attributes))n.setAttribute(k,v);return n};
function infobulle(graphique) {
 const panneau = el('div', undefined, 'chart-tooltip');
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
function trend(series, options) {
 const box=el('div'), dates=[...new Set(series.flatMap(s=>s.points.map(p=>p.period_start)))].sort(options.comparePeriods);
 const expliquer = infobulle(box);
 const values = series.flatMap(s=>s.points.filter(p=>p.cell.status==='available').map(p=>p.cell.value));
 const unit=series.flatMap(s=>s.points).find(p=>p.cell.status==='available')?.cell.unit;
 const peak=values.reduce((max,n)=>Math.max(max,n),0);
 const target=Math.max(1,peak/4),scale=10**Math.floor(Math.log10(target));
 const step=unit==='percent'&&peak<=100?25:[1,2,5,10].find(n=>n*scale>=target)*scale;
 const members=options.loadMembers?detailsEtablissements(options):null;
 const plot=svg('svg',{viewBox:'0 0 960 240',role:'group','aria-label':'Évolution par intervalle',class:'plot'});
 const x=i=>55+(dates.length===1?430:860*i/Math.max(1,dates.length-1)),y=v=>205-v/(4*step)*181;
 const dateFormat=new Intl.DateTimeFormat('fr-FR',['month','quarter'].includes(options.grain)?{month:'short',year:'numeric',timeZone:'UTC'}:{day:'numeric',month:'short',timeZone:'UTC'});
 const dateLabel=options.periodLabel??(date=>dateFormat.format(new Date(date+'T12:00:00Z')));
 for(let g=0;g<=4;g++){
  const value=g*step,label=svg('text',{x:42,y:y(value)+4,'text-anchor':'end'});
  label.textContent=value+(unit==='percent'?' %':'');
  plot.append(svg('line',{x1:50,y1:y(value),x2:922,y2:y(value),class:'gridline','stroke-dasharray':'3 3'}),label);
 }
 const legend=el('div',undefined,'legend'), nonTraces=el('details');
 nonTraces.append(el('summary','Établissements des intervalles sans valeur calculable'));
 for (const [i,s] of series.entries()) {
  let last=null;
  const name=options.metricLabel?.(s)??s.label;
  const color=colors[i%colors.length], line=el('span'), dot=el('i',undefined,'dot');
  dot.style.background=color;
  const states = s.points.some(p=>p.cell.status==='available') ? [] :
   [...new Set(s.points.map(p=>formatEtat(p.cell)))];
  line.append(dot,document.createTextNode(name + (states.length ? ' · ' + states.join(' / ') : '')));
  if (s.period_metrics) {
   const metrics=s.period_metrics.filter(m=>['count','rate'].includes(m.key));
   if(metrics.length)line.append(el('b',' '+metrics.map(m=>formatEtat(m.cell)).join(' · ')));
  }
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
   const circle=svg('circle',{cx:point[0],cy:point[1],r:hasMembers?6:3.5,fill:color,tabindex:0});
   const lignes = [name, dateLabel(date), format(p.cell)];
   for (const m of p.interval_metrics ?? []) {
    if (m.cell.unit !== p.cell.unit || m.key === 'services' || m.key === 'denominator') {
     lignes.push(m.label + ' · ' + formatEtat(m.cell));
    }
   }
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
 if(series.some(s=>s.period_metrics))box.append(el('strong','Sur la période','legend-heading'));
 box.append(legend);
 if(nonTraces.children.length>1)box.append(nonTraces);
 if(members)box.append(members.panel);
 return box;
}
function barreDistribution(items) {
 const bar=el('div',undefined,'stack');
 for(const [index,item] of items.entries()){
  if(item.share.status!=='available'||item.share.value<=0)continue;
  const segment=el('span',format(item.share));segment.tabIndex=0;
  segment.style.width=item.share.value+'%';segment.style.background=colors[index%colors.length];
  segment.title=item.label+' · '+format(item.count)+' · '+format(item.share);
  segment.setAttribute('aria-label',segment.title);bar.append(segment);
 }
 return bar.childElementCount?bar:el('p','Aucune simulation dans le périmètre.');
}
function comparaisonTransports(host,data) {
 const eligibilite=data.eligibility_items;
 host.append(el('h3','Éligibilité'),barreDistribution(eligibilite),el('h3','Prescription'),barreDistribution(data.items));
 const prescription=new Map(data.items.map(item=>[item.label,item]));
 const valeur=item=>item?format(item.count)+' · '+formatEtat(item.share):'Indisponible';
 host.append(table([['Type de véhicule'],['Simulations Éligibilité'],['Simulations Prescription']],
   eligibilite.map(item=>[item.label,valeur(item),valeur(prescription.get(item.label))])));
}
function summary(host,metrics=[]){for(const m of metrics)host.append(el('small',m.label+' · '+format(m.cell)+' '))}
export function draw(host,data,options={}) {
 if(!data){host.append(el('p','Indisponible'));return}
 if(data.kind==='kpi'){
  const [main,...more]=data.metrics;
  host.append(el('strong',format(main?.cell),'primary'));
  if(options.id?.startsWith('ID')&&['ID09','ID10','ID11'].includes(options.id))host.append(el('small','Impression ou téléchargement demandé'));
  if(['S02','S03'].includes(options.id)){
   const rate=more.find(m=>m.key==='rate');
   if(rate)host.append(el('p',formatEtat(rate.cell)+' des simulations initiées'));
  }else if(options.id==='S01'){
   const services=more.find(m=>m.key==='services')?.cell;
   if(services?.status==='available')host.append(el('p',services.value===1?'1 service a initié une simulation':format(services)+' services ont initié une simulation'));
  }else if(more.length){const p=el('p');summary(p,more);host.append(p)}
 }else if(data.kind==='table'){
  host.append(table(data.columns.map(c=>[c.label,c.sortable?c.key:null]),data.rows.map(row=>{
   const d=new Map(row.dimensions.map(d=>[d.key,d.label])),m=new Map(row.metrics.map(m=>[m.key,format(m.cell)]));
   return data.columns.map(c=>d.get(c.key)??m.get(c.key)??'Indisponible')}),options.onSort));
  if(data.next_cursor&&options.next){const next=el('button','Page suivante');next.onclick=()=>options.next(data.next_cursor);host.append(next)}
 }else if(data.kind==='series'){
  const groups=Map.groupBy?Map.groupBy(data.series,s=>s.points[0]?.cell.unit):data.series.reduce((map,s)=>{const u=s.points[0]?.cell.unit;map.set(u,[...(map.get(u)||[]),s]);return map},new Map());
  if(!groups.size)host.append(el('p','Aucune série disponible.'));
  for(const series of groups.values())host.append(trend(series,options));
 }else if(options.id==='V07'&&data.eligibility_items){
  comparaisonTransports(host,data);
 }else if(data.kind==='stack'||data.kind==='donut'){
  const bar=el('div',undefined,'stack');let sum=0;const pieces=[];
  data.items.forEach((v,i)=>{if(v.share.status!=='available')return;const color=colors[i%colors.length],p=el('span',format(v.share));p.style.width=v.share.value+'%';p.style.background=color;p.title=v.label+' · '+format(v.count);bar.append(p);pieces.push(color+' '+sum+'% '+(sum+v.share.value)+'%');sum+=v.share.value});
  if(data.kind==='donut'&&pieces.length){const d=el('div');Object.assign(d.style,{width:'110px',height:'110px',borderRadius:'50%',background:'conic-gradient('+pieces.join(',')+')',maskImage:'radial-gradient(circle, transparent 46%, black 47%)'});host.append(d)}else host.append(bar);
  host.append(table([['Catégorie'],['Nombre'],['Part']],data.items.map(v=>[v.label,format(v.count),format(v.share)])));
 }else if(data.kind==='funnel'){
  const bars=el('div');bars.style.cssText='display:flex;gap:6px;align-items:end;min-height:180px;overflow:auto;padding-top:22px';
  for(const stage of data.stages){const col=el('div');col.style.cssText='flex:1;min-width:70px;text-align:center';const loss=el('div'),solid=el('div',format(stage.from_baseline)+' · '+format(stage.reached));loss.style.cssText='background:repeating-linear-gradient(135deg,#a2b7ff 0 3px,#e4eaff 3px 7px);height:'+((stage.loss_from_baseline.value||0)*1.3)+'px';loss.title='Déperdition · '+format(stage.lost_from_previous)+' · '+format(stage.loss_from_previous)+' de l’étape précédente';solid.style.cssText='color:white;background:#2652f2;min-height:24px;height:'+((stage.from_baseline.value||0)*1.3)+'px';solid.title='Passage depuis l’étape précédente · '+format(stage.from_previous);col.append(loss,solid,el('small',stage.label));bars.append(col)}host.append(bars)
 }else if(data.kind==='retention'){
  const volume=data.mode==='volume'||options.measure==='count';
  const unit=volume?'Nombre de retours':'Rétention';
  const points=data.points.map(point=>({
   period_start:point.offset,
   details:[format(point.returned_establishments)+' / '+format(point.observable_establishments)+' établissements observables',
    format(point.repeat_actions)+' occurrences après la première'],
   cell:point.complete_interval?(volume?point.repeat_actions:point.retention):{status:'not_calculable'}
  }));
  const prefix={day:'J',week:'S',month:'M',quarter:'T'}[options.grain]??'J';
  host.append(trend([{id:'A10',label:unit,points}],{
    comparePeriods:(left,right)=>left-right,periodLabel:offset=>prefix+'+'+offset
  }));
  const detail=el('details');detail.append(el('summary','Données par intervalle'),
   table([['Intervalle'],['Établissements revenus'],['Observables'],['Rétention'],['Actions répétées']],data.points.map(p=>[prefix+'+'+p.offset,format(p.returned_establishments),format(p.observable_establishments),format(p.retention),format(p.repeat_actions)])));
  host.append(detail);
 }
 if(data.summary)summary(host,data.summary)
}
