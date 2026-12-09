import type { CatalogCategory, CatalogItem } from '../data/seedCatalog';
import type { AppLang } from './types';

export const CATEGORY_TRANSLATIONS: Record<
  AppLang,
  Record<CatalogCategory, { title: string; subtitle: string }>
> = {
  ar: {
    free_podcast: {
      title: 'لماذا السلامة',
      subtitle:
        'أول بودكاست عربي في السلامة المهنية · الاستماع والاختبار مجانيان، والشهادة والكارنيه برسوم اعتماد رمزية',
    },
    paid_podcast: {
      title: 'بوابتك للمجال',
      subtitle:
        'حلقات تخصصية معمقة لدخول مجال السلامة المهنية · الاستماع والاختبار مجانيان للجميع، والاعتماد الثلاثي برسوم رمزية',
    },
    advanced_course: {
      title: 'التأهيل الفني',
      subtitle:
        'برامج التأهيل الفني والتطبيقي وفق OSHA و ISO 45001 و NFPA بسعرين: القراءة والاستماع الذاتي أو الحجز الأونلاين التفاعلي مع المدرب شخصياً',
    },
  },
  en: {
    free_podcast: {
      title: 'Why Safety',
      subtitle:
        'First Arabic & bilingual HSE podcast · Listening & testing are free; official certification & ID card carry a nominal accreditation fee.',
    },
    paid_podcast: {
      title: 'Gateway to HSE',
      subtitle:
        'In-depth specialist episodes for entering occupational safety · Free listening & assessment, nominal fee for triple credentialing.',
    },
    advanced_course: {
      title: 'Technical Qualification',
      subtitle:
        'Applied technical programs aligned with OSHA, ISO 45001 & NFPA in two tracks: self-paced audio/study or live interactive online coaching.',
    },
  },
  fr: {
    free_podcast: {
      title: 'Pourquoi la Sécurité',
      subtitle:
        'Podcast professionnel HSE · Écoute et quiz gratuits ; certificat officiel et carte de membre avec frais d’accréditation symboliques.',
    },
    paid_podcast: {
      title: 'Passerelle HSE',
      subtitle:
        'Épisodes spécialisés approfondis pour intégrer le domaine HSE · Écoute et évaluation gratuites, frais nominaux pour la triple accréditation.',
    },
    advanced_course: {
      title: 'Qualification Technique',
      subtitle:
        'Programmes techniques appliqués selon OSHA, ISO 45001 et NFPA en deux formats : auto-apprentissage ou sessions interactives en direct.',
    },
  },
};

interface ItemLocaleOverride {
  title: string;
  subtitle: string;
  description: string;
  durationLabel: string;
  levelLabel: string;
  instructor?: string;
  liveSessionsLabel?: string;
  modules?: Array<{ title: string; duration: string; topics: string[] }>;
}

const CATALOG_TRANSLATIONS: Record<'en' | 'fr', Record<string, ItemLocaleOverride>> = {
  en: {
    'fp-why-safety-complete': {
      title: 'Comprehensive Safe Era Podcast: Introduction to Occupational Safety & Health (6 Parts / 30 Segments)',
      subtitle: 'Welcome to Safe Era Podcast with Mohamed Zain · So you return home safe just as you left',
      durationLabel: '1 Full Hour (30 Segments)',
      levelLabel: 'Comprehensive Foundational',
      instructor: 'Mohamed Zain',
      description:
        'A complete 1-hour audio guide covering 5 core pillars: HSE fundamentals, accident causation & the Heinrich triangle, the 8 hazard categories (physical, chemical, biological, electrical, heights, mechanical, psychosocial), and worker responsibilities to return home safely.',
    },
    'fp-1': {
      title: 'Episode 1: Safety Culture First & Starting Your HSE Career',
      subtitle: 'Building genuine preventive culture beyond paperwork in industrial and construction sites',
      durationLabel: '18 min',
      levelLabel: 'Foundational',
      instructor: 'Eng. Tarek El-Menshawy',
      description:
        'A practical introduction to the role of HSE engineers and supervisors on industrial and construction sites, contrasting compliance paperwork with proactive safety culture aligned with OSHA and ISO 45001.',
    },
    'fp-2': {
      title: 'Episode 2: Field Job Safety Analysis (JSA) & HIRA Risk Assessment',
      subtitle: 'From hazard spotting on site to applying the Hierarchy of Controls',
      durationLabel: '22 min',
      levelLabel: 'Applied',
      instructor: 'Dr. Salma Abdelrahman',
      description:
        'Step-by-step guide to preparing JSA and HIRA risk matrices and prioritizing elimination, substitution, and engineering controls before administrative measures and PPE.',
    },
    'fp-3': {
      title: 'Episode 3: Working at Heights & Scaffolding Safety Inspection',
      subtitle: 'Fall protection thresholds, guardrails, harnesses, and daily scaffold tagging',
      durationLabel: '20 min',
      levelLabel: 'Field Operations',
      instructor: 'Eng. Karim El-Shenawy',
      description:
        'Analyzing fall-from-height fatalities, OSHA 1926 guardrail and PFAS anchor requirements, and implementing green/yellow/red scaffold inspection tags.',
    },
    'pp-1': {
      title: 'Deep Dive 1: Permit to Work (PTW) & Lockout/Tagout (LOTO) Energy Isolation',
      subtitle: 'Real-world case studies from petrochemical and power generation facilities',
      durationLabel: '34 min',
      levelLabel: 'Specialist',
      instructor: 'Eng. Ahmed El-Desouky',
      description:
        'Operational walkthrough of Hot, Cold, and Electrical Permits to Work and full LOTO isolation steps (OSHA 1910.147) including Verify Zero Energy.',
    },
    'pp-2': {
      title: 'Deep Dive 2: Incident Investigation & Root Cause Analysis (ISO 45001)',
      subtitle: '5 Whys methodology, fault trees, and moving beyond worker blame',
      durationLabel: '30 min',
      levelLabel: 'Specialist',
      instructor: 'Dr. Salma Abdelrahman',
      description:
        'How to lead an incident or near-miss investigation team, preserve physical and timeline evidence, and separate immediate causes from systemic management root causes.',
    },
    'pp-3': {
      title: 'Deep Dive 3: Confined Space Entry, Gas Testing & Non-Entry Rescue',
      subtitle: 'Oxygen limits, toxic gases, LEL thresholds, and external attendant duties',
      durationLabel: '36 min',
      levelLabel: 'Specialist',
      instructor: 'Eng. Tarek El-Menshawy',
      description:
        'Entry requirements for tanks, tunnels, and manholes under OSHA 1910.146: tri-level gas testing sequence (O2, LEL, toxic gases) and non-entry rescue planning.',
    },
    'ac-1': {
      title: 'Advanced Occupational Safety & Health Diploma (OSHA 30 & ISO 45001:2018)',
      subtitle: 'Comprehensive certification track for safety managers and accredited HSE engineers',
      durationLabel: '18 Training Hours · 6 Modules',
      levelLabel: 'Advanced Professional',
      instructor: 'Eng. Tarek El-Menshawy · Dr. Salma Abdelrahman',
      liveSessionsLabel: '6 Live Interactive Online Sessions with the Instructor',
      description:
        'An integrated professional program bridging OSHA technical standards with ISO 45001:2018 management clauses, contractor pre-qualification, internal auditing, and CAPA.',
      modules: [
        {
          title: 'Module 1: Building an ISO 45001:2018 Safety Management System',
          duration: '3 Hours',
          topics: ['Organizational Context & Worker Participation', 'HIRA Risks & Opportunities', 'Leading & Lagging KPIs'],
        },
        {
          title: 'Module 2: Critical OSHA Industrial & Construction Standards',
          duration: '4 Hours',
          topics: ['Machine Guarding & Barriers', 'Electrical Safety & Arc Flash', 'Cranes & Heavy Lifting Operations'],
        },
        {
          title: 'Module 3: Contractor Management, Inspection & Internal Audit',
          duration: '5 Hours',
          topics: ['Contractor Pre-Qualification', 'Field Inspection Checklists', 'Non-Conformity & CAPA Management'],
        },
      ],
    },
    'ac-2': {
      title: 'Fire Protection Engineering & Industrial Emergency Evacuation (NFPA)',
      subtitle: 'Alarm & suppression systems, NFPA 101 egress calculations, and emergency drills',
      durationLabel: '14 Training Hours · 5 Modules',
      levelLabel: 'Advanced',
      instructor: 'Eng. Karim El-Shenawy',
      liveSessionsLabel: '5 Live Interactive Online Sessions with the Instructor',
      description:
        'Specialist course covering fire chemistry, NFPA 10 extinguisher selection and spacing, sprinkler/alarm fundamentals, NFPA 101 egress capacity, and evacuation drill command.',
      modules: [
        {
          title: 'Module 1: Fire Chemistry & NFPA Classifications',
          duration: '4 Hours',
          topics: ['Fire Tetrahedron', 'Fire Classes A-B-C-D-K', 'Selecting Extinguishing Agents'],
        },
        {
          title: 'Module 2: Egress Routes & Evacuation Planning',
          duration: '5 Hours',
          topics: ['NFPA 101 Exit Capacity Calculations', 'Safe Assembly Points', 'Fire Warden & Triage Roles'],
        },
      ],
    },
    'ac-3': {
      title: 'Chemical Risk Assessment, HAZMAT & COSHH Management (GHS / SDS)',
      subtitle: 'Reading 16-section SDS sheets, chemical compatibility storage, and spill containment',
      durationLabel: '12 Training Hours · 4 Modules',
      levelLabel: 'Specialist',
      instructor: 'Dr. Salma Abdelrahman',
      liveSessionsLabel: '4 Live Interactive Online Sessions with the Instructor',
      description:
        'Applied training on GHS classification, the 16 sections of Safety Data Sheets (SDS), incompatible chemical segregation matrices, secondary bunding, and spill response.',
      modules: [
        {
          title: 'Module 1: Reading 16-Section Safety Data Sheets (SDS)',
          duration: '4 Hours',
          topics: ['GHS Hazard Pictograms', 'Exposure Limits TLV / PEL', 'First Aid & Firefighting Measures'],
        },
        {
          title: 'Module 2: Chemical Compatibility & Spill Containment Plans',
          duration: '4 Hours',
          topics: ['Segregating Acids, Bases & Oxidizers', 'Secondary Containment Bunding', 'Spill Control Kits'],
        },
      ],
    },
  },
  fr: {
    'fp-why-safety-complete': {
      title: 'Podcast Complet Safe Era : Introduction à la Santé et Sécurité au Travail (6 Parties / 30 Segments)',
      subtitle: 'Bienvenue sur Safe Era Podcast avec Mohamed Zain · Pour rentrer chez vous en toute sécurité',
      durationLabel: '1 Heure Complète (30 Segments)',
      levelLabel: 'Fondamental Complet',
      instructor: 'Mohamed Zain',
      description:
        'Guide audio complet d’une heure couvrant 5 axes essentiels : le concept HSE, la pyramide des accidents, les 8 catégories de risques (physiques, chimiques, biologiques, électriques, hauteurs, mécaniques, psychosociaux) et les responsabilités du travailleur.',
    },
    'fp-1': {
      title: 'Épisode 1 : La Culture Sécurité d’Abord et Débuter votre Carrière HSE',
      subtitle: 'Passer de la conformité administrative à une véritable culture de prévention sur site',
      durationLabel: '18 min',
      levelLabel: 'Fondamental',
      instructor: 'Ing. Tarek El-Menshawy',
      description:
        'Introduction pratique au rôle de l’ingénieur et du superviseur HSE sur les chantiers et sites industriels, reliant la réglementation aux normes OSHA et ISO 45001.',
    },
    'fp-2': {
      title: 'Épisode 2 : Analyse de Sécurité au Poste (JSA) et Évaluation des Risques (HIRA)',
      subtitle: 'De l’identification du danger sur le terrain à la hiérarchie des mesures de maîtrise',
      durationLabel: '22 min',
      levelLabel: 'Appliqué',
      instructor: 'Dr. Salma Abdelrahman',
      description:
        'Explication pratique de la préparation des analyses JSA et HIRA et de l’application de la hiérarchie des contrôles avant de recourir aux EPI (PPE).',
    },
    'fp-3': {
      title: 'Épisode 3 : Travail en Hauteur et Inspection des Échafaudages',
      subtitle: 'Seuils antichute, garde-corps, harnais et étiquetage quotidien des échafaudages',
      durationLabel: '20 min',
      levelLabel: 'Terrain',
      instructor: 'Ing. Karim El-Shenawy',
      description:
        'Analyse des causes de chutes de hauteur selon OSHA 1926, points d’ancrage certifiés pour harnais et système d’étiquettes vert/jaune/rouge.',
    },
    'pp-1': {
      title: 'Approfondissement 1 : Permis de Travail (PTW) et Consignation des Énergies (LOTO)',
      subtitle: 'Études de cas réelles issues de la pétrochimie et de la production d’énergie',
      durationLabel: '34 min',
      levelLabel: 'Spécialisé',
      instructor: 'Ing. Ahmed El-Desouky',
      description:
        'Maîtrise des permis de travail à chaud, à froid et électrique, et procédure complète LOTO (OSHA 1910.147) incluant la vérification d’absence de tension.',
    },
    'pp-2': {
      title: 'Approfondissement 2 : Enquête sur les Accidents et Analyse des Causes Racines (ISO 45001)',
      subtitle: 'Méthode des 5 Pourquoi, arbre des causes et dépassement de la culture du blâme',
      durationLabel: '30 min',
      levelLabel: 'Spécialisé',
      instructor: 'Dr. Salma Abdelrahman',
      description:
        'Comment diriger une équipe d’enquête après un accident ou presqu’accident, préserver les preuves et traiter les causes systémiques.',
    },
    'pp-3': {
      title: 'Approfondissement 3 : Espaces Confinés, Détection de Gaz et Sauvetage sans Entrée',
      subtitle: 'Seuils d’oxygène, gaz toxiques, LIE (LEL) et rôle du surveillant extérieur',
      durationLabel: '36 min',
      levelLabel: 'Spécialisé',
      instructor: 'Ing. Tarek El-Menshawy',
      description:
        'Exigences OSHA 1910.146 pour l’entrée en réservoirs et regards : séquence des tests de gaz (O2, LEL, toxiques) et plan de sauvetage sans entrée.',
    },
    'ac-1': {
      title: 'Diplôme Avancé en Santé et Sécurité au Travail (OSHA 30 & ISO 45001:2018)',
      subtitle: 'Parcours certifiant complet pour responsables et ingénieurs HSE accrédités',
      durationLabel: '18 Heures · 6 Modules',
      levelLabel: 'Professionnel Avancé',
      instructor: 'Ing. Tarek El-Menshawy · Dr. Salma Abdelrahman',
      liveSessionsLabel: '6 Sessions en Ligne Interactives avec le Formateur',
      description:
        'Programme intégrant les exigences techniques OSHA aux clauses du système de management ISO 45001:2018, l’audit interne et la gestion des sous-traitants.',
      modules: [
        {
          title: 'Module 1 : Construire un Système ISO 45001:2018',
          duration: '3 Heures',
          topics: ['Contexte et Participation des Travailleurs', 'Identification des Risques HIRA', 'Indicateurs Proactifs'],
        },
        {
          title: 'Module 2 : Normes Critiques OSHA Industrie & BTP',
          duration: '4 Heures',
          topics: ['Protection des Machines', 'Sécurité Électrique & Arc Flash', 'Opérations de Levage'],
        },
        {
          title: 'Module 3 : Sous-traitants, Inspection & Audit Interne',
          duration: '5 Heures',
          topics: ['Pré-qualification Sous-traitants', 'Listes de Contrôle Terrain', 'Non-conformités & CAPA'],
        },
      ],
    },
    'ac-2': {
      title: 'Ingénierie de Prévention Incendie & Plans d’Évacuation Industrielle (NFPA)',
      subtitle: 'Systèmes de détection et d’extinction, capacité des issues NFPA 101 et exercices',
      durationLabel: '14 Heures · 5 Modules',
      levelLabel: 'Avancé',
      instructor: 'Ing. Karim El-Shenawy',
      liveSessionsLabel: '5 Sessions en Ligne Interactives avec le Formateur',
      description:
        'Cours spécialisé sur la chimie du feu, la répartition des extincteurs NFPA 10, les réseaux de sprinkleurs, les dégagements NFPA 101 et la gestion des évacuations.',
      modules: [
        {
          title: 'Module 1 : Chimie du Feu & Classifications NFPA',
          duration: '4 Heures',
          topics: ['Tétraèdre du Feu', 'Classes de Feu A-B-C-D-K', 'Choix de l’Agent Extincteur'],
        },
        {
          title: 'Module 2 : Voies d’Évacuation & Plans d’Urgence',
          duration: '5 Heures',
          topics: ['Calcul de Capacité NFPA 101', 'Points de Rassemblement Sûrs', 'Rôles des Serre-files'],
        },
      ],
    },
    'ac-3': {
      title: 'Évaluation des Risques Chimiques, HAZMAT & COSHH (GHS / SDS)',
      subtitle: 'Lecture des fiches SDS en 16 sections, stockage compatible et rétention des déversements',
      durationLabel: '12 Heures · 4 Modules',
      levelLabel: 'Spécialisé',
      instructor: 'Dr. Salma Abdelrahman',
      liveSessionsLabel: '4 Sessions en Ligne Interactives avec le Formateur',
      description:
        'Application pratique du SGH/GHS, analyse des 16 rubriques de la fiche de données de sécurité (SDS), matrice de compatibilité chimique et kits anti-déversement.',
      modules: [
        {
          title: 'Module 1 : Lire les Fiches de Données de Sécurité SDS (16 Sections)',
          duration: '4 Heures',
          topics: ['Pictogrammes GHS', 'Valeurs Limites TLV / PEL', 'Premiers Secours & Incendie'],
        },
        {
          title: 'Module 2 : Compatibilité Chimique & Confinement des Déversements',
          duration: '4 Heures',
          topics: ['Séparation Acides, Bases & Oxydants', 'Bacs de Rétention Secondaire', 'Kits d’Intervention'],
        },
      ],
    },
  },
};

export function getLocalizedCatalogItem(item: CatalogItem, lang: AppLang): CatalogItem {
  if (lang === 'ar') return item;
  const ov = CATALOG_TRANSLATIONS[lang]?.[item.id];
  if (!ov) return item;
  return {
    ...item,
    title: ov.title,
    subtitle: ov.subtitle,
    description: ov.description,
    durationLabel: ov.durationLabel,
    levelLabel: ov.levelLabel,
    instructor: ov.instructor || item.instructor,
    liveSessionsLabel: ov.liveSessionsLabel || item.liveSessionsLabel,
    modules: ov.modules || item.modules,
  };
}
