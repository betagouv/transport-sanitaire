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
 const box=el('div'), dates=[...new Set(series.flatMap(s=>s.points.map(p=>p.period_start)))].sort();
 const values = series.flatMap(s=>s.points.filter(p=>p.cell.status==='available').map(p=>p.cell.value));
 const step=Math.max(1,Math.ceil(Math.max(1,...values)/4)), top=step*4;
 const members = options.loadMembers ? detailsEtablissements(options) : null;
 const plot=svg('svg',{viewBox:'0 0 760 205',role:members?'group':'img','aria-label':'Évolution par intervalle',class:'plot'});
 const x=i=>45+680*i/Math.max(1,dates.length-1), y=v=>165-142*v/top;
 for(let g=0;g<=4;g++){const a=svg('text',{x:0,y:y(g*step)+4,'font-size':12});a.textContent=g*step;plot.append(svg('line',{x1:42,y1:y(g*step),x2:730,y2:y(g*step),stroke:'#dfe2e9'}),a)}
 const legend=el('div',undefined,'legend'), nonTraces=el('details');
 nonTraces.append(el('summary','Établissements des intervalles sans valeur calculable'));
 for (const [i,s] of series.entries()) {
  let last=null;
  const color=colors[i%colors.length], line=el('span'), dot=el('i',undefined,'dot');
  dot.style.background=color;
  const states = s.points.some(p=>p.cell.status==='available') ? [] :
   [...new Set(s.points.map(p=>formatEtat(p.cell)))];
  line.append(dot,document.createTextNode(s.label + (states.length ? ' · ' + states.join(' / ') : '')));
  legend.append(line);
  const byDate=new Map(s.points.map(p=>[p.period_start,p]));
  for (const [index,date] of dates.entries()) {
   const p=byDate.get(date), hasMembers=members && p?.establishment_count > 0;
   if (!p || p.cell.status !== 'available') {
    last=null;
    if (hasMembers) {
     const button=el('button',s.label+' · '+date+' · '+formatEtat(p.cell));
     button.onclick=()=>members.open(button,s,p);nonTraces.append(button);
    }
    continue;
   }
   const point=[x(index),y(p.cell.value)];
   if(last)plot.append(svg('line',{x1:last[0],y1:last[1],x2:point[0],y2:point[1],stroke:color,'stroke-width':2}));
   const circle=svg('circle',{cx:point[0],cy:point[1],r:hasMembers?6:4,fill:color,tabindex:0});
   const tip=svg('title',{});
   tip.textContent=date+' · '+s.label+' · '+format(p.cell);
   if (hasMembers) {
    const labels=p.establishment_ids.slice(0,5).map(options.memberLabel);
    tip.textContent+=' · '+labels.join(', ')+(p.establishment_count>labels.length?'…':'');
    circle.setAttribute('role','button');
    circle.setAttribute('aria-label',tip.textContent+' · Afficher les établissements');
    circle.style.cursor='pointer';
    circle.onclick=()=>members.open(circle,s,p);
    circle.onkeydown=e=>{
     if(e.key==='Enter'||e.key===' '){e.preventDefault();members.open(circle,s,p)}
    };
   }
   circle.append(tip);plot.append(circle);last=point;
  }
 }
 for(const [i,d] of dates.entries()){if(i!==0&&i!==dates.length-1)continue;const text=svg('text',{x:x(i),y:194,'text-anchor':i?'end':'start','font-size':12});text.textContent=d;plot.append(text)}
 if (values.length) box.append(plot);
 box.append(legend);
 if(nonTraces.children.length>1)box.append(nonTraces);
 if(members)box.append(members.panel);
 return box;
}
function summary(host,metrics=[]){for(const m of metrics)host.append(el('small',m.label+' · '+format(m.cell)+' '))}
export function draw(host,data,options={}) {
 if(!data){host.append(el('p','Indisponible'));return}
 if(data.kind==='kpi'){
  const [main,...more]=data.metrics;
  host.append(el('strong',format(main?.cell),'primary'));
  if(options.id?.startsWith('ID')&&['ID09','ID10','ID11'].includes(options.id))host.append(el('small','Impression ou téléchargement demandé'));
  if(more.length){const p=el('p');summary(p,more);host.append(p)}
 }else if(data.kind==='table'){
  host.append(table(data.columns.map(c=>[c.label,c.sortable?c.key:null]),data.rows.map(row=>{
   const d=new Map(row.dimensions.map(d=>[d.key,d.label])),m=new Map(row.metrics.map(m=>[m.key,format(m.cell)]));
   return data.columns.map(c=>d.get(c.key)??m.get(c.key)??'Indisponible')}),options.onSort));
  if(data.next_cursor&&options.next){const next=el('button','Page suivante');next.onclick=()=>options.next(data.next_cursor);host.append(next)}
 }else if(data.kind==='series'){
  const groups=Map.groupBy?Map.groupBy(data.series,s=>s.points[0]?.cell.unit):data.series.reduce((map,s)=>{const u=s.points[0]?.cell.unit;map.set(u,[...(map.get(u)||[]),s]);return map},new Map());
  if(!groups.size)host.append(el('p','Aucune série disponible.'));
  for(const series of groups.values())host.append(trend(series,options));
 }else if(data.kind==='stack'||data.kind==='donut'){
  const bar=el('div',undefined,'stack');let sum=0;const pieces=[];
  data.items.forEach((v,i)=>{if(v.share.status!=='available')return;const color=colors[i%colors.length],p=el('span',format(v.share));p.style.width=v.share.value+'%';p.style.background=color;p.title=v.label+' · '+format(v.count);bar.append(p);pieces.push(color+' '+sum+'% '+(sum+v.share.value)+'%');sum+=v.share.value});
  if(data.kind==='donut'&&pieces.length){const d=el('div');Object.assign(d.style,{width:'110px',height:'110px',borderRadius:'50%',background:'conic-gradient('+pieces.join(',')+')',maskImage:'radial-gradient(circle, transparent 46%, black 47%)'});host.append(d)}else host.append(bar);
  host.append(table([['Catégorie'],['Nombre'],['Part']],data.items.map(v=>[v.label,format(v.count),format(v.share)])));
 }else if(data.kind==='funnel'){
  const bars=el('div');bars.style.cssText='display:flex;gap:6px;align-items:end;min-height:180px;overflow:auto;padding-top:22px';
  for(const stage of data.stages){const col=el('div');col.style.cssText='flex:1;min-width:70px;text-align:center';const loss=el('div'),solid=el('div',format(stage.from_baseline)+' · '+format(stage.reached));loss.style.cssText='background:repeating-linear-gradient(135deg,#a2b7ff 0 3px,#e4eaff 3px 7px);height:'+((stage.loss_from_baseline.value||0)*1.3)+'px';loss.title='Déperdition · '+format(stage.lost_from_previous)+' · '+format(stage.loss_from_previous)+' de l’étape précédente';solid.style.cssText='color:white;background:#2652f2;min-height:24px;height:'+((stage.from_baseline.value||0)*1.3)+'px';solid.title='Passage depuis l’étape précédente · '+format(stage.from_previous);col.append(loss,solid,el('small',stage.label));bars.append(col)}host.append(bars)
 }else if(data.kind==='retention'){
  host.append(table([['Intervalle'],['Établissements revenus'],['Observables'],['Rétention'],['Actions répétées']],data.points.map(p=>[p.offset,format(p.returned_establishments),format(p.observable_establishments),format(p.retention),format(p.repeat_actions)])))
 }
 if(data.summary)summary(host,data.summary)
}
