// Les clés portent les mesures du contrat API, l’ordre porte celui des cartes.
export const cartesSimulations=new Map([
 ['S01','Simulations initiées'],
 ['S03','Simulations Éligibilité abouties'],
 ['S08','Simulations avec un document de prescription affiché']
]);

export function blocsDePage(page, mesures) {
 if (page === 'simulations') {
  const parId = new Map(mesures.map(m => [m.id, m]));
  return [...cartesSimulations.keys(), 'S_TIME'].map(id => parId.get(id));
 }
 if (page === 'vehicles') {
  return mesures.filter(m => m.page === page && ['V07','V08','V09','V10'].includes(m.id));
 }
 const ordre = page === 'issues_documents' ? ['ID09','ID10','ID11']
  : page === 'establishments' ? ['A01','A02','A03','A04','A13','A05','A06','A07','A14','A15','A08','A16','A09','A10','A11','A12'] : [];
 const rang = m => ordre.includes(m.id) ? ordre.indexOf(m.id) : ordre.length;
 return mesures.filter(m => m.page === page).sort((a,b) => rang(a)-rang(b));
}

// Chaque ligne reproduit le regroupement des blocs dans les six onglets validés.
export const lignesDePage = {
 simulations:[['S01','S03','S08'],['S_TIME']],
 issues_documents:[['ID09','ID10','ID11'],['ID01','ID02','ID03','ID04'],['ID05','ID06'],['ID07'],['ID08']],
 vehicles:[['V07'],['V08'],['V09'],['V10']],
 establishments:[['A01','A02','A03','A04'],['A13','A05','A06','A07'],['A14','A15'],['A08'],['A16'],['A09'],['A10'],['A11'],['A12']],
 product_kpis:[['K01','K02','K03'],['K04','K05','K06','K07'],['K08','K09'],['K10','K11'],['K12']],
 product_paths:[['P01','P02','P03'],['P04','P05','P06'],['P07'],['P08'],['P09'],['P10']]
};


// Le contrat conserve le catalogue complet. Les tableaux du dashboard présentent
// les motifs relevés et, pour les modes, l’ensemble des catégories d’un groupe observé.
export function lignesDuTableau(id, rows) {
 const compte=row=>row.metrics.find(m=>m.key==='count')?.cell;
 if(id==='ID07')return rows.filter(row=>compte(row)?.value>0);
 if(id!=='V08'&&id!=='V09')return rows;
 const groupe=row=>row.dimensions[0].id;
 const observes=new Set(rows.filter(row=>compte(row)?.value>0).map(groupe));
 return rows.filter(row=>observes.has(groupe(row)));
}

export const tableaux = {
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


export function sousTitreBloc(id, data, filtres, invalidations) {
 if (id === 'ID07') return 'Une simulation peut présenter plusieurs motifs.';
 if (['A14','A15'].includes(id)) return 'Parmi les établissements ayant initié une simulation en P1.';
 if (['A08','A09','A11','A16'].includes(id)) {
  const service = filtres.group_by_service === false ? 'Données regroupées par établissement, sur les services sélectionnés.' : 'Détail par établissement et service.';
  return service + (id === 'A16' ? ' Parts calculées sur les simulations avec résultat R2.' : '');
 }
 if (id === 'K10' && data) {
  const n = Object.fromEntries(data.summary.map(m => [m.key, m.cell.value]));
  return n.complete+' versions mesurées sur '+n.requested+' · '+(n.requested-n.complete)+' mesure(s) incomplète(s)';
 }
 if (['P07','P08'].includes(id)) return 'Simulations distinctes · Conversion depuis la première étape affichée';
 if (id === 'P09') return 'Expositions observées, triées par volume. L’attribution d’un abandon à une question est indisponible.'+
  (invalidations == null ? '' : ' '+invalidations+' abandon(s) après invalidation du R2.');
 return '';
}
