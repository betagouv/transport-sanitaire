import {simulationCards} from '../journal/cartes-de-simulation.mjs';
import {reduceLifecycle} from '../journal/cycle.mjs';

export const favorable = new Set(['ISSUE_PMT','ISSUE_S3141','ISSUE_DAP_SANS_URGENCE','ISSUE_DAP_URGENCE_ATTESTEE']);
const actions = new Set(['patient_sheet_print', 'patient_sheet_download']);
const dateParis = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
export function measures(events,{asOf,from,to,includeTests=false,coverage,accept=()=>true}) {
  if (!coverage || typeof coverage.cycle !== 'boolean' || typeof coverage.sheet !== 'boolean') throw Error('Couverture explicite requise');
  const stamp = Date.parse(asOf);
  const visible = events.filter(e=>Date.parse(e.occurred_at)<=stamp && (!e.received_at || Date.parse(e.received_at)<=stamp) && (includeTests || !e.is_test));
  const lifecycle = reduceLifecycle(visible,{now:asOf,includeTests});
  const rows=lifecycle.rows.filter(s => s.p1At!==null && dateParis.format(s.p1At)>=from && dateParis.format(s.p1At)<=to && accept(s));
  return mesuresDuCycle(rows, visible, lifecycle, coverage);
}

export function mesuresDuCycle(rows, visible, lifecycle, coverage) {
  const cards=simulationCards({rows});
  const observations=new Map();
  const ids=new Set();
  const ordered=visible.slice().sort((a,b)=>Date.parse(a.occurred_at)-Date.parse(b.occurred_at)||(a.sequence??0)-(b.sequence??0));
  for (const e of ordered) {
    if (ids.has(e.event_id)) continue;
    ids.add(e.event_id);
    if (!observations.has(e.simulation_id)) observations.set(e.simulation_id,{revisions:new Map(),exposures:new Set(),clicks:new Set(),stopped:false});
    const s=observations.get(e.simulation_id);
    if (s.stopped) continue;
    if (e.type==='simulation_closed' && e.closure_reason!=='inactivity') s.stopped=true;
    if (e.type==='result_displayed') {s.revisions.set(e.revision,e.issue);s.active=e.revision}
    if (e.type==='result_invalidated' && s.active===e.revision) s.active=null;
    if (e.screen!=='R2' || !actions.has(e.button_id) || s.active!==e.revision) continue;
    const key=JSON.stringify([e.revision,e.artifact_id,e.button_id,e.exposure_id]);
    if(e.type==='button_exposed') s.exposures.add(key);
    if(e.type==='button_clicked' && e.activity_origin==='user' && s.exposures.has(key)) s.clicks.add(key);
  }
  const counts={ID09:[0,0],ID10:[0,0],ID11:[0,0]};
  for (const row of rows) {
    if (!row.currentR2) continue;
    const rev=row.currentR2.revision,s=observations.get(row.id);
    const issue=s.revisions.get(rev), group=favorable.has(issue)?'ID09':issue==='ISSUE_NON_ELIGIBLE'?'ID10':null;
    if (!group) continue;
    const contains=keys=>[...keys].some(k=>JSON.parse(k)[0]===rev);
    if (!contains(s.exposures)) continue;
    for (const k of [group,'ID11']) {
      counts[k][1]++;
      if(contains(s.clicks)) counts[k][0]++;
    }
  }
  const value=(n,unit)=>({status:'available',value:n,unit});
  const absent=(u,reason,status='unavailable')=>({status,value:null,unit:u,reason_code:reason});
  const named=(key,label,cell)=>({key,label,cell});
  const result={};
  function build(id,n,d,ok){
    const count=ok?value(n,'count'):absent('count','coverage_missing');
    const metrics=[named('count','Nombre',count)];
    if (d!==undefined){
      const rate=!ok?absent('percent','coverage_missing'):d?{...value(100*n/d,'percent'),numerator:n,denominator:d}:{...absent('percent','zero_denominator','not_calculable'),numerator:0,denominator:0};
      metrics.push(named('denominator','Base',ok?value(d,'count'):absent('count','coverage_missing')),named('rate','Part',rate));
    }
    result[id]={kind:'kpi',metrics};
  }
  for (const card of cards.cards) build(card.id,card.count,card.denominator,coverage.cycle);
  for (const [id,[n,d]] of Object.entries(counts)) build(id,n,d,coverage.cycle && coverage.sheet);
  const abandonDetails = Object.fromEntries(
    Object.entries(cards.abandonDetails).map(([key, count]) => [
      key,
      coverage.cycle ? value(count, 'count') : absent('count', 'coverage_missing'),
    ]),
  );
  return {
    data: result,
    abandonDetails: {
      ...abandonDetails,
      calculation: {
        version: 'abandon-details/1',
        cycle_version: lifecycle.version,
        closure_rule: lifecycle.regle,
      },
    },
    quality: cards.quality,
  };
}
