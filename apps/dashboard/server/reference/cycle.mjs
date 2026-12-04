// Contrat normatif REFERENTIEL/07, ANALYTICS. Aucun texte ni compteur médical.
import {validateAnalyticsEvent} from './contrat-analytics.mjs';
export const LIFECYCLE_VERSION='10.2.3';
export const INACTIVITY_MS=30*60*1000;
const activity=new Set(['simulation_started','intent_selected','phase_entered','question_exposed','question_interacted','question_validated','result_displayed','document_displayed','document_print_requested','document_download_requested','feedback_clicked','simulation_resumed','navigation_clicked','page_validated','button_clicked']);
export const validateLifecycleEvent=validateAnalyticsEvent;
export function reduceLifecycle(events,{now,inactivityMs=INACTIVITY_MS,includeTests=false}={}){
 const at=Date.parse(now);if(!Number.isFinite(at)||!Number.isSafeInteger(inactivityMs)||inactivityMs<=0)throw Error('Horloge et délai explicites requis');
 const unique=new Map();let duplicates=0;
 for(const e of events){validateLifecycleEvent(e);const canonical=JSON.stringify(Object.fromEntries(Object.entries(e).filter(([k])=>k!=='received_at').sort(([a],[b])=>a.localeCompare(b))));if(unique.has(e.event_id)){if(unique.get(e.event_id).canonical!==canonical)throw Error('Collision événement');duplicates++;continue;}unique.set(e.event_id,{e,canonical});}
 const sessions=new Map();
 for(const {e} of [...unique.values()].sort((a,b)=>Date.parse(a.e.occurred_at)-Date.parse(b.e.occurred_at)||(a.e.sequence||0)-(b.e.sequence||0))){
  if(e.is_test&&!includeTests)continue;
  const t=Date.parse(e.occurred_at);if(t>at)continue;
  const s=sessions.get(e.simulation_id)||{id:e.simulation_id,history:[],pages:{},exposures:{},firstR2:null,firstR3:null,currentR2:null,currentR3:null,documentRevision:null,p1At:null,milestones:{},lastActivity:null,closed:null,uncertain:false};sessions.set(s.id,s);
  if(s.closed&&s.closed.reason!=='inactivity')continue;
  if(e.type==='simulation_started'){s.started??=t;s.version=e.version;s.pages.P0={visible:true,validated:false,time:t};}
  if(e.type==='phase_entered'&&e.screen==='P1'){s.p1At??=t;if(s.pages.P0)s.pages.P0.validated=true;}
  if(e.type==='phase_boundary_displayed')s.milestones[e.screen+'_'+e.boundary]??=t;
  if(e.type==='intent_selected')s.intent??=e.intent;
  // Un événement arrivé tard ne constitue pas une reprise ; received_at ne pilote jamais l'activité.
  const actual=activity.has(e.type)&&e.activity_origin==='user';
  if(actual&&s.closed?.reason==='inactivity'&&t>s.closed.at){s.history.push({...s.closed,reversedAt:t});s.closed=null;}
  if(actual&&!s.closed)s.lastActivity=Math.max(s.lastActivity??t,t);
  if(e.type==='simulation_closed')s.closed={at:t,reason:e.closure_reason||'explicit_end'};
  if(e.type==='question_exposed'){s.exposures[e.exposure_id]={page:e.page_id,question:e.question_id,visible:true,validated:false,time:t};s.pages[e.page_id]={visible:true,validated:false,time:t};}
  if(e.type==='question_hidden'&&s.exposures[e.exposure_id]){s.exposures[e.exposure_id].visible=false;const page=s.exposures[e.exposure_id].page;if(!Object.values(s.exposures).some(x=>x.page===page&&x.visible))s.pages[page].visible=false;}
  if(e.type==='question_validated'&&s.exposures[e.exposure_id])s.exposures[e.exposure_id].validated=true;
  if(e.type==='page_validated'&&s.pages[e.page_id])s.pages[e.page_id].validated=true;
  if(e.type==='result_displayed'){s.firstR2??=t;if(s.currentR2?.revision!==e.revision){s.currentR3=null;s.documentRevision=null;}s.currentR2={revision:e.revision,canComplete:e.can_complete};}
  if(e.type==='result_invalidated'&&s.currentR2?.revision===e.revision){s.currentR2=null;s.currentR3=null;s.documentRevision=null;}
  if(e.type==='document_invalidated'&&s.currentR2?.revision===e.revision){s.documentRevision=e.document_revision;s.currentR3=null;}
  if(e.type==='document_displayed'&&s.currentR2?.revision===e.revision&&s.currentR2.canComplete&&(!s.documentRevision||s.documentRevision===e.document_revision)){s.documentRevision=e.document_revision;s.firstR3??=t;s.currentR3={revision:e.revision,documentRevision:e.document_revision,document:e.document_id,support:e.support};}
  if(e.type==='document_generation_failed')s.generationErrors=(s.generationErrors||0)+1;
 }
 const rows=[];
 for(const s of sessions.values()){
  s.uncertain=s.started===undefined||(s.p1At!==null&&!s.intent);
  if(!s.closed&&s.lastActivity!==null&&at-s.lastActivity>=inactivityMs)s.closed={at:s.lastActivity+inactivityMs,reason:'inactivity'};
  const succeeded=s.intent==='eligibilite_seule'?s.firstR2!==null:s.intent==='eligibilite_et_prescription'?!!s.currentR2&&(!s.currentR2.canComplete||s.currentR3?.revision===s.currentR2.revision):false;
  const status=s.uncertain?'uncertain':succeeded?'success':s.closed?(s.p1At===null?'pre_intent_exit':'abandoned'):'in_progress';
  const lastPage=Object.entries(s.pages).filter(([,p])=>p.visible&&!p.validated).sort((a,b)=>b[1].time-a[1].time)[0]?.[0]??null;
  rows.push({...s,status,p09Page:['abandoned','pre_intent_exit'].includes(status)?lastPage:null});
 }
 const counts=key=>rows.filter(key).length;
 return {version:LIFECYCLE_VERSION,inactivityMs,rows,duplicatesRemoved:duplicates,started:counts(s=>s.started!==undefined),eligibilityReached:counts(s=>s.firstR2!==null),successful:counts(s=>s.status==='success'),abandoned:counts(s=>s.status==='abandoned'),inProgress:counts(s=>s.status==='in_progress'),uncertain:counts(s=>s.uncertain),stops:rows.filter(s=>s.p09Page).reduce((a,s)=>(a[s.p09Page]=(a[s.p09Page]||0)+1,a),{})};
}
export function newSimulationEvents({oldId,newId,at,sequence=1}){
 if(!oldId||!newId||oldId===newId)throw Error('Deux identités distinctes requises');
 return [{event_id:oldId+':close:'+sequence,simulation_id:oldId,sequence,version:LIFECYCLE_VERSION,type:'simulation_closed',occurred_at:at,closure_reason:'new_simulation',lifecycle_version:LIFECYCLE_VERSION},{event_id:newId+':1',simulation_id:newId,sequence:1,version:LIFECYCLE_VERSION,type:'simulation_started',occurred_at:at,activity_origin:'user'}];
}

export function simulationCards(result){
 const rows=result.rows.filter(s=>s.p1At!==null),n=rows.length;
 const currentDoc=s=>s.currentR3&&s.currentR2&&s.currentR3.revision===s.currentR2.revision&&s.currentR3.documentRevision===s.documentRevision;
 const eligible=rows.filter(s=>s.intent==='eligibilite_et_prescription'&&s.currentR2?.canComplete);
 const A=rows.filter(s=>s.intent==='eligibilite_seule'&&s.firstR2!==null).length;
 const B=rows.filter(s=>s.intent==='eligibilite_et_prescription'&&s.currentR2&&!s.currentR2.canComplete).length;
 const C=eligible.filter(currentDoc).length,hit=rows.filter(s=>s.firstR2!==null).length;
 const documentsPrescription=new Set(['S3138g','S3139h','S3141']);
 const affiches=rows.filter(s=>currentDoc(s)&&documentsPrescription.has(s.currentR3.support)).length;
 const card=(id,count,base)=>({id,count,denominator:base,percent:base?100*count/base:null});
 const afterInvalidation = rows.filter(s=>s.started!==undefined && s.status==='abandoned' && s.intent==='eligibilite_et_prescription' && s.firstR2!==null && s.currentR2===null);
 return {abandonDetails:{afterResultInvalidation:afterInvalidation.length},cards:[{id:'S01',count:n,uniquePeople:null,uniquePeopleReason:'Clé de dédoublonnage des personnes indisponible'},card('S02',A+B+C,n),card('S03',hit,n),card('S04',rows.filter(s=>s.closed&&s.firstR2===null).length,n),card('S05',eligible.filter(s=>s.closed&&!currentDoc(s)).length,eligible.length),card('S06',hit,n),card('S07',C,eligible.length),card('S08',affiches,n)],successParts:{A,B,C},quality:{missingIntent:rows.filter(s=>!s.intent).length,missingStart:rows.filter(s=>s.started===undefined).length},preIntentExits:result.rows.filter(s=>s.status==='pre_intent_exit').length};
}
export function milestoneFunnels(result,{steps=['P0','P1_first','P1_last','P2_first','P2_last','R2'],cohort=()=>true}={}){
 const allowed=new Set(['P0','P1_first','P1_last','P2_first','P2_last','R2','P3_first','P3_last','R3']);
 if(!steps.every(k=>allowed.has(k))||typeof cohort!=='function')throw Error('Jalons et cohorte explicites requis');
 const rows=result.rows.filter(cohort),reached=(s,k)=>k==='P0'?s.started!==undefined:k==='R2'?s.firstR2!==null:k==='R3'?s.firstR3!==null:s.milestones[k]!==undefined;
 return steps.map(id=>({id,count:rows.filter(s=>reached(s,id)).length}));
}
