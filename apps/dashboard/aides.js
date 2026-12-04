// Relie les fiches du dashboard aux agrégats du bloc affiché et à ses filtres.
import {metricHelp, patientSheetHelp, tableHelp, modeDistributionHelp, retentionHelp,
  intentionsHelp, establishmentOutcomeHelp, fontSizeHelp, funnelHelp, helpMarkup} from './fiches-indicateurs.js';
import {cartesSimulations, lignesDuTableau} from './presentation.js';

const titres = {
  V07:'Répartition globale des modes de transport par type de page de résultat',
  V09:'Prescription - Répartition par document des modes de transport',
  P09:'Abandons par question et sous-question'
};
export const titreDuBloc = def => cartesSimulations.get(def.id) ?? titres[def.id] ?? def.title;

const pages = {simulations:0, issues_documents:1, establishments:3, product_kpis:4, product_paths:5};
const fichesPatient = {
  ID09:{key:'eligible', scope:'un résultat d’éligibilité favorable'},
  ID10:{key:'nonEligible', scope:'un résultat de non-éligibilité'},
  ID11:{key:'combined', scope:'un résultat favorable ou de non-éligibilité'}
};
const intentions = {eligibilite_seule:'Vérifier une éligibilité', eligibilite_et_prescription:'Vérifier et prescrire si la situation le permet', 'Non renseigné':'Non renseignée'};
const modes = {'VP/TC':'Véhicule personnel ou transports en commun','Avion ou bateau seul':'Avion ou bateau','Trajet mixte':'Trajets mixtes'};
const actions = {p0_viewed:'Accéder à la page P0',p1_started:'Faire une simulation',r2_viewed:'Obtenir un résultat d’éligibilité',r3_viewed:'Obtenir un résultat d’éligibilité et un document'};
const ecrans = {R2:'Résultat éligibilité',R3:'Document complété'};
const sansObservation = 'Aucune donnée observable sur cette sélection.';
const nombre = cell => cell?.value ?? null;
const metriques = metrics => Object.fromEntries((metrics ?? []).map(m => [m.key, nombre(m.cell)]));
const repartition = (items, labels={}) => (items ?? []).map(item => [labels[item.label] ?? item.label,nombre(item.count),nombre(item.share)]);

const tableaux = {
  ID07:['motifs',{issue:'Issue',reason:'Motif ou situation',count:'Simulations',share:'Part'}],
  V08:['mode-issues',{issue:'Issue',mode:'Mode de transport',count:'Simulations',share:'Part dans l’issue'}],
  V09:['mode-docs',{support:'Document',mode:'Mode de transport',count:'Simulations',share:'Part dans le document'}],
  A08:['usage',{p1:'Simulations initiées',r2:'Résultats R2',can:'R2 avec document complétable',doc:'Documents préparés',abandon:'Abandons avant R2'}],
  A16:['eligibility-focus',{r2:'Simulations avec résultat d’éligibilité',favorable:'Simulation avec éligibilité confirmée',non:'Simulation avec non-éligibilité confirmée'}],
  A09:['completion',{r2:'Résultats R2',can:'R2 avec document complétable',doc:'Documents préparés',rate:'Taux de complétion'}],
  A11:['avis',{screen:'Page',exposes:'Affichages',cliques:'Affichages cliqués',rate:'Taux de clic'}],
  K09:['avis',{screen:'Page',exposures:'Affichages',clicked:'Affichages cliqués',rate:'Taux de clic'}],
  K11:['fonts',{document:'Document',field:'Champ',font_size_pt:'Taille minimale',count:'Rendus observés'}],
  P09:['questions',{page:'Question affichée',exposures:'Expositions',stops:'Arrêts sans réponse',rate:'Taux d’arrêt'}]
};

function aideTableau(id, data, local) {
  const [key, mesures] = tableaux[id];
  const colonnes = {};
  if(id.startsWith('A')) {
    colonnes.establishment = 'Établissement';
    if(local.group_by_service !== false) colonnes.service = 'Service';
  }
  Object.assign(colonnes, mesures);
  const rows = lignesDuTableau(id, data?.rows ?? []).map(row => {
    const values = metriques(row.metrics);
    for(const d of row.dimensions) values[d.key] = d.label;
    if(values.screen) values.screen = ecrans[values.screen] ?? values.screen;
    if(values.mode) values.mode = modes[values.mode] ?? values.mode;
    if(values.font_size_pt != null) values.font_size_pt = new Intl.NumberFormat('fr-FR').format(values.font_size_pt)+' pt';
    return Object.keys(colonnes).map(k=>values[k] ?? null);
  });
  return tableHelp({key,heads:Object.values(colonnes),rows});
}

function aideCarte(def, data, intention) {
  const m = metriques(data?.metrics), b = m.denominator ?? null;
  let a = m.count ?? null, kind = 'pct', value = m.rate ?? null;
  if(fichesPatient[def.id]) return patientSheetHelp(fichesPatient[def.id],{requested:a,displayed:b});
  if(def.id==='S01') kind='count';
  if(['A05','A06','A07'].includes(def.id)) {kind='avg'; value=m.average;}
  if(['K02','K03'].includes(def.id)) {kind='median'; a=m.seconds==null?null:m.seconds/60;}
  const intent = {eligibility:'0',eligibility_document:'1',unknown:'2'}[intention] ?? '';
  return metricHelp(pages[def.page],titreDuBloc(def),{a,b,value,kind},{services:m.services,intent});
}

function fiche(def, data, options) {
  const id = def.id, local = options.local_filters ?? {};
  if(def.kind==='kpi') return aideCarte(def,data,options.intention);
  if(def.kind==='table') return aideTableau(id,data,local);
  if(id==='V07') return modeDistributionHelp(repartition(options.screen==='R2'?data?.eligibility_items:data?.items,modes),options.screen);
  const rows = repartition(data?.items,id==='K08'?intentions:{});
  if(id==='ID05'||id==='ID06') return tableHelp({key:id==='ID05'?'issues':'docs',heads:[],rows});
  if(id==='A14'||id==='A15') {
    const byId = Object.fromEntries((data?.items ?? []).map(i=>[i.id,nombre(i.count)]));
    return establishmentOutcomeHelp(id==='A14'?'R2':'R3',{total:metriques(data?.summary).total,withResult:byId.with,withoutResult:byId.without});
  }
  if(id==='K08') return intentionsHelp(rows.length?rows:[['',null,null]]);
  if(id==='K10') return fontSizeHelp(rows.length?rows:[['',null,null]],rows.reduce((n,row)=>n+row[1],0));
  if(def.kind==='funnel') {
    const stages=(data?.stages ?? []).map(stage=>stage.label);
    if(stages.length && id==='P08') stages[stages.length-1]='R3 · Document préparé affiché';
    return funnelHelp(id==='P08',{stages,counts:(data?.stages ?? []).map(s=>nombre(s.reached)),start:0});
  }
  const action=data?.action ?? local.retention_action ?? 'p0_viewed';
  return retentionHelp({volume:options.measure==='count'||options.singleEstablishment,
    action:actions[action],prefix:{day:'J',week:'S',month:'M',quarter:'T'}[options.grain ?? 'week'],
    points:(data?.points ?? []).filter(p=>p.complete_interval).map(p=>({offset:p.offset,
      returned:nombre(p.returned_establishments),observed:nombre(p.observable_establishments),count:nombre(p.repeat_actions)}))});
}

export function aideDuBloc(def, data, options={}) {
  const aide=fiche(def,data,options);
  if(!data || options.exempleIndisponible) aide.example=options.exempleIndisponible ?? sansObservation;
  return aide;
}

export function boutonAide(titre, lire) {
  const bouton=document.createElement('button');
  bouton.type='button'; bouton.className='info indicator-info'; bouton.textContent='i';
  bouton.setAttribute('aria-label','Comprendre '+titre); bouton.setAttribute('aria-haspopup','dialog');
  bouton.setAttribute('aria-controls','indicator-help'); bouton.title='Comprendre cet indicateur';
  bouton.onclick=()=>{
    const dialog=document.getElementById('indicator-help');
    document.getElementById('help-title').textContent=titre;
    document.getElementById('help-content').innerHTML=helpMarkup(lire());
    dialog.showModal(); dialog.scrollTop=0;
  };
  return bouton;
}
