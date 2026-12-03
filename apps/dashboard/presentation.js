// Les clés portent les mesures du contrat API, l’ordre porte celui des cartes.
export const cartesSimulations=new Map([
 ['S01','Simulations initiées'],
 ['S03','Simulations Éligibilité abouties'],
 ['S02','Simulations Éligibilité + Document abouties']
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
