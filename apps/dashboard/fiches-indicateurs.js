const number = value => new Intl.NumberFormat('fr-FR', {maximumFractionDigits:1}).format(value);
const percent = value => number(value) + ' %';
const rate = (a, b) => b ? percent(a / b * 100) : 'Non calculable';
const text = value => String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const active = 'Un établissement actif a accédé à P0, l’écran d’entrée, pendant la période étudiée.';
const screens = 'P0 est l’écran d’entrée. P1 commence le questionnaire. R2 affiche le résultat d’éligibilité. R3 affiche le document préparé.';
const noBase = 'Aucun cas de référence dans les filtres choisis. Le taux est non calculable.';
const noRows = 'Aucune ligne à lire dans les filtres choisis.';

function explanation(definition, value, formula, interpretation, example, precision='') {
  return {definition, value, formula, interpretation, example, precision};
}

const result = [
  'Simulations qui ont affiché le résultat d’éligibilité en R2.',
  'Vérifier si les simulations donnent une réponse au prescripteur.',
  'Simulations initiées en P1 ayant affiché R2 ÷ simulations initiées en P1 × 100',
  'Si le taux baisse, examiner les étapes précédant R2. S’il progresse, vérifier les étapes qui ont changé et suivre leur effet.',
];
const completion = [
  'Simulations avec un document possible en R2 qui ont ensuite affiché le document correspondant en R3.',
  'Mesurer le passage du résultat à la préparation d’un document.',
  'Simulations avec document possible en R2 puis R3 correspondant ÷ simulations avec document possible en R2 × 100',
  'Si le taux est faible, examiner l’accès à la complétion et les questions de P3. S’il est élevé, suivre l’usage du document préparé.',
];
const abandonBeforeResult = [
  'Simulations initiées dont l’abandon est confirmé avant tout affichage du résultat R2.',
  'Repérer la perte avant que le prescripteur obtienne une réponse.',
  'Abandons confirmés avant R2 ÷ simulations initiées × 100',
  'Un taux élevé invite à rechercher les questions bloquantes. S’il baisse, vérifier que le taux de résultat obtenu progresse.',
];
export const preparedDocumentTitle = 'Simulations avec un document de prescription affiché';
const preparedDocument = [
  'Simulations initiées pour lesquelles le simulateur a affiché en fin de parcours l’un des trois documents : une PMT, une DAP ou une PMT pour un enfant de moins de 20 ans (S3141).',
  'Le nombre indique combien de simulations ont abouti à un document. Le pourcentage rapporte ce nombre à toutes les simulations initiées de la sélection, quelle que soit l’intention de départ.',
  'Nombre = simulations distinctes avec une PMT, une DAP ou une PMT enfant de moins de 20 ans affichée et toujours valide\nTaux = nombre ÷ simulations initiées × 100',
  'Ce taux mesure la part des démarrages qui aboutissent à un document. Il dépend aussi des situations rencontrées : certaines se terminent normalement au résultat d’éligibilité.',
];

export function patientSheetHelp({key,scope}, {requested,displayed}) {
  const example = displayed === 0 ? 'Aucune fiche avec une action disponible dans cette sélection. Le pourcentage est non calculable.'
    : requested === null || displayed === null ? 'Les données disponibles ne permettent pas de calculer le taux.'
    : 'Sur '+number(displayed)+(displayed===1?' fiche affichée':' fiches affichées')+' avec une action disponible, une impression ou un téléchargement a été demandé pour '+number(requested)+(requested===1?' fiche':' fiches')+' ('+rate(requested,displayed)+').';
  const precision = 'Une seule fiche est retenue par simulation, celle du résultat R2 courant. Les clics répétés, ou un clic sur chacun des deux boutons, comptent une fois. Les documents de prescription en R3 sont exclus.';
  return explanation(
    'Nombre de fiches patient affichées avec '+scope+' pour lesquelles une impression ou un téléchargement a été demandé.',
    'Mesurer à quelle fréquence les praticiens demandent un exemplaire de la fiche quand cette possibilité leur est proposée.',
    'Nombre = fiches distinctes avec au moins un clic sur « Imprimer » ou « Télécharger »\nBase = fiches affichées en R2 avec '+scope+' et au moins un de ces boutons disponible\nTaux = nombre ÷ base × 100',
    'Un taux faible invite à vérifier si les boutons sont visibles et si la fiche répond au besoin. Un taux élevé indique que l’action est fréquemment demandée. Le clic ne confirme pas la remise au patient.',
    example, key==='combined' ? precision+' Le taux global utilise la somme des demandes et la somme des bases des deux catégories.' : precision
  );
}

export function metricHelp(page, title, {a, b, value, kind}, extra={}) {
  let copy;
  let example;
  let precision = screens + ' Une simulation compte une seule fois. Les abandons exigent une fin confirmée.';
  if (page === 0) {
    if (kind === 'count') {
      copy = [
        'Simulations distinctes ayant affiché la première question de P1.',
        'Mesurer le volume d’usage et le nombre de services qui participent.',
        'Nombre = simulations distinctes ayant affiché la première question de P1\nServices = couples établissement et service ayant initié au moins une simulation',
        'Si le volume baisse, vérifier quels établissements et services utilisent moins le simulateur. S’il augmente, suivre aussi les résultats obtenus.',
      ];
      example = number(a) + ' simulations ont été initiées par ' + number(extra.services) + ' services sur la période.';
    } else if (title === preparedDocumentTitle) {
      copy = preparedDocument;
      example = b ? 'Sur '+number(b)+(b===1?' simulation initiée':' simulations initiées')+', '+number(a)+(a===1?' a abouti':' ont abouti')+' à l’affichage d’un document de prescription ('+rate(a,b)+').' : noBase;
      precision = 'Un résultat d’éligibilité seul, une fiche patient ou un échec de génération ne comptent pas. Un document réaffiché compte une seule fois. S’il est invalidé, seul son éventuel remplacement valide est retenu. L’impression, le téléchargement et la remise au patient ne sont pas nécessaires pour compter la simulation.';
    } else {
      copy = result;
      example = b ? number(a) + ' simulations sur ' + number(b) + ' initiées, soit ' + rate(a,b) + ', ' +
        'ont obtenu le résultat attendu par cet indicateur.' : noBase;
    }
  }
  if (page === 1 || page === 4 && title.includes('clic sur')) {
    const document = title.startsWith('Documents');
    const print = title.includes('impressions') || title.includes('Imprimer');
    const action = print ? 'une impression' : 'un téléchargement';
    const output = document ? 'du document préparé en R3' : 'de la fiche patient en R2';
    const byDisplay = page === 4;
    const unit = byDisplay ? 'affichages du bouton' : 'simulations';
    copy = [
      byDisplay ? 'Part des affichages du bouton avec au moins un clic pour demander ' + action + ' ' + output + '.'
        : 'Part des simulations exposées au bouton avec au moins une demande pour ' + action + ' ' + output + '.',
      'Mesurer l’usage de cette action quand elle est proposée.',
      byDisplay ? 'Affichages du bouton avec au moins un clic ÷ affichages du bouton × 100'
        : 'Simulations avec au moins une demande ÷ simulations exposées au bouton × 100',
      'Si le taux est faible, vérifier la visibilité du bouton et l’utilité du contenu. S’il est élevé, vérifier que l’action fonctionne bien.',
    ];
    example = b ? number(a) + ' ' + unit + ' sur ' + number(b) + ', soit ' + rate(a,b) + ', ont donné lieu à une demande pour ' + action + '.'
      : noBase;
    precision = byDisplay
      ? 'Un affichage compte au plus une fois, même après plusieurs clics. Le clic indique une demande d’action.'
      : 'Une simulation compte au plus une fois par action, même après plusieurs clics. Le clic indique une demande d’action.';
  }
  if (page === 2) {
    const mode=title.replace('Éligibilité · ','');
    copy = [
      'Part des simulations avec prise en charge possible par l’Assurance Maladie qui relèvent de « '+mode+' » en R2.',
      'Comprendre les modes de transport associés aux résultats.',
      'Simulations du mode étudié en R2 ÷ simulations en R2 avec prise en charge possible par l’Assurance Maladie × 100',
      'Une part élevée décrit un usage fréquent de ce mode. Examiner son évolution et les situations concernées avant de conclure à une hausse ou une baisse souhaitable.',
    ];
    example = b ? number(a)+' simulations sur '+number(b)+', soit '+rate(a,b)+', relèvent de « '+mode+' ».' : noBase;
    precision = 'Chaque simulation appartient à une seule catégorie. « Trajets mixtes » regroupe les combinaisons explicites de modes. « Mode non renseigné » désigne une information attendue mais absente.';
  }
  if (page === 3) {
    if (title.includes('non-éligible')) {
      copy=[
        'Nombre de simulations avec un résultat R2 confirmant l’absence de prise en charge par l’Assurance Maladie.',
        'Suivre la fréquence des décisions de non-éligibilité et les situations concernées.',
        'Nombre = simulations distinctes avec résultat R2 non éligible\nPart = ce nombre ÷ simulations distinctes ayant affiché R2 × 100',
        'Examiner les motifs et les écarts entre établissements. Une hausse ou une baisse ne suffit pas à juger la qualité des décisions.',
      ];
      example=b?number(a)+' simulations sur '+number(b)+' avec résultat R2, soit '+rate(a,b)+', concluent à une absence de prise en charge.':noBase;
      precision='Une simulation compte une fois selon son résultat retenu. Les résultats sans statut de prise en charge exploitable restent dans le total R2 ; ils ne sont pas assimilés à une non-éligibilité. Même cohorte d’entrée P0 et mêmes filtres que la page.';
    } else if (kind === 'avg') {
      const isResult=title.includes('résultats'), isDocument=title.includes('documents');
      const unit=isDocument?'documents préparés':isResult?'résultats d’éligibilité obtenus':'simulations initiées';
      copy = [
        'Nombre moyen de '+unit+' par établissement actif.',
        'Distinguer la diffusion du simulateur de son intensité d’usage.',
        'Nombre de '+unit+' ÷ nombre d’établissements actifs',
        'Si la moyenne baisse, regarder les écarts entre établissements. Si elle augmente, vérifier que l’usage concerne plusieurs établissements.',
      ];
      example = b ? number(a)+' '+unit+' pour '+number(b)+' établissements actifs donnent une moyenne de '+number(value)+' par établissement.'
        : 'Aucun établissement actif dans les filtres choisis. La moyenne est non calculable.';
      precision = active+' Une moyenne s’exprime en volume par établissement. Les mêmes établissements servent de base au calcul.';
    } else {
      const avis=title.includes('avis'), document=title.includes('document'), elig=title.includes('éligibilité');
      const event=avis?'cliqué sur « Donner mon avis »':document?'affiché au moins un document préparé en R3':elig?'obtenu au moins un résultat d’éligibilité en R2':'accédé à l’écran d’entrée P0';
      copy = [
        'Nombre et part des établissements ayant '+event+'.',
        avis?'Mesurer la participation au retour d’expérience parmi les établissements exposés au bouton.'
          :'Mesurer la diffusion de cette étape parmi les établissements où le simulateur a été déployé.',
        avis?'Nombre = établissements distincts ayant '+event+'\nPart = ce nombre ÷ établissements exposés à « Donner mon avis » × 100'
          :'Nombre = établissements de la base ayant '+event+' à partir de leur date de déploiement\nBase = établissements déployés au plus tard le dernier jour de la période, parmi ceux que retient la barre de filtres\nPart = ce nombre ÷ base × 100',
        avis?'Si le taux est faible, vérifier la visibilité et l’accès au formulaire d’avis. S’il progresse, examiner aussi le contenu des retours.'
          :'Si la part est faible, identifier les établissements sans usage et les accompagner. Si elle progresse, suivre la fréquence des retours.',
      ];
      example = b ? number(a)+(a===1?' établissement sur ':' établissements sur ')+number(b)+', soit '+rate(a,b)+(a===1?', a ':', ont ')+event+'.' : noBase;
      precision = active+' Les résultats d’éligibilité et les documents sont suivis sur les mêmes parcours entrés en P0 dans la période.'+(avis?'':' La base inclut les établissements déployés sans usage. Sans la liste datée des établissements déployés, la base et la part sont indisponibles.');
    }
  }
  if (page === 4 && !copy) {
    if (kind === 'median') {
      const doc=title.includes('document');
      copy = [
        'Temps médian entre le début de P1 et le premier '+(doc?'document affiché en R3.':'résultat valide affiché en R2.'),
        'Mesurer le temps nécessaire pour obtenir '+(doc?'un document.':'une réponse.'),
        'Calculer la durée de chaque simulation aboutie, puis prendre la médiane de ces durées',
        'Si le temps augmente, rechercher les étapes longues et les pauses. S’il diminue, vérifier que le taux de résultat obtenu reste satisfaisant.',
      ];
      example = a == null ? 'Aucune durée exploitable dans les filtres choisis.' :
        'La moitié des '+number(b)+' simulations mesurées a atteint '+(doc?'R3':'R2')+' en '+number(a)+' minutes ou moins, l’autre moitié en '+number(a)+' minutes ou plus.';
      precision = 'Les pauses sont comprises. Le compteur part du premier affichage de la première question de P1. Un retour arrière ne le remet pas à zéro.';
    } else {
      copy = result;
      example = b ? number(a)+' simulations sur '+number(b)+' initiées, soit '+rate(a,b)+', ont obtenu un résultat en R2.' : noBase;
    }
  }
  if (page === 5) {
    if (title.includes('P0 → P1')) copy = [
      'Part des parcours affichant P0 qui atteignent la première question de P1.',
      'Repérer les difficultés avant le début du questionnaire.',
      'Parcours ayant atteint la première question de P1 ÷ parcours ayant affiché P0 × 100',
      'Si le taux est faible, vérifier la clarté des choix en P0 et l’accès au questionnaire. S’il augmente, suivre ensuite l’accès à R2.',
    ];
    else if (title.includes('permettant')) copy = [
      'Part des résultats R2 qui permettent de compléter un document.',
      'Connaître le volume de situations où une suite opérationnelle est disponible.',
      'Simulations avec document possible en R2 ÷ simulations avec résultat R2 retenu × 100',
      'Une variation peut venir des situations traitées. Examiner les types de résultats avant de conclure à une amélioration ou une dégradation.',
    ];
    else if (title.includes('passage')) copy = completion;
    else if (title.includes('Abandons avant R3')) copy = [
      'Simulations du parcours vérifier et prescrire abandonnées après R2 alors qu’un document était possible, sans R3 correspondant.',
      'Repérer la perte entre une décision obtenue et un document attendu.',
      'Abandons confirmés après R2 avec document possible, sans R3 correspondant ÷ simulations du parcours vérifier et prescrire avec document possible en R2 × 100',
      'Si le taux est élevé, vérifier le bouton de complétion et les questions de P3. S’il baisse, suivre la progression vers R3.',
    ];
    else if (title.includes('Abandons')) copy = abandonBeforeResult;
    else copy = result;
    const ending=title.includes('P0 → P1')?'ont commencé le questionnaire.'
      :title.includes('permettant')?'permettent de compléter un document.'
      :title.includes('passage')?'ont atteint le document correspondant en R3.'
      :title.includes('Abandons')?'ont été abandonnées avant le résultat attendu.'
      :'ont obtenu un résultat en R2.';
    example=b?number(a)+' simulations sur '+number(b)+', soit '+rate(a,b)+', '+ending:noBase;
    precision += ' Le filtre d’intention s’applique au calcul.';
    if (title.includes('Abandons avant R3') && extra.intent !== undefined && extra.intent !== '' && extra.intent !== '1') {
      example='Non applicable à l’intention sélectionnée. Ce bloc concerne le parcours vérifier et prescrire.';
    }
  }
  if(copy===result) precision+=' Une simulation est initiée au premier affichage de la première question de P1. La période porte sur ce démarrage ; les résultats sont suivis jusqu’à la dernière donnée disponible. Les simulations encore en cours restent dans la base sans être automatiquement considérées comme abandonnées.';
  if (!copy) throw new Error('Missing KPI help: '+page+' / '+title);
  return explanation(...copy,example,precision);
}

const states = [
  ['0 et 0 % si la base est supérieure à zéro','Élément applicable, données disponibles, aucun cas observé.'],
  ['Non applicable','Combinaison non applicable selon le référentiel.'],
  ['Non renseigné','Information attendue mais absente d’un résultat.'],
  ['Indisponible','Données insuffisantes pour établir la mesure.'],
  ['Non calculable pour le pourcentage','Aucun cas au dénominateur, donc aucune base pour calculer le taux.'],
];

function tableExample(table) {
  const row=table.rows.find(row=>row.some((value,i)=>i>0&&typeof value==='number'&&value>0)) ?? table.rows[0];
  if (!row) return noRows;
  if (table.key!=='fonts' && table.key!=='usage' && row.at(-1)==null) {
    const base=table.key==='avis'?'affichage du bouton':table.key==='questions'?'parcours exposé à cette question':'simulation de référence';
    return 'Aucun '+base+' pour cette ligne dans les filtres choisis. Son pourcentage est non calculable.';
  }
  const cell=i=>text(row[i]);
  const amount=i=>number(row[i]);
  const share=i=>row[i]==null?'un taux non calculable':percent(row[i]);
  switch(table.key) {
    case 'issues': return cell(0)+' a été obtenu dans '+amount(1)+' simulations, soit '+share(2)+' des résultats retenus en R2.';
    case 'docs': return cell(0)+' a été préparé dans '+amount(1)+' simulations, soit '+share(2)+' des documents retenus en R3.';
    case 'motifs': return cell(1)+' apparaît avec '+cell(0)+' dans '+amount(2)+' simulations, soit '+share(3)+' des résultats R2 du périmètre des issues sélectionnées.';
    case 'mode-issues': return cell(1)+' représente '+amount(2)+' simulations et '+share(3)+' des simulations de l’issue '+cell(0)+'.';
    case 'mode-docs': return cell(1)+' représente '+amount(2)+' simulations et '+share(3)+' des simulations avec le document '+cell(0)+'.';
    case 'usage': {
      const base=table.heads.includes('Service')?2:1;
      return cell(0)+(base===2?' / '+cell(1):'')+' compte '+amount(base)+' simulations initiées, '+amount(base+1)+' résultats R2 et '+amount(base+3)+' documents préparés.';
    }
    case 'eligibility-focus': {
      const base=table.heads.length===5?2:1;
      const label=cell(0)+(base===2?' / '+cell(1):'');
      return row[base]?label+' compte '+amount(base)+' simulations avec résultat R2 : '+amount(base+1)+' éligibles ('+rate(row[base+1],row[base])+') et '+amount(base+2)+' non éligibles ('+rate(row[base+2],row[base])+').'
        :label+' ne compte aucun résultat R2 dans le périmètre. Les volumes sont à zéro et les parts sont non calculables.';
    }
    case 'completion': {
      const base=table.heads.includes('Service')?2:1;
      return cell(0)+(base===2?' / '+cell(1):'')+' compte '+amount(base+2)+' documents préparés pour '+amount(base+1)+' simulations avec document possible en R2, soit '+share(base+3)+'.';
    }
    case 'avis': {
      const offset=table.heads.indexOf('Page');
      return (offset?cell(0)+(offset===2?' / '+cell(1):'')+' sur ':'Sur ')+cell(offset)+', '+amount(offset+2)+' affichages du bouton sur '+amount(offset+1)+' ont reçu au moins un clic, soit '+share(offset+3)+'.';
    }
    case 'fonts': return 'Le champ '+cell(1)+' du document '+cell(0)+' utilise une taille minimale de '+cell(2)+' dans '+amount(3)+' versions imprimables observées.';
    case 'questions': return cell(0)+' a été affichée dans '+amount(1)+' parcours et compte '+amount(2)+' abandons sans réponse validée, soit '+share(3)+'.';
    default: throw new Error('Missing table example: '+table.key);
  }
}

export function tableHelp(table) {
  let copy, columns, precision='';
  const identity=['Établissement auquel les simulations sont rattachées.','Service de cet établissement.'];
  const organizationColumns=table.heads.includes('Établissement')?[identity[0],...(table.heads.includes('Service')?[identity[1]]:[])]:[];
  switch(table.key) {
    case 'issues':
      copy=['Répartition des résultats d’éligibilité retenus en R2.','Comprendre les réponses produites par le simulateur.','Part = simulations de l’issue ÷ simulations avec résultat R2 retenu × 100','Comparer les parts pour repérer un changement de situations traitées. Une part élevée ne suffit pas à juger la qualité du simulateur.'];
      columns=['Type de résultat d’éligibilité.','Simulations ayant obtenu cette issue.','Poids de cette issue parmi tous les résultats R2 retenus.'];
      precision='Une seule issue est retenue par simulation. Les réaffichages ne sont pas additionnés.';
      break;
    case 'docs':
      copy=['Répartition des types de documents préparés et affichés en R3.','Connaître les documents utilisés à la fin du parcours.','Part = simulations du type de document ÷ simulations avec document R3 retenu × 100','Une variation décrit un changement de documents préparés. Comparer avec les résultats R2 et les demandes d’impression ou de téléchargement.'];
      columns=['Type de document préparé.','Simulations ayant affiché ce type de document.','Poids de ce type parmi les documents retenus en R3.'];
      precision='Un type de document retenu par simulation. Un affichage en R3 signifie que le document préparé a été vu.';
      break;
    case 'motifs':
      copy=['Fréquence de chaque motif ou situation associé à un type de résultat R2.','Comprendre les situations qui conduisent aux résultats.','Part = simulations avec le couple issue et motif ÷ simulations R2 dans les issues sélectionnées, avant le filtre Motif × 100','Comparer les motifs pour comprendre les besoins et repérer des évolutions. Une fréquence élevée décrit les cas rencontrés.'];
      columns=['Type de résultat d’éligibilité.','Code et libellé du motif ou de la situation.','Simulations présentant ce couple issue et motif.','Part dans toutes les simulations R2 des issues sélectionnées.'];
      precision='Une simulation peut avoir plusieurs motifs. La somme des parts peut dépasser 100 %. Les filtres de ce tableau agissent uniquement sur ce bloc.';
      break;
    case 'mode-issues':
      copy=['Répartition des modes de transport à l’intérieur de chaque issue R2 avec prise en charge possible.','Comprendre les transports associés à chaque résultat.','Part dans l’issue = simulations du mode et de l’issue ÷ simulations de cette issue avec prise en charge possible × 100','Comparer les modes au sein d’une même issue. Si la répartition change, examiner les situations traitées et la version du simulateur.'];
      columns=['Type de résultat obtenu en R2.','Famille de transport associée au résultat.','Simulations présentant cette issue et ce mode.','Poids du mode parmi les simulations de cette issue.'];
      break;
    case 'mode-docs':
      copy=['Répartition des modes de transport à l’intérieur de chaque type de document R3.','Comprendre les transports associés à chaque document préparé.','Part dans le document = simulations du mode et du document ÷ simulations de ce type de document auxquelles un mode s’applique × 100','Comparer les modes dans un même type de document. Examiner les situations à l’origine des variations.'];
      columns=['Type de document préparé en R3.','Famille de transport associée au document.','Simulations présentant ce document et ce mode.','Poids du mode parmi les simulations avec ce type de document.'];
      break;
    case 'usage':
      copy=['Volumes d’usage et de résultats, par établissement, avec ou sans détail par service.','Repérer les établissements et services qui utilisent le simulateur et ceux qui rencontrent des difficultés.','Chaque colonne compte les simulations distinctes ayant atteint l’étape indiquée.\nAbandons avant R2 = simulations initiées avec abandon confirmé avant tout R2.','Si un service initie des simulations mais obtient peu de résultats, examiner son parcours. Si l’usage progresse, suivre aussi la complétion et les abandons.'];
      columns=[...organizationColumns,'Simulations ayant atteint la première question de P1.','Simulations ayant affiché un résultat R2.','Simulations avec résultat R2 et document possible.','Simulations ayant affiché le document correspondant en R3.','Simulations avec abandon confirmé avant R2.'];
      precision='Une simulation peut apparaître dans plusieurs colonnes. Ces colonnes ne doivent pas être additionnées. Masquer Service regroupe les simulations des services sélectionnés par établissement. Le filtre agit uniquement sur ce tableau. Un établissement déployé dans la période sans aucune simulation a une ligne à zéro, sans service, quand la liste des établissements déployés se lit.';
      break;
    case 'eligibility-focus':
      copy=['Résultats d’éligibilité par établissement, avec ou sans détail par service.','Repérer les volumes et les parts de prise en charge confirmée ou refusée.','Part éligible = simulations R2 éligibles ÷ simulations R2 de la ligne × 100\nPart non éligible = simulations R2 non éligibles ÷ simulations R2 de la ligne × 100','Examiner les motifs et les situations des patients pour comprendre les écarts entre établissements et services.'];
      columns=[identity[0],...(table.heads.length===5?[identity[1]]:[]),'Simulations distinctes ayant affiché R2, quel que soit le résultat.','Simulations avec prise en charge AM confirmée ; part dans les résultats R2 de la ligne.','Simulations avec absence de prise en charge AM confirmée ; part dans les résultats R2 de la ligne.'];
      precision='Une simulation compte une fois selon son résultat retenu. Les statuts manquants ou indisponibles restent dans le total R2 : les deux parts peuvent alors totaliser moins de 100 %. Masquer Service regroupe les simulations des services sélectionnés par établissement. Ce filtre agit uniquement sur ce tableau. La cohorte d’entrée P0 de la page est conservée. Un établissement déployé dans la période sans aucune simulation a une ligne à zéro, sans service, quand la liste des établissements déployés se lit.';
      break;
    case 'completion':
      copy=[...completion];
      columns=[...organizationColumns,'Simulations ayant affiché R2.','Simulations R2 permettant de compléter un document.','Simulations du groupe précédent ayant affiché le R3 correspondant.','Part des simulations avec document possible ayant atteint le R3 correspondant.'];
      precision='Le numérateur fait partie du dénominateur. Masquer Service regroupe les effectifs des services sélectionnés par établissement, puis recalcule le taux ; aucune moyenne des pourcentages. Les filtres Service et Intention de ce bloc agissent uniquement sur ce tableau.';
      break;
    case 'avis':
      copy=['Part des affichages du bouton « Donner mon avis » ayant reçu au moins un clic, par écran.','Mesurer l’engagement envers le retour d’expérience.','Taux de clic = affichages ayant reçu au moins un clic ÷ affichages du bouton × 100','Si le taux est faible, vérifier la visibilité et l’accès au formulaire. S’il est élevé, examiner aussi la pertinence des avis recueillis.'];
      columns=[...organizationColumns,'Écran sur lequel le bouton a été proposé.','Nombre d’affichages réels du bouton.','Affichages ayant reçu au moins un clic.','Part des affichages ayant reçu au moins un clic.'];
      precision='Plusieurs clics sur un même affichage comptent une seule fois.'+(organizationColumns.length?' Masquer Service regroupe les affichages et affichages cliqués des services sélectionnés par établissement et par écran, puis recalcule le taux. Ce filtre agit uniquement sur ce tableau.':'');
      break;
    case 'fonts':
      copy=['Tailles minimales utilisées dans chaque champ rempli des documents dont l’impression a été demandée.','Repérer les champs où le texte devient difficile à lire.','Rendus observés = versions distinctes du document avec ce champ rempli à cette taille minimale et une demande d’impression','Si les petites tailles sont fréquentes, revoir la place disponible et la longueur du contenu. Suivre la baisse de ces cas après correction.'];
      columns=['Type de document généré.','Champ rempli dans le document.','Plus petite taille réellement utilisée dans ce champ, en points.','Versions distinctes du document présentant ce champ à cette taille.'];
      precision='Une version du document compte une fois par champ. Une nouvelle version modifiée compte si son impression est demandée. Les textes fixes sont exclus.';
      break;
    case 'questions':
      copy=['Questions et sous-questions auxquelles un abandon confirmé est attribué, sans réponse validée.','Identifier les questions qui empêchent le plus souvent d’avancer.','Taux d’arrêt = parcours avec abandon confirmé sur cette question, sans réponse validée ÷ parcours exposés à cette question × 100','Examiner d’abord les taux élevés avec suffisamment d’expositions. Clarifier les questions concernées, puis suivre les volumes et les taux après modification.'];
      columns=['Code et libellé de la question ou sous-question.','Parcours ayant réellement affiché la question applicable.','Parcours avec abandon confirmé attribué à cette question, sans réponse validée.','Part des parcours exposés qui se sont arrêtés sans réponse validée.'];
      precision='Chaque question compte une fois par parcours, même après plusieurs retours. Les questions sautées sont exclues. Top 40 affiche au plus 40 lignes disponibles après les filtres.';
      break;
    default: throw new Error('Missing table help: '+table.key);
  }
  return {...explanation(...copy,tableExample(table),precision), ...(table.heads.length?{columns:table.heads.map((title,i)=>[title,columns[i]])}:{}), states};
}

export function modeDistributionHelp(rows,screen) {
  const prescription=screen==='R3';
  const base=prescription?'simulations avec document affiché en R3 auxquelles un mode s’applique'
    :'simulations avec résultat R2 et prise en charge possible';
  const sample=rows.find(([,count])=>count>0);
  const example=sample?sample[0]+' représente '+number(sample[1])+' simulations, soit '+percent(sample[2])+' des '+base+'.':noBase;
  return explanation(
    'Répartition des modes de transport parmi les '+base+'.',
    prescription?'Comprendre les modes associés aux documents préparés.':'Comprendre les modes associés aux résultats d’éligibilité.',
    'Part du mode = simulations du mode en '+screen+' ÷ '+base+' × 100',
    'Le segment indique la part du mode et le tableau donne son effectif.',
    example,
    'Chaque simulation appartient à une catégorie. « Trajets mixtes » regroupe les combinaisons explicites de modes. « Mode non renseigné » désigne une information attendue mais absente.'
  );
}

export function funnelHelp(prescription, {stages, counts, start}) {
  const base=counts[start], end=counts.at(-1), lastStage=stages.at(-1);
  return explanation(
    prescription?'Passage des simulations d’un résultat R2 avec document possible jusqu’au document correspondant en R3.':'Passage des parcours de l’écran d’entrée P0 jusqu’au résultat d’éligibilité R2.',
    'Repérer les transitions où le plus de parcours cessent de progresser.',
    'Conversion depuis le départ = simulations à l’étape ÷ simulations à la première étape affichée × 100\nPassage depuis l’étape précédente = simulations à l’étape ÷ simulations à l’étape précédente × 100\nHachures = effectif précédent − effectif de l’étape',
    'Si une transition perd beaucoup de parcours, examiner l’écran et les actions correspondants. Si le passage progresse, vérifier que le résultat final progresse aussi.',
    base?number(end)+' simulations sur '+number(base)+' au départ visible atteignent « '+lastStage+' », soit '+rate(end,base)+'.':noBase,
    'Une étape de question est atteinte uniquement à son affichage réel, une fois par simulation. La dernière question est celle prévue pour la branche et la version suivies, même si sa réponse n’est pas validée ; ce n’est pas simplement la dernière question consultée avant un arrêt. Les questions sautées ne sont pas comptées comme affichées. Le bleu plein représente les étapes atteintes. Les hachures représentent un passage non observé, qui peut inclure des parcours encore en cours, et non un abandon confirmé. Changer l’étape de départ change la base à 100 %.'
  );
}

export function retentionHelp({volume, action, points, prefix}) {
  const point=points.find(p=>p.offset>0&&p.observed);
  const example=!point ? 'Aucun intervalle de retour complet ne peut être lu avec les filtres choisis.'
    : volume ? 'À '+prefix+'+'+point.offset+', '+number(point.count)+' retours ont été observés pour l’action « '+action+' ».'
      : 'À '+prefix+'+'+point.offset+', '+number(point.returned)+' établissements sur '+number(point.observed)+' observables ont refait l’action « '+action+' », soit '+rate(point.returned,point.observed)+'.';
  return explanation(
    volume?'Nombre de fois où les établissements répètent l’action sélectionnée après sa première occurrence observée.':'Part des établissements qui répètent l’action sélectionnée après sa première occurrence observée.',
    'Savoir si les établissements réutilisent le simulateur au fil du temps.',
    volume?'Nombre de retours = nouvelles occurrences de la même action après la première, dans chaque intervalle'
      :'Rétention à l’intervalle = établissements ayant refait l’action ÷ établissements disposant d’un recul suffisant pour cet intervalle × 100',
    'Si les retours diminuent, vérifier les besoins des établissements et les obstacles à la réutilisation. S’ils augmentent, suivre aussi les résultats obtenus lors de ces retours.',
    example,
    'Le départ correspond à la première action observée dans l’historique filtré. Seuls les établissements dont ce départ est dans la période sont inclus. J, S, M et T désignent les jours, semaines, mois et trimestres. Chaque intervalle mesure le retour pendant cet intervalle. La base de rétention est de 100 % au départ. Les intervalles incomplets sont exclus du taux. Pour un seul établissement, la vue affiche le nombre de retours.'
  );
}

export function intentionsHelp(rows) {
  const [title,count,part]=rows.find(row=>row[1]>0)??rows[0];
  return explanation(
    'Répartition des simulations initiées selon l’intention choisie en P0.',
    'Comprendre si les prescripteurs viennent chercher une réponse ou préparer aussi un document.',
    'Part d’une intention = simulations initiées avec cette intention ÷ simulations initiées dans le périmètre × 100',
    'Utiliser les parts pour adapter le parcours et les contenus aux besoins. Une intention plus fréquente décrit la demande des utilisateurs.',
    part==null?noBase:number(count)+' simulations, soit '+percent(part)+', ont commencé avec l’intention « '+title+' ».',
    'L’intention initiale est conservée, même si le prescripteur complète ensuite un document. Une intention isolée par le filtre global représente 100 % du périmètre filtré.'
  );
}

export function establishmentOutcomeHelp(screen,{total,withResult,withoutResult}) {
  const event=screen==='R3'?'affiché un document préparé en R3':'obtenu un résultat d’éligibilité en R2';
  return explanation(
    'Répartition des établissements ayant initié une simulation en P1 selon qu’ils ont ou non '+event+'.',
    'Mesurer l’accès au résultat parmi les établissements qui commencent réellement le questionnaire.',
    'Base = établissements distincts avec au moins une simulation initiée en P1\nPart avec résultat = établissements de cette base ayant obtenu le résultat ÷ base × 100\nSans résultat = base − établissements avec résultat',
    'Si la part sans résultat est élevée, examiner les étapes et les abandons. Elle peut aussi inclure des simulations encore en cours.',
    total?number(withResult)+' établissements sur '+number(total)+', soit '+rate(withResult,total)+', ont '+event+'. '+(withoutResult?number(withoutResult)+' établissements n’ont pas encore atteint ce résultat.':'Tous les établissements du périmètre ont atteint ce résultat.'):noBase,
    'Un établissement compte une seule fois, quel que soit son nombre de simulations. La base concerne les établissements ayant affiché la première question de P1 dans la cohorte des parcours entrés en P0 pendant la période. Les filtres du haut s’appliquent. R2 désigne un résultat, y compris négatif ; R3 désigne le document correspondant effectivement affiché.'
  );
}

export function fontSizeHelp(rows, total) {
  const [title,count,part]=rows.find(row=>row[1]>0)??rows[0];
  return explanation(
    'Répartition des versions de documents selon la plus petite taille utilisée dans leurs champs remplis.',
    'Repérer les documents dont le texte risque de devenir difficile à lire.',
    'Pour chaque version imprimable avec demande d’impression, retenir la plus petite taille des champs remplis.\nPart = versions de la classe ÷ versions avec mesure complète × 100\nClasses = 9 pt ou plus · 8 à moins de 9 pt · 7 à moins de 8 pt · moins de 7 pt',
    'Si les classes les plus petites augmentent, ajuster la mise en page et la longueur des contenus. Si elles diminuent, vérifier que toutes les informations restent lisibles.',
    part==null?noBase:number(count)+' versions sur '+number(total)+', soit '+percent(part)+', ont leur plus petite taille dans la classe « '+title+' ».',
    'Une même version du document compte une fois, même après plusieurs demandes d’impression. Une version modifiée peut compter à nouveau. Les textes fixes sont exclus. Les parts utilisent uniquement les versions dont les mesures sont complètes.'
  );
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

export function helpMarkup(help) {
  const paragraph=(title,body,cls='')=>'<section><h3>'+title+'</h3><p class="'+cls+'">'+escapeHtml(body)+'</p></section>';
  return paragraph('Définition :',help.definition)
    +paragraph('Explication de la valeur du KPI :',help.value)
    +paragraph('Formule :',help.formula,'help-formula')
    +paragraph('Interprétation',help.interpretation)
    +paragraph('Exemple de lecture :',help.example,'help-example')
    +(help.precision?paragraph('Précisions',help.precision):'')
    +(help.columns?'<section><h3>Lecture des colonnes</h3><dl>'+help.columns.map(([name,description])=>'<div><dt>'+escapeHtml(name)+'</dt><dd>'+escapeHtml(description)+'</dd></div>').join('')+'</dl></section>':'')
    +(help.states?'<section><h3>Comprendre les états affichés</h3><dl>'+help.states.map(([name,description])=>'<div><dt>'+escapeHtml(name)+'</dt><dd>'+escapeHtml(description)+'</dd></div>').join('')+'</dl></section>':'');
}
