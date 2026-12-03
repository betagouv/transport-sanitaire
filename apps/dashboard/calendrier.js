// Choisit une période dans le fuseau du dashboard et applique les deux dates ensemble.
import {datePresets, rangeForPreset} from './periode.js';
export function periodeDuDashboard(area, form, apply) {
 const iso=date=>date.toISOString().slice(0,10);
 const $=selector=>area.querySelector(selector);
 const filterChevron='<span aria-hidden="true">⌄</span>';
 let preset='last7';
const calendarMonth=new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'});
const calendarDay=new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeZone:'UTC'});
const asDate=s=>new Date(s+'T00:00:00Z');
let dateDraft;
function selectedRange() {return {start:form.elements.from.value,end:form.elements.to.value}}

function positionDraftMonths() {
  const end=asDate(dateDraft.end||dateDraft.start);
  dateDraft.year=end.getUTCFullYear();
  dateDraft.month=end.getUTCMonth()-1;
}
function datePicker() {
  const {start,end}=selectedRange();
  return '<details class="review-multi review-date"><summary><span class="date-icon" aria-hidden="true"></span><strong>'+calendarDay.format(asDate(start))+' – '+calendarDay.format(asDate(end))+'</strong>'+filterChevron+'</summary><div class="review-options date-options"></div></details>';
}
function monthGrid(offset) {
  const month=new Date(Date.UTC(dateDraft.year,dateDraft.month+offset,1));
  const first=(month.getUTCDay()+6)%7;
  const count=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate();
  const cells=Array.from({length:count},(_,i)=>{
    const day=iso(new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth(),i+1)));
    const edge=day===dateDraft.start||day===dateDraft.end;
    const inside=dateDraft.start&&dateDraft.end&&day>=dateDraft.start&&day<=dateDraft.end;
    return '<button type="button" class="'+(edge?'date-edge':inside?'date-in-range':'')+'" data-day="'+day+'" aria-label="'+calendarDay.format(asDate(day))+'" aria-pressed="'+edge+'">'+(i+1)+'</button>';
  });
  return '<section><h3>'+calendarMonth.format(month)+'</h3><div class="date-grid">'+['L','M','M','J','V','S','D'].map(x=>'<span>'+x+'</span>').join('')+'<span style="grid-column:span '+Math.max(1,first)+'" '+(first?'':'hidden')+'></span>'+cells.join('')+'</div></section>';
}
function drawCalendar() {
  const presets='<div class="date-presets" role="group" aria-label="Accès rapides"><h3>Accès rapides</h3>'+datePresets.map(([key,label])=>'<button type="button" data-date-preset="'+key+'" aria-pressed="'+(dateDraft.preset===key)+'">'+label+'</button>').join('')+'</div>';
  const preview=dateDraft.start&&dateDraft.end?calendarDay.format(asDate(dateDraft.start))+' – '+calendarDay.format(asDate(dateDraft.end)):'Choisis la date de fin.';
  $('.date-options').innerHTML='<div class="date-layout">'+presets+'<div class="date-custom"><p class="date-draft-range" role="status">'+preview+'</p><div class="date-calendars"><button type="button" data-month="-1" aria-label="Mois précédent">‹</button>'+monthGrid(0)+monthGrid(1)+'<button type="button" data-month="1" aria-label="Mois suivant">›</button></div></div></div>'+
    '<div class="date-actions"><button type="button" data-date="cancel">Annuler</button><button type="button" data-date="apply" '+(!dateDraft.start||!dateDraft.end?'disabled':'')+'>Appliquer</button></div>';
}
area.addEventListener('toggle',event=>{
  if(!event.target.matches?.('.review-date[open]'))return;
  dateDraft={...selectedRange(),preset:preset};
  positionDraftMonths();
  drawCalendar();
},true);


 area.addEventListener('click', event=>{const b=event.target.closest('button');
 if(b?.dataset.datePreset){
  const selection=b.dataset.datePreset;
  if(selection!=='custom') Object.assign(dateDraft,rangeForPreset(selection));
  dateDraft.preset=selection;
  if(selection!=='custom') positionDraftMonths();
  drawCalendar();
  $('.date-options [data-date-preset="'+selection+'"]')?.focus();
 }
 if(b?.dataset.month){
  dateDraft.month+=Number(b.dataset.month);drawCalendar();
  $('.date-options [data-month="'+b.dataset.month+'"]')?.focus();
 }
 if(b?.dataset.day){
  const day=b.dataset.day;
  dateDraft.preset='custom';
  if(!dateDraft.start||dateDraft.end){dateDraft.start=day;dateDraft.end=''}
  else [dateDraft.start,dateDraft.end]=[dateDraft.start,day].sort();
  drawCalendar();$('.date-options [data-day="'+day+'"]')?.focus();
 }
 if(b?.dataset.date==='cancel'){$('.review-date').open=false;$('.review-date summary').focus()}
 if(b?.dataset.date==='apply'){
  if(!dateDraft.start||!dateDraft.end)return;
  form.elements.from.value=dateDraft.start;form.elements.to.value=dateDraft.end;preset=dateDraft.preset;
  paint();$('.review-date summary').focus();apply();
 }

 });
 function paint(){area.innerHTML=datePicker()}
 document.addEventListener('click',event=>{if(!event.composedPath().includes(area))$('.review-date').open=false});
 area.addEventListener('keydown',event=>{if(event.key==='Escape'){$('.review-date').open=false;$('.review-date summary').focus()}});
 paint();
 return ()=>{preset='last7';paint()};
}
