import type { StandardCategoryId, StandardCategoryMeta, StandardClause } from '../data/standardsLibrary';
import type { AppLang } from './types';

export const STANDARD_CATEGORIES_I18N: Record<
  AppLang,
  Record<StandardCategoryId, { title: string; subtitle: string; issuingBody: string; researchFocus: string }>
> = {
  ar: {
    osha_1926: {
      title: 'مواصفة أوشا للإنشاءات والتشييد',
      subtitle: 'معايير السلامة الميدانية لمواقع البناء والحفر والعمل على الارتفاعات',
      issuingBody: 'إدارة السلامة والصحة المهنية الأمريكية (OSHA)',
      researchFocus: 'السقالات، الحماية من السقوط، الحفريات، والكهرباء الإنشائية',
    },
    osha_1910: {
      title: 'مواصفة أوشا للصناعات العامة',
      subtitle: 'معايير تشغيل المصانع والمستودعات وعزل مصادر الطاقة والمخاطر الكيميائية',
      issuingBody: 'إدارة السلامة والصحة المهنية الأمريكية (OSHA)',
      researchFocus: 'عزل الطاقة LOTO، حراسة الآلات، وتصنيف المواد الخطرة HazCom',
    },
    iso_45001: {
      title: 'نظام إدارة السلامة والصحة المهنية',
      subtitle: 'المتطلبات المؤسسية لإدارة المخاطر ومشاركة العاملين والتدقيق والتحسين المستمر',
      issuingBody: 'المنظمة الدولية للمعايير (ISO)',
      researchFocus: 'تقييم المخاطر HIRA، القيادة والمشاركة، وإجراءات الطوارئ',
    },
    iso_14001: {
      title: 'نظام الإدارة البيئية',
      subtitle: 'ضبط الأثر البيئي للعمليات الصناعية والإنشائية وإدارة النفايات والانبعاثات',
      issuingBody: 'المنظمة الدولية للمعايير (ISO)',
      researchFocus: 'الجوانب البيئية، منع التلوث، وإدارة الانسكابات والنفايات الخطرة',
    },
    nfpa: {
      title: 'معايير الوقاية من الحريق والطوارئ',
      subtitle: 'كود السلامة من الحرائق ومسالك الهروب وتصنيف أنظمة الإطفاء والمواد الخطرة',
      issuingBody: 'الجمعية الوطنية للوقاية من الحرائق (NFPA)',
      researchFocus: 'كود سلامة الأرواح NFPA 101، طفايات الحريق NFPA 10، ولوحة NFPA 704',
    },
    iso_20001: {
      title: 'حوكمة الجودة وإدارة العمليات المؤسسية',
      subtitle: 'ضبط الاعتمادية واستمرارية العمليات والخدمات التشغيلية المرتبطة بالسلامة',
      issuingBody: 'أطر الحوكمة وإدارة الخدمات والعمليات المؤسسية',
      researchFocus: 'اتفاقيات مستوى الأمان SLA، إدارة التغيير والحوادث التشغيلية الحرجة',
    },
  },
  en: {
    osha_1926: {
      title: 'OSHA Construction Standards',
      subtitle: 'Field safety standards for construction sites, excavation, scaffolding, and working at heights',
      issuingBody: 'Occupational Safety and Health Administration (OSHA)',
      researchFocus: 'Scaffolding, Fall Protection, Excavations & Construction Electrical',
    },
    osha_1910: {
      title: 'OSHA General Industry Standards',
      subtitle: 'Plant, warehouse, energy isolation (LOTO), machine guarding & chemical hazard standards',
      issuingBody: 'Occupational Safety and Health Administration (OSHA)',
      researchFocus: 'LOTO Energy Isolation, Machine Guarding & HazCom / SDS',
    },
    iso_45001: {
      title: 'ISO 45001 OH&S Management System',
      subtitle: 'Organizational requirements for HIRA risk management, worker participation, audits & improvement',
      issuingBody: 'International Organization for Standardization (ISO)',
      researchFocus: 'HIRA Risk Assessment, Leadership & Participation, Emergency Readiness',
    },
    iso_14001: {
      title: 'ISO 14001 Environmental Management',
      subtitle: 'Controlling environmental impact of industrial & construction operations, waste & emissions',
      issuingBody: 'International Organization for Standardization (ISO)',
      researchFocus: 'Environmental Aspects, Pollution Prevention & Spill Control',
    },
    nfpa: {
      title: 'NFPA Fire Protection & Life Safety',
      subtitle: 'Fire codes, emergency egress routes, extinguishers, sprinkler systems & hazardous materials',
      issuingBody: 'National Fire Protection Association (NFPA)',
      researchFocus: 'NFPA 101 Life Safety, NFPA 10 Extinguishers & NFPA 704 Diamond',
    },
    iso_20001: {
      title: 'ISO 20001 Operational & Service Governance',
      subtitle: 'Reliability governance, business continuity & safety-critical operational service controls',
      issuingBody: 'Enterprise Service & Operational Governance Frameworks',
      researchFocus: 'Safety SLAs, Management of Change (MOC) & Critical Incident Governance',
    },
  },
  fr: {
    osha_1926: {
      title: 'Normes OSHA Construction & BTP',
      subtitle: 'Normes terrain pour les chantiers, fouilles, échafaudages et travaux en hauteur',
      issuingBody: 'Occupational Safety and Health Administration (OSHA)',
      researchFocus: 'Échafaudages, Antichute, Fouilles & Électricité de Chantier',
    },
    osha_1910: {
      title: 'Normes OSHA Industrie Générale',
      subtitle: 'Normes pour usines, entrepôts, consignation LOTO, protection machines et chimie',
      issuingBody: 'Occupational Safety and Health Administration (OSHA)',
      researchFocus: 'Consignation LOTO, Protection des Machines & HazCom / SDS',
    },
    iso_45001: {
      title: 'Système de Management SST ISO 45001',
      subtitle: 'Exigences pour l’évaluation des risques HIRA, participation des travailleurs et audits',
      issuingBody: 'Organisation Internationale de Normalisation (ISO)',
      researchFocus: 'Évaluation HIRA, Leadership & Participation, Préparation aux Urgences',
    },
    iso_14001: {
      title: 'Management Environnemental ISO 14001',
      subtitle: 'Maîtrise des impacts environnementaux, prévention de la pollution et gestion des déchets',
      issuingBody: 'Organisation Internationale de Normalisation (ISO)',
      researchFocus: 'Aspects Environnementaux, Prévention Pollution & Déversements',
    },
    nfpa: {
      title: 'Normes Incendie & Urgences NFPA',
      subtitle: 'Codes incendie, issues de secours, extincteurs, sprinkleurs et matières dangereuses',
      issuingBody: 'National Fire Protection Association (NFPA)',
      researchFocus: 'NFPA 101 Sécurité des Personnes, NFPA 10 Extincteurs & NFPA 704',
    },
    iso_20001: {
      title: 'Gouvernance Qualité & Opérations ISO 20001',
      subtitle: 'Continuité d’activité, maîtrise des changements et gouvernance des incidents critiques',
      issuingBody: 'Référentiels de Gouvernance des Services & Opérations',
      researchFocus: 'Niveaux de Sécurité SLA, Gestion du Changement & Incidents Critiques',
    },
  },
};

interface ClauseOverride {
  title: string;
  audienceTag: string;
  translation: string;
  simpleExplanation: string;
  technicalExplanation: string;
  fieldChecklist: string[];
}

const CLAUSE_OVERRIDES: Record<'en' | 'fr', Record<string, ClauseOverride>> = {
  en: {
    'std-osha1926-501': {
      title: 'Duty to Provide Fall Protection Systems on Construction Sites',
      audienceTag: 'Construction Sites · Working at Heights',
      translation:
        'Each employee on a walking/working surface with an unprotected side or edge 6 feet (1.8 m) or more above a lower level shall be protected from falling by guardrail systems, safety net systems, or personal fall arrest systems (PFAS).',
      simpleExplanation:
        'Anyone working on a construction edge higher than 1.8 meters without a barrier risks a fatal fall. A sturdy guardrail or a properly anchored safety harness is mandatory before work begins.',
      technicalExplanation:
        '29 CFR 1926.501 enforces the 6-foot (1.83 m) trigger height across unprotected edges, roof openings, and steep/low-slope roofs. Prioritize engineering Guardrails (200 lb top rail load) or Fall Restraint before PFAS (5,000 lb anchor per worker) with total fall clearance calculation and rescue plan.',
      fieldChecklist: [
        'Verify 3-part guardrails (top rail 107 cm, mid-rail, toe-board) on all open edges and floor holes.',
        'Inspect harnesses and shock-absorbing lanyards for cuts or fraying before every shift.',
        'Calculate total fall clearance below the anchor point to avoid ground impact.',
        'Document a rapid rescue plan to prevent Suspension Trauma.',
      ],
    },
    'std-osha1926-451': {
      title: 'General Engineering Requirements for Scaffold Design & Use',
      audienceTag: 'Elevated Work · Field Scaffolding',
      translation:
        'Each scaffold and scaffold component shall support without failure its own weight and at least 4 times the maximum intended load, with fully planked platforms inspected daily by a Competent Person.',
      simpleExplanation:
        'Scaffolds must be strong enough to hold 4x their intended load on firm ground, fully planked with no gaps, and inspected daily by a qualified supervisor before anyone climbs.',
      technicalExplanation:
        '29 CFR 1926.451 requires a 4:1 safety factor for supported scaffolds (6:1 for suspension ropes), building tie-ins when height-to-base ratio exceeds 4:1, Base Plates & Mudsills, fall protection from 10 ft (3 m), and color-coded inspection tags signed by a Competent Person.',
      fieldChecklist: [
        'Verify level ground with Mudsills and Base Plates under every standard.',
        'Confirm full horizontal/diagonal bracing and building ties at required intervals.',
        'Ensure full platform planking (gaps <= 2.5 cm) and safe access ladder.',
        'Check today’s Green Scaffold Tag signed by the Competent Person.',
      ],
    },
    'std-osha1926-651': {
      title: 'Safety Requirements for Excavations, Trenches, Gas Testing & Utilities',
      audienceTag: 'Excavation & Trenching · Buried Utilities',
      translation:
        'Prior to opening an excavation, underground utility installations shall be located, safe egress provided every 25 ft at >= 4 ft depth, walls shored or sloped >= 5 ft, and atmospheres tested.',
      simpleExplanation:
        'Digging can hit buried power cables or gas lines, and trench walls can collapse without warning. Scan utilities first, keep ladders close, and shore the trench walls.',
      technicalExplanation:
        '29 CFR 1926.651 & 1926.652 mandate soil classification (Type A, B, C) by a Competent Person for Sloping, Shoring, or Trench Boxes at >= 5 ft (1.5 m), ladders within 25 ft (7.6 m) at >= 4 ft (1.2 m) depth, and keeping spoil piles >= 2 ft (60 cm) back from the edge.',
      fieldChecklist: [
        'Approve Excavation Permit after electromagnetic utility scanning for power, gas & water lines.',
        'Keep spoil piles and heavy equipment at least 60 cm away from the trench edge.',
        'Install shoring, sloping, or a Trench Box for all excavations >= 1.5 m deep.',
        'Verify egress ladder extends 1 m above the edge and is within 7.6 m of every worker.',
      ],
    },
    'std-osha1910-147': {
      title: 'Control of Hazardous Energy — Lockout / Tagout (LOTO)',
      audienceTag: 'Factories & Workshops · Electrical & Mechanical Maintenance',
      translation:
        'Employers shall establish an energy control program ensuring machines are isolated from all hazardous energy sources and rendered inoperative via personal locks and tags before servicing or maintenance.',
      simpleExplanation:
        'Before repairing any machine, turn off all power/pressure sources, lock each isolator with your own personal padlock and key, and test the start button to prove zero energy.',
      technicalExplanation:
        '29 CFR 1910.147 covers electrical, hydraulic, pneumatic, thermal, and stored energy. Requires the 6-step LOTO sequence: Prepare, Shut down, Isolate, Apply personal Lock & Tag, Release stored energy, and Verify Zero Energy (Try Out). Group work uses multi-lock Hasps ("One Worker = One Lock = One Key").',
      fieldChecklist: [
        'Identify all primary and secondary energy sources (electrical, pneumatic, hydraulic, gravity).',
        'Apply personal padlock + Danger Tag for every technician using a Hasp.',
        'Bleed residual pressure and discharge capacitors.',
        'Perform Try-Out / Voltage Test to verify zero energy before touching equipment.',
      ],
    },
    'std-iso45001-612': {
      title: 'Hazard Identification and Assessment of Risks & Opportunities (HIRA)',
      audienceTag: 'Management Systems · Proactive Risk Assessment',
      translation:
        'The organization shall establish, implement and maintain ongoing proactive processes for hazard identification (HIRA) considering routine/non-routine activities, human factors, and emergency situations.',
      simpleExplanation:
        'Every workplace must continuously spot hazards before accidents occur—not just once a year—covering normal tasks, maintenance, emergencies, and contractors.',
      technicalExplanation:
        'ISO 45001 Clause 6.1.2 mandates proactive hazard identification across infrastructure, equipment, materials, human factors, shift patterns, and external contractors, feeding directly into Hierarchy of Controls planning (Clause 8.1.2).',
      fieldChecklist: [
        'Include routine operations, shutdown maintenance, and non-routine tasks in HIRA.',
        'Involve frontline workers directly in identifying practical hazards.',
        'Update HIRA immediately after any near-miss, process change, or new machinery.',
        'Link high-risk items directly to engineering control action plans.',
      ],
    },
    'std-nfpa-101': {
      title: 'Life Safety Code — Egress Routes & Emergency Exit Requirements',
      audienceTag: 'Fire Prevention · Buildings & Facilities',
      translation:
        'Means of egress shall be continuously maintained free of all obstructions or impediments to full instant use in case of fire or other emergency, with illuminated exit signs and outward-swinging panic doors.',
      simpleExplanation:
        'Emergency exits and hallways must never be locked with chains or blocked by boxes. During a fire, exit doors must push outward easily and lead straight to a safe assembly point.',
      technicalExplanation:
        'NFPA 101 Chapter 7 specifies minimum egress width (typically >= 91.5 cm / 36 in), maximum travel distance to exits, emergency lighting (>= 10.8 lux for 90 minutes), panic hardware opening in the direction of egress travel, and unobstructed discharge paths.',
      fieldChecklist: [
        'Inspect all corridors and exit doors daily to confirm zero storage or obstructions.',
        'Test illuminated Exit signs and emergency backup lighting monthly.',
        'Ensure panic bars push open smoothly outward with no chains or padlocks.',
        'Verify directional signage leads clearly to the outdoor Assembly Point.',
      ],
    },
  },
  fr: {
    'std-osha1926-501': {
      title: 'Obligation de Protection contre les Chutes sur les Chantiers BTP',
      audienceTag: 'Chantiers BTP · Travail en Hauteur',
      translation:
        'Chaque travailleur évoluant sur une surface présentant un bord non protégé à 6 pieds (1,8 m) ou plus au-dessus d’un niveau inférieur doit être protégé par garde-corps, filets de sécurité ou harnais antichute (PFAS).',
      simpleExplanation:
        'Travailler au-dessus de 1,8 mètre sans garde-corps expose à une chute mortelle. Un garde-corps réglementaire ou un harnais correctement ancré est obligatoire avant tout travail.',
      technicalExplanation:
        'La norme 29 CFR 1926.501 fixe le seuil à 1,83 m pour bords ouverts et toitures. Privilégier les garde-corps (résistance 200 lb) ou la retenue avant le système antichute PFAS (ancrage 5 000 lb/travailleur) avec calcul du tirant d’air et plan de secours.',
      fieldChecklist: [
        'Vérifier les garde-corps complets (lisse 107 cm, sous-lisse, plinthe) sur tous les bords.',
        'Inspecter les harnais et longes absorbeurs d’énergie avant chaque poste.',
        'Calculer le tirant d’air total sous le point d’ancrage.',
        'Documenter un plan de sauvetage rapide contre le traumatisme de suspension.',
      ],
    },
    'std-osha1926-451': {
      title: 'Exigences Techniques pour la Conception et l’Utilisation des Échafaudages',
      audienceTag: 'Travaux en Hauteur · Échafaudages',
      translation:
        'Chaque échafaudage doit supporter son propre poids plus au moins 4 fois la charge maximale prévue, avec des planchers complets inspectés quotidiennement par une personne compétente.',
      simpleExplanation:
        'L’échafaudage doit reposer sur un sol ferme, supporter 4 fois sa charge utile, avoir un plancher jointif et être contrôlé chaque matin avant l’accès.',
      technicalExplanation:
        '29 CFR 1926.451 impose un coefficient de sécurité de 4:1 (6:1 pour câbles de suspension), amarrage au bâtiment au-delà d’un ratio hauteur/base 4:1, semelles et vérins, garde-corps dès 3 m et étiquetage couleur quotidien.',
      fieldChecklist: [
        'Vérifier la planéité du sol, semelles de répartition et plaques d’appui.',
        'Contrôler le contreventement horizontal/diagonal et les amarrages.',
        'Assurer un plancher complet sans espace > 2,5 cm et un accès sécurisé.',
        'Vérifier l’étiquette verte datée et signée par la personne compétente.',
      ],
    },
    'std-osha1926-651': {
      title: 'Sécurité des Fouilles et Tranchées, Détection de Gaz et Réseaux Enterrés',
      audienceTag: 'Fouilles & Tranchées · Réseaux Enterrés',
      translation:
        'Avant toute fouille, localiser les réseaux enterrés, prévoir une issue tous les 7,6 m dès 1,2 m de profondeur, blinder ou taluter dès 1,5 m et contrôler l’atmosphère.',
      simpleExplanation:
        'Creuser peut heurter un câble ou une conduite de gaz, et les parois peuvent s’effondrer. Repérez les réseaux avant de creuser, installez des échelles et blindez les parois.',
      technicalExplanation:
        '29 CFR 1926.651 & 1926.652 exigent la classification des sols (Type A, B, C) pour talutage ou blindage (Trench Box) à >= 1,5 m, des échelles à <= 7,6 m dès 1,2 m et le maintien des déblais à >= 60 cm du bord.',
      fieldChecklist: [
        'Valider le permis de fouille après détection électromagnétique des réseaux.',
        'Éloigner les déblais et engins à au moins 60 cm du bord de tranchée.',
        'Installer blindage ou talutage conforme dès 1,5 m de profondeur.',
        'Vérifier l’échelle dépassant de 1 m à moins de 7,6 m de tout opérateur.',
      ],
    },
    'std-osha1910-147': {
      title: 'Maîtrise des Énergies Dangereuses — Consignation LOTO',
      audienceTag: 'Usines & Ateliers · Maintenance Électrique & Mécanique',
      translation:
        'L’employeur doit mettre en œuvre un programme garantissant l’isolement de toute source d’énergie dangereuse par cadenas et étiquette personnels avant toute intervention.',
      simpleExplanation:
        'Avant de réparer une machine, coupez toutes les énergies, posez votre cadenas personnel dont vous seul gardez la clé, puis testez la mise en marche pour confirmer l’absence d’énergie.',
      technicalExplanation:
        '29 CFR 1910.147 couvre les énergies électrique, hydraulique, pneumatique et résiduelle en 6 étapes incluant la vérification d’absence d’énergie (Try Out) et les moraillons multipoints (Hasp).',
      fieldChecklist: [
        'Identifier toutes les sources d’énergie primaires et accumulées.',
        'Poser un cadenas et une étiquette personnels par intervenant sur un moraillon.',
        'Purger les pressions résiduelles et décharger les condensateurs.',
        'Effectuer un essai de démarrage / VAT pour confirmer l’énergie zéro.',
      ],
    },
    'std-iso45001-612': {
      title: 'Identification des Dangers et Évaluation des Risques & Opportunités (HIRA)',
      audienceTag: 'Systèmes de Management · Évaluation Proactive',
      translation:
        'L’organisme doit établir et tenir à jour des processus proactifs continus d’identification des dangers (HIRA) couvrant activités habituelles, inhabituelles et situations d’urgence.',
      simpleExplanation:
        'Chaque site doit identifier les risques en continu avant l’accident : tâches courantes, maintenance exceptionnelle, facteurs humains et sous-traitants.',
      technicalExplanation:
        'La clause ISO 45001 6.1.2 exige l’analyse des dangers liés aux équipements, matières, facteurs humains et sous-traitants, alimentant directement la hiérarchie des mesures de prévention (8.1.2).',
      fieldChecklist: [
        'Inclure opérations courantes, arrêts techniques et tâches non routinières.',
        'Impliquer les opérateurs de terrain dans l’identification des dangers.',
        'Actualiser l’analyse HIRA après chaque presqu’accident ou changement.',
        'Relier chaque risque élevé à un plan de contrôle technique.',
      ],
    },
    'std-nfpa-101': {
      title: 'Code de Sécurité des Personnes — Issues et Dégagements d’Urgence',
      audienceTag: 'Prévention Incendie · Bâtiments & Sites',
      translation:
        'Les dégagements d’évacuation doivent rester constamment libres de tout obstacle pour un usage immédiat, avec éclairage de sécurité et portes ouvrant vers l’extérieur.',
      simpleExplanation:
        'Les couloirs et sorties de secours ne doivent jamais être encombrés ou cadenassés. En cas d’incendie, les portes doivent s’ouvrir vers l’extérieur vers le point de rassemblement.',
      technicalExplanation:
        'NFPA 101 Chapitre 7 fixe la largeur minimale (>= 91,5 cm), les distances maximales de parcours, l’éclairage de secours (>= 10,8 lux pendant 90 min) et les barres antipanique ouvrant dans le sens de l’évacuation.',
      fieldChecklist: [
        'Vérifier chaque jour l’absence de stockage dans les couloirs et issues.',
        'Tester mensuellement les blocs autonomes d’éclairage de sécurité.',
        'Contrôler l’ouverture fluide des barres antipanique sans chaînes ni cadenas.',
        'Vérifier la signalétique claire jusqu’au point de rassemblement extérieur.',
      ],
    },
  },
};

export function getLocalizedStandardCategory(
  cat: StandardCategoryMeta,
  lang: AppLang,
): StandardCategoryMeta {
  if (lang === 'ar') return cat;
  const ov = STANDARD_CATEGORIES_I18N[lang]?.[cat.id];
  if (!ov) return cat;
  return {
    ...cat,
    titleAr: ov.title,
    subtitleAr: ov.subtitle,
    issuingBody: ov.issuingBody,
    researchFocus: ov.researchFocus,
  };
}

export function getLocalizedStandardClause(
  clause: StandardClause,
  lang: AppLang,
): StandardClause {
  if (lang === 'ar') return clause;
  const ov = CLAUSE_OVERRIDES[lang]?.[clause.id];
  if (ov) {
    return {
      ...clause,
      titleAr: ov.title,
      audienceTag: ov.audienceTag,
      arabicTranslation: ov.translation,
      simpleExplanation: ov.simpleExplanation,
      technicalExplanation: ov.technicalExplanation,
      fieldChecklist: ov.fieldChecklist,
    };
  }
  // Clean bilingual technical summary fallback for remaining clauses so non-Arabic views always display clear localized header/context
  const prefix = lang === 'fr' ? `[Réf. Technique ${clause.clauseCode}]` : `[Technical Clause ${clause.clauseCode}]`;
  return {
    ...clause,
    titleAr: `${prefix} ${clause.titleAr}`,
  };
}
