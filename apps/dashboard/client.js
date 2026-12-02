export const labels={available:'Disponible',not_applicable:'Non applicable',not_provided:'Non renseigné',unavailable:'Indisponible',not_calculable:'Non calculable'};
export const colors=['#2652F2','#4cd964','#bb86fc','#b55612','#5ac8fa','#f1c40f','#5856d6','#be9400','#f65545'];
export function format(c){if(!c)return 'Indisponible';if(c.status!=='available')return labels[c.status]||'Indisponible';return new Intl.NumberFormat('fr-FR',{maximumFractionDigits:c.unit==='count'?0:1}).format(c.value)+(c.unit==='percent'?' %':c.unit==='seconds'?' s':c.unit==='pt'?' pt':'')}
export function lastSeven(now=new Date()) {
 const end=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const start=new Date(end+'T12:00:00Z');start.setUTCDate(start.getUTCDate()-6);return [start.toISOString().slice(0,10),end]
}
export function apiClient(onDenied,fetcher=fetch) {

 return {async call(path,body,signal,extraHeaders={}) {
  const deadline=AbortSignal.timeout(30000);
  const result=await fetcher('/api/v1'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',signal:signal?AbortSignal.any([signal,deadline]):deadline,headers:body===undefined?{}:{'Content-Type':'application/json',...extraHeaders},...(body===undefined?{}:{body:JSON.stringify(body)})});
  if(!result.ok){const problem=await result.json().catch(()=>({}));if([401,403].includes(result.status))onDenied(result.status);const error=new Error(problem.title||'Requête impossible');error.status=result.status;throw error}
  return result.status===204?null:result.json()
 }}
}
