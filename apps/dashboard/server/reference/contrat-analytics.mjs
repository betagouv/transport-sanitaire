import schema from './schema-evenement.mjs';
export const ANALYTICS_VERSION='10.2.3';
export const EVENT_TYPES=Object.freeze(schema.properties.type.enum);
function matches(value,s){
 if(s.const!==undefined&&value!==s.const)return false;
 if(s.enum&&!s.enum.includes(value))return false;
 if(s.type==='object'&&(!value||typeof value!=='object'||Array.isArray(value)))return false;
 if(s.type==='string'&&typeof value!=='string')return false;
 if(s.type==='boolean'&&typeof value!=='boolean')return false;
 if(s.type==='array'&&!Array.isArray(value))return false;
 if(s.type==='number'&&(typeof value!=='number'||!Number.isFinite(value)))return false;
 if(s.type==='integer'&&!Number.isSafeInteger(value))return false;
 if(s.minLength!==undefined&&Array.from(value).length<s.minLength)return false;
 if(s.minimum!==undefined&&value<s.minimum||s.maximum!==undefined&&value>s.maximum||s.exclusiveMinimum!==undefined&&value<=s.exclusiveMinimum)return false;
 if(s.pattern&&!new RegExp(s.pattern).test(value))return false;
 if(s.format==='date-time'&&(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i.test(value)||!Number.isFinite(Date.parse(value))))return false;
 if(s.format==='date-time'){const [y,m,d]=value.slice(0,10).split('-').map(Number),dt=new Date(value.slice(0,10)+'T00:00:00Z');if(dt.getUTCFullYear()!==y||dt.getUTCMonth()+1!==m||dt.getUTCDate()!==d)return false;}
 if(s.required&&s.required.some(k=>!Object.hasOwn(value,k)))return false;
 if(s.properties){if(s.additionalProperties===false&&Object.keys(value).some(k=>!Object.hasOwn(s.properties,k)))return false;for(const [k,sub] of Object.entries(s.properties))if(Object.hasOwn(value,k)&&!matches(value[k],sub))return false;}
 if(s.items&&value.some(x=>!matches(x,s.items)))return false;
 if(s.uniqueItems&&new Set(value.map(x=>JSON.stringify(x))).size!==value.length)return false;
 if(s.not&&matches(value,s.not))return false;
 if(s.allOf&&s.allOf.some(x=>!matches(value,x)))return false;
 if(s.if&&matches(value,s.if)&&s.then&&!matches(value,s.then))return false;
 return true;
}
export function validateAnalyticsEvent(event){if(event.service_id&&!event.establishment_id)throw Error('Service sans établissement de rattachement');if(!matches(event,schema))throw Error('Événement analytics hors contrat v10.2.3');if(event.type==='document_typography_measured'){const ids=event.field_measurements.map(x=>x.field_id);if(new Set(ids).size!==ids.length||ids.some(id=>!event.expected_field_ids.includes(id)))throw Error('Mesure de champ incohérente');}if(event.screen==='R3'&&event.button_id&&event.artifact_id!==event.document_id)throw Error('Artefact R3 incohérent');return event;}
export function createAnalyticsSession({simulationId,version=ANALYTICS_VERSION,send,clock=()=>new Date().toISOString(),establishmentId,serviceId,isTest=false,appVersion,modelVersion}){
 if(typeof send!=='function'||!simulationId)throw Error('Session et transport requis');let sequence=0,started=false;
 return {emit(type,data={}){if(type==='simulation_started'&&started)return null;const e=validateAnalyticsEvent({...data,type,event_id:simulationId+':'+(++sequence),simulation_id:simulationId,sequence,occurred_at:clock(),version,is_test:isTest,...(establishmentId?{establishment_id:establishmentId}:{}),...(serviceId?{service_id:serviceId}:{}),...(appVersion?{app_version:appVersion}:{}),...(modelVersion?{model_version:modelVersion}:{})});if(type==='simulation_started')started=true;send(e);return e;}};
}
export function compatibleDashboardBlocks(versions,profiles){if(!versions.length||!profiles[versions[0]])return [];return Object.keys(profiles[versions[0]]).filter(key=>profiles[versions[0]][key]&&versions.every(v=>profiles[v]?.[key]===profiles[versions[0]][key]));}
