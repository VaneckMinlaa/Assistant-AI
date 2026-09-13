export type KnowledgeSeed = {
  id: string;
  slug: string;
  title: string;
  category: string;
  body: string;
  locale: string;
};

export const KNOWLEDGE_SEED: KnowledgeSeed[] = [
  {
    id: 'kb-markets-douala',
    slug: 'marches-douala',
    title: 'Marchés de Douala — jours indicatifs',
    category: 'marches',
    locale: 'fr-CM',
    body:
      'Marché Central (Akwa) : ouvert tous les jours. Marché Deïdo : fruits et légumes tôt le matin. Marché New Bell : vivres et produits frais. Vérifiez toujours les prix du jour — ils varient selon la saison.',
  },
  {
    id: 'kb-cni',
    slug: 'procedure-cni',
    title: 'Procédure indicative CNI (Cameroun)',
    category: 'admin',
    locale: 'fr-CM',
    body:
      'Pour une carte nationale d’identité : rassemblez acte de naissance, justificatif de domicile, photos d’identité, et présentez-vous au centre d’identification compétent. Les délais et frais évoluent — confirmez auprès de l’administration locale avant de vous déplacer.',
  },
  {
    id: 'kb-ndole',
    slug: 'recette-ndole',
    title: 'Recette simple — Ndolé',
    category: 'cuisine',
    locale: 'fr-CM',
    body:
      'Ingrédients : feuilles de ndolé bien lavées, arachides, viande ou poisson, crevettes, oignon, huile. Faire revenir oignon et viande, ajouter arachides mixées, puis les feuilles. Laisser mijoter. Servir avec plantain, bobolo ou riz.',
  },
  {
    id: 'kb-palu',
    slug: 'sante-paludisme-triage',
    title: 'Triage indicatif — fièvre / paludisme',
    category: 'sante',
    locale: 'fr-CM',
    body:
      'Fièvre, frissons, maux de tête : consultez un centre de santé rapidement, surtout enfants et femmes enceintes. Ceci n’est pas un diagnostic. En urgence (convulsions, difficulté à respirer), allez immédiatement à l’hôpital.',
  },
  {
    id: 'kb-eneo',
    slug: 'payer-facture-eneo',
    title: 'Payer une facture ENEO (indicatif)',
    category: 'admin',
    locale: 'fr-CM',
    body:
      'Vous pouvez souvent payer via Mobile Money (Orange Money / MTN MoMo) ou agences partenaires. Ayez votre numéro de compteur / référence facture. V.A.N.E.C.K. peut vous guider dans l’app Mobile Money après confirmation.',
  },
  {
    id: 'kb-ussd-om',
    slug: 'ussd-orange-money',
    title: 'USSD Orange Money (indicatif)',
    category: 'mobile_money',
    locale: 'fr-CM',
    body:
      'Les codes USSD varient selon l’opérateur et le pays. Exemple fréquent Cameroun Orange : #150#. Ne partagez jamais votre code secret. Toute transaction initiée par V.A.N.E.C.K. exige votre confirmation.',
  },
];
