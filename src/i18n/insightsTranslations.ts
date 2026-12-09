import type {
  AlertCategory,
  AlertPriority,
  InsightCategory,
  InsightIndustryFilter,
  KnowledgeInsight,
  WatchInterest,
} from '../types/platform';
import type { AppLang } from './types';

export const INSIGHT_CATEGORY_LABELS_I18N: Record<
  AppLang,
  Record<InsightCategory, { label: string; description: string }>
> = {
  ar: {
    incidents: {
      label: 'الحوادث والتحقيقات',
      description: 'تحقيقات رسمية وتحليل الأسباب الجذرية وخطوط الزمن للحوادث الميدانية',
    },
    standards: {
      label: 'المعايير والمواصفات العالمية',
      description: 'تعديلات ومقارنات مواصفات OSHA و ISO 45001 و ISO 14001 و NFPA و ILO',
    },
    regulations: {
      label: 'التشريعات والقوانين',
      description: 'القرارات التنظيمية والتشريعية ومتطلبات الامتثال الرسمية ومواعيدها',
    },
    case_studies: {
      label: 'دراسات حالة واقعية',
      description: 'تطبيقات صناعية وإنشائية واقعية وإعادة تصميم ضوابط السلامة',
    },
    lessons: {
      label: 'الدروس المستفادة',
      description: 'الخلاصات الوقائية العملية القابلة للتنفيذ في مواقع العمل اليومية',
    },
    statistics: {
      label: 'الإحصائيات والتقارير',
      description: 'مؤشرات الحوادث والامتثال العالمية الصادرة عن الهيئات الرسمية',
    },
  },
  en: {
    incidents: {
      label: 'Incidents & Investigations',
      description: 'Official investigations, root cause analyses, and timelines of field incidents',
    },
    standards: {
      label: 'Global Standards',
      description: 'Amendments and comparisons across OSHA, ISO 45001, ISO 14001, NFPA & ILO',
    },
    regulations: {
      label: 'Laws & Regulations',
      description: 'Regulatory mandates, compliance deadlines, and official statutory updates',
    },
    case_studies: {
      label: 'Workplace Case Studies',
      description: 'Real industrial and construction applications and safety control redesigns',
    },
    lessons: {
      label: 'Lessons Learned',
      description: 'Actionable preventive takeaways for daily site safety briefings',
    },
    statistics: {
      label: 'Statistics & Reports',
      description: 'Global incident rates and compliance indicators from official bodies',
    },
  },
  fr: {
    incidents: {
      label: 'Incidents & Enquêtes',
      description: 'Enquêtes officielles, analyse des causes racines et chronologies terrain',
    },
    standards: {
      label: 'Normes Internationales',
      description: 'Évolutions et comparatifs OSHA, ISO 45001, ISO 14001, NFPA & OIT/ILO',
    },
    regulations: {
      label: 'Lois & Réglementations',
      description: 'Décisions réglementaires, exigences légales et échéances de conformité',
    },
    case_studies: {
      label: 'Études de Cas Réelles',
      description: 'Applications industrielles et BTP et refonte des barrières de sécurité',
    },
    lessons: {
      label: 'Retours d’Expérience',
      description: 'Enseignements préventifs concrets applicables quotidiennement sur site',
    },
    statistics: {
      label: 'Statistiques & Rapports',
      description: 'Indicateurs mondiaux d’accidents et de conformité publiés par les autorités',
    },
  },
};

export const INDUSTRY_LABELS_I18N: Record<AppLang, Record<InsightIndustryFilter, string>> = {
  ar: {
    construction: 'الإنشاءات والمقاولات',
    manufacturing: 'التصنيع والإنتاج',
    oil_gas: 'النفط والغاز',
    electrical: 'الأعمال الكهربائية',
    fire_safety: 'الوقاية من الحريق',
    lifting: 'عمليات الرفع والونش',
    excavation: 'الحفر والخنادق',
    confined_space: 'الأماكن المحصورة',
    chemical_safety: 'السلامة الكيميائية',
  },
  en: {
    construction: 'Construction & Contracting',
    manufacturing: 'Manufacturing & Production',
    oil_gas: 'Oil & Gas',
    electrical: 'Electrical Works',
    fire_safety: 'Fire Prevention',
    lifting: 'Cranes & Heavy Lifting',
    excavation: 'Excavation & Trenching',
    confined_space: 'Confined Spaces',
    chemical_safety: 'Chemical Safety',
  },
  fr: {
    construction: 'BTP & Construction',
    manufacturing: 'Industrie & Production',
    oil_gas: 'Pétrole & Gaz',
    electrical: 'Travaux Électriques',
    fire_safety: 'Sécurité Incendie',
    lifting: 'Levage & Grues',
    excavation: 'Fouilles & Tranchées',
    confined_space: 'Espaces Confinés',
    chemical_safety: 'Sécurité Chimique',
  },
};

export const PRIORITY_LABELS_I18N: Record<AppLang, Record<AlertPriority, string>> = {
  ar: {
    critical: 'حرج وعاجل',
    important: 'هام',
    informational: 'توعوي',
  },
  en: {
    critical: 'Critical & Urgent',
    important: 'Important',
    informational: 'Informational',
  },
  fr: {
    critical: 'Critique & Urgent',
    important: 'Important',
    informational: 'Informatif',
  },
};

export const ALERT_CATEGORY_I18N: Record<AppLang, Record<AlertCategory, string>> = {
  ar: {
    major_incident: 'حادث صناعي جسيم',
    osha_update: 'تحديث OSHA رسمي',
    iso_update: 'تحديث مواصفات ISO',
    nfpa_update: 'تعديل كود NFPA',
    labor_law: 'تشريع وقانون عمل',
    chemical_alert: 'تنبيه مخاطر كيميائية',
    construction_alert: 'تنبيه مواقع الإنشاءات',
    electrical_alert: 'تنبيه سلامة كهربائية',
    global_bulletin: 'نشرة سلامة دولية',
  },
  en: {
    major_incident: 'Major Industrial Incident',
    osha_update: 'Official OSHA Update',
    iso_update: 'ISO Standard Update',
    nfpa_update: 'NFPA Code Revision',
    labor_law: 'Labor Law & Legislation',
    chemical_alert: 'Chemical Hazard Alert',
    construction_alert: 'Construction Site Alert',
    electrical_alert: 'Electrical Safety Alert',
    global_bulletin: 'Global Safety Bulletin',
  },
  fr: {
    major_incident: 'Incident Industriel Majeur',
    osha_update: 'Mise à jour OSHA Officielle',
    iso_update: 'Mise à jour Normes ISO',
    nfpa_update: 'Révision Code NFPA',
    labor_law: 'Législation du Travail',
    chemical_alert: 'Alerte Risque Chimique',
    construction_alert: 'Alerte Chantiers BTP',
    electrical_alert: 'Alerte Sécurité Électrique',
    global_bulletin: 'Bulletin Sécurité Mondial',
  },
};

export const WATCH_INTEREST_I18N: Record<AppLang, Record<WatchInterest, string>> = {
  ar: {
    construction: 'الإنشاءات والمرتفعات',
    manufacturing: 'التصنيع والماكينات',
    oil_gas: 'النفط والغاز والعمليات',
    fire_safety: 'مكافحة الحريق والطوارئ',
    electrical: 'الطاقة والكهرباء (LOTO)',
    environmental: 'البيئة والاستدامة (ISO 14001)',
    occupational_health: 'الصحة المهنية والإجهاد الحراري',
    iso_standards: 'معايير ISO 45001 / 14001',
    osha_standards: 'معايير وتشريعات OSHA',
    nfpa_updates: 'تحديثات أكواد NFPA',
    accident_investigations: 'تحقيقات الحوادث الجسيمة',
    safety_bulletins: 'نشرات السلامة والوقاية',
    legal_regulatory: 'التعديلات القانونية والتشريعية',
  },
  en: {
    construction: 'Construction & Heights',
    manufacturing: 'Manufacturing & Machinery',
    oil_gas: 'Oil, Gas & Process Safety',
    fire_safety: 'Fire Protection & Emergency',
    electrical: 'Electrical & LOTO',
    environmental: 'Environment (ISO 14001)',
    occupational_health: 'Occupational Health & Heat Stress',
    iso_standards: 'ISO 45001 / 14001 Standards',
    osha_standards: 'OSHA Standards & Rules',
    nfpa_updates: 'NFPA Code Updates',
    accident_investigations: 'Major Incident Investigations',
    safety_bulletins: 'Safety Bulletins',
    legal_regulatory: 'Legal & Regulatory Changes',
  },
  fr: {
    construction: 'BTP & Travaux en Hauteur',
    manufacturing: 'Industrie & Machines',
    oil_gas: 'Pétrole, Gaz & Procédés',
    fire_safety: 'Incendie & Urgences',
    electrical: 'Énergie & Consignation LOTO',
    environmental: 'Environnement (ISO 14001)',
    occupational_health: 'Santé au Travail & Stress Thermique',
    iso_standards: 'Normes ISO 45001 / 14001',
    osha_standards: 'Normes & Règles OSHA',
    nfpa_updates: 'Mises à jour NFPA',
    accident_investigations: 'Enquêtes sur Accidents Graves',
    safety_bulletins: 'Bulletins de Sécurité',
    legal_regulatory: 'Évolutions Réglementaires',
  },
};

interface InsightLocaleOverride {
  headline: string;
  summary: string;
  whatHappened?: string;
  analysis?: string;
  facts?: string[];
  hypotheses?: string[];
  lessonsLearned?: string[];
  executiveSummary?: {
    keyChange: string;
    businessImpact: string;
    requiredAction: string;
  };
  impactAnalysis?: {
    whatChanged: string;
    whoAffected: string;
    requiredActions: string[];
    deadline: string;
    nonComplianceRisks: string;
    relatedStandards: string[];
  };
}

const INSIGHT_TRANSLATIONS: Record<'en' | 'fr', Record<string, InsightLocaleOverride>> = {
  en: {
    'ins-weekly-trench-2026': {
      headline: 'Weekly Incident Investigation: Sudden Collapse of a 3.2m Deep Utility Trench',
      summary:
        'Root cause investigation of a 3.2-meter excavation sidewall cave-in without shoring or a Trench Box under OSHA 1926.652 and ISO 45001.',
      whatHappened:
        'During utility pipe installation inside a 3.2-meter trench in sandy-clay soil, the side wall collapsed suddenly with two workers inside due to missing shoring, soil spoil piled on the edge, and heavy vibration from an adjacent excavator.',
      analysis:
        'The collapse occurred because trench depth exceeded the 1.5m (5 ft) mandatory protection threshold without soil classification by a Competent Person, compounded by surcharge loads within 60 cm of the edge.',
      facts: [
        'Trench depth was 3.2 meters—more than double the 1.5m threshold requiring shoring or sloping under OSHA 1926.652.',
        'Excavated soil spoil and heavy equipment were placed directly at the trench lip (less than 60 cm clearance).',
        'No Trench Box or timber/hydraulic shoring was installed prior to worker entry.',
      ],
      hypotheses: [
        'Absence of a daily Competent Person soil inspection and Permit-to-Excavate.',
        'Surcharge edge load plus excavator vibration triggered sudden shear failure.',
        'Production schedule pressure led to skipping shoring installation.',
      ],
      lessonsLearned: [
        'Never enter any trench >= 1.5m deep without verified shoring, sloping, or a certified Trench Box.',
        'Keep excavated spoil piles and machinery at least 60 cm (2 ft) away from the trench edge.',
        'Provide an egress ladder within 7.6 meters (25 ft) of lateral travel for every worker.',
      ],
      executiveSummary: {
        keyChange: 'Enforcing mandatory Trench Box or shoring above 1.5m depth with daily Competent Person sign-off.',
        businessImpact: 'Prevents fatal cave-in incidents and OSHA/labor authority site shutdowns.',
        requiredAction: 'Audit all active excavations today and enforce 60 cm edge clearance and egress ladders.',
      },
      impactAnalysis: {
        whatChanged: 'Zero-tolerance enforcement on unshored trenches >= 1.5m and edge surcharge loads.',
        whoAffected: 'Civil contractors, excavation crews, site safety engineers, and project managers.',
        requiredActions: ['Deploy Trench Boxes for all deep utility trenches', 'Inspect soil type daily before shift start'],
        deadline: 'Immediate Field Compliance',
        nonComplianceRisks: 'Fatal burial/asphyxiation and immediate project suspension.',
        relatedStandards: ['OSHA 1926.651', 'OSHA 1926.652', 'ISO 45001'],
      },
    },
    'ins-osha-heat-standard-2026': {
      headline: 'OSHA Regulatory Update: New Heat Illness Prevention Mandates for Indoor & Outdoor Workplaces',
      summary:
        'Key requirements for Heat Injury and Illness Prevention Plans (HIIPP), mandatory cool water, shaded rest breaks, and worker acclimatization thresholds.',
      executiveSummary: {
        keyChange: 'Mandatory written Heat Illness Prevention Plan triggered at heat index thresholds (80°F / 27°C and 90°F / 32°C).',
        businessImpact: 'Requires scheduling adjustments, hydration stations, and supervisor heat monitoring.',
        requiredAction: 'Update site HIRA and heat stress SOPs with shaded rest schedules and acclimatization protocols.',
      },
      impactAnalysis: {
        whatChanged: 'Formalized Heat Index triggers requiring water, shade/cooling, and mandatory rest intervals.',
        whoAffected: 'Construction, logistics, foundries, kitchens, and outdoor field crews.',
        requiredActions: ['Establish shaded/cooled rest areas', 'Implement new-worker 14-day heat acclimatization'],
        deadline: 'Before Peak Summer Operations',
        nonComplianceRisks: 'Heat stroke fatalities and formal OSHA citations.',
        relatedStandards: ['OSHA Heat Standard', 'ISO 45001'],
      },
    },
    'ins-iso-climate-amendment-2026': {
      headline: 'ISO 45001 & ISO 14001 Amendment: Integrating Climate Risks Before Your Next Audit',
      summary:
        'Mandatory ISO Clause 4.1 & 4.2 amendments requiring organizations to assess whether climate change is a relevant operational and safety issue.',
      executiveSummary: {
        keyChange: 'Clause 4.1 & 4.2 additions mandate evaluating climate change impacts on OHS & Environmental management systems.',
        businessImpact: 'External ISO auditors will verify documented climate risk assessments in Clause 4 & 6.',
        requiredAction: 'Update Context of the Organization (4.1) and HIRA/Environmental Aspects registers.',
      },
      impactAnalysis: {
        whatChanged: 'Climate change assessment added explicitly to ISO 45001 and ISO 14001 Clauses 4.1 & 4.2.',
        whoAffected: 'All ISO 45001 & ISO 14001 certified organizations and HSE management teams.',
        requiredActions: ['Review extreme weather emergency plans', 'Update Clause 4.1/4.2 documentation'],
        deadline: 'Prior to Next Surveillance/Recertification Audit',
        nonComplianceRisks: 'Audit non-conformities (NCR) during ISO certification reviews.',
        relatedStandards: ['ISO 45001:2018', 'ISO 14001:2015'],
      },
    },
    'ins-nfpa-electrical-loto-2026': {
      headline: 'NFPA 70E Electrical Safety & Arc Flash Update: Priority of De-Energizing Over Live Work',
      summary:
        'Why establishing an Electrically Safe Work Condition (ESWC) via LOTO remains mandatory over energized work except under strict justified exemptions.',
      executiveSummary: {
        keyChange: 'Reinforced requirements for Arc Flash risk assessment, incident energy labels, and LOTO verification.',
        businessImpact: 'Reduces catastrophic arc flash burns and electrical fatalities during panel maintenance.',
        requiredAction: 'Enforce Zero-Energy Verification and Arc-Rated PPE matrices before any panel opening.',
      },
      impactAnalysis: {
        whatChanged: 'Stricter documentation for energized electrical work permits and incident energy boundary labeling.',
        whoAffected: 'Electrical engineers, maintenance technicians, and facility managers.',
        requiredActions: ['Audit LOTO locks & voltage test instruments', 'Verify Arc Flash PPE cal/cm² ratings'],
        deadline: 'Immediate Application',
        nonComplianceRisks: 'Severe arc flash explosions, electrocution, and equipment loss.',
        relatedStandards: ['NFPA 70E', 'OSHA 1910.147', 'NFPA 70'],
      },
    },
    'ins-ilo-chemical-stats-2026': {
      headline: 'ILO Statistics Report: Chemical Exposure Prevention via Substitution & Local Exhaust Ventilation',
      summary:
        'Global ILO indicators highlighting occupational illnesses from hazardous chemicals and the decisive role of SDS controls and LEV.',
      executiveSummary: {
        keyChange: 'Shifting chemical safety compliance from PPE-only reliance to engineering Local Exhaust Ventilation (LEV) and safer substitution.',
        businessImpact: 'Lowers chronic respiratory illnesses and long-term occupational health claims.',
        requiredAction: 'Review 16-section SDS sheets and test LEV airflow rates in chemical handling zones.',
      },
      impactAnalysis: {
        whatChanged: 'Heightened scrutiny on TLV/PEL exposure monitoring and carcinogenic substance substitution.',
        whoAffected: 'Chemical plants, laboratories, painting workshops, and manufacturing lines.',
        requiredActions: ['Update COSHH/HAZMAT inventory & SDS binders', 'Inspect fume hoods and LEV systems'],
        deadline: '30-Day Review Cycle',
        nonComplianceRisks: 'Occupational lung disease, chemical burns, and regulatory penalties.',
        relatedStandards: ['GHS', 'OSHA 1910.1200', 'ISO 45001'],
      },
    },
    'ins-hse-lifting-preliminary-2026': {
      headline: 'Lessons Learned Alert: Inspecting Lifting Slings & Center of Gravity Before Heavy Lifts',
      summary:
        'Preliminary field safety bulletin following a rigging sling failure caused by sharp edges without corner protectors and unverified load weight.',
      executiveSummary: {
        keyChange: 'Mandatory pre-lift sling inspection, edge protection pads, and certified Rigger sign-off.',
        businessImpact: 'Eliminates dropped-load incidents in yards, warehouses, and crane zones.',
        requiredAction: 'Conduct a Toolbox Talk on sling rejection criteria and load chart compliance.',
      },
      impactAnalysis: {
        whatChanged: 'Reinforced pre-use rigging checks and strict prohibition of walking beneath suspended loads.',
        whoAffected: 'Crane operators, riggers, warehouse teams, and site supervisors.',
        requiredActions: ['Remove frayed or damaged slings immediately', 'Use corner softeners on sharp loads'],
        deadline: 'Immediate Toolbox Briefing',
        nonComplianceRisks: 'Dropped heavy loads, crush injuries, and crane tip-over.',
        relatedStandards: ['OSHA 1926.1400', 'OSHA 1926.251'],
      },
    },
    'ins-labor-law-compliance-2026': {
      headline: 'Labor Law & Regulatory Update: Safety Committee & Semi-Annual Evacuation Drill Requirements',
      summary:
        'Statutory obligations for active workplace OSH committees, documented emergency drills every 6 months, and up-to-date inspection logs.',
      executiveSummary: {
        keyChange: 'Strict enforcement of documented semi-annual fire/evacuation drills and monthly safety committee minutes.',
        businessImpact: 'Ensures readiness for labor authority inspections and emergency response effectiveness.',
        requiredAction: 'Schedule your semi-annual evacuation drill and verify safety committee membership records.',
      },
      impactAnalysis: {
        whatChanged: 'Mandatory logging of committee resolutions, drill evacuation times, and worker attendance.',
        whoAffected: 'All industrial, commercial, and construction establishments.',
        requiredActions: ['Hold monthly OSH committee meetings', 'Document semi-annual evacuation drills'],
        deadline: 'Within 30 Days',
        nonComplianceRisks: 'Administrative fines and compliance violations during ministry inspections.',
        relatedStandards: ['Labor Law', 'NFPA 101', 'ISO 45001'],
      },
    },
  },
  fr: {
    'ins-weekly-trench-2026': {
      headline: 'Enquête Incident Hebdomadaire : Effondrement Soudain d’une Tranchée de 3,2 m',
      summary:
        'Analyse des causes racines d’un éboulement de paroi dans une tranchée de 3,2 m sans blindage ni caisson (Trench Box) selon OSHA 1926.652 et ISO 45001.',
      whatHappened:
        'Lors de la pose de canalisations dans une tranchée de 3,2 m en sol argilo-sableux, la paroi s’est effondrée avec deux travailleurs à l’intérieur faute de blindage, avec des déblais posés au bord et les vibrations d’une pelleteuse voisine.',
      analysis:
        'La profondeur dépassait largement le seuil obligatoire de 1,5 m sans classification du sol par une personne compétente ni respect de la distance minimale de 60 cm en bord de fouille.',
      facts: [
        'La profondeur de la tranchée était de 3,2 m (plus du double du seuil de 1,5 m exigeant un blindage selon OSHA 1926.652).',
        'Les terres excavées et les engins lourds étaient placés à moins de 60 cm du bord.',
        'Aucun caisson de blindage (Trench Box) ni étaiement n’était installé avant la descente.',
      ],
      hypotheses: [
        'Absence d’inspection quotidienne du sol et de permis de fouille.',
        'Surcharge en bordure combinée aux vibrations de l’excavatrice.',
        'Pression sur les délais ayant conduit à négliger le blindage.',
      ],
      lessonsLearned: [
        'Ne jamais pénétrer dans une tranchée >= 1,5 m sans blindage ou talutage conforme.',
        'Maintenir les déblais et engins à au moins 60 cm du bord de la fouille.',
        'Installer une échelle d’évacuation à moins de 7,6 m de tout travailleur.',
      ],
      executiveSummary: {
        keyChange: 'Blindage obligatoire au-delà de 1,5 m avec validation quotidienne par personne compétente.',
        businessImpact: 'Prévient les ensevelissements mortels et les arrêts de chantier.',
        requiredAction: 'Auditer toutes les fouilles actives et vérifier le retrait de 60 cm et les échelles.',
      },
      impactAnalysis: {
        whatChanged: 'Tolérance zéro pour les tranchées non blindées >= 1,5 m.',
        whoAffected: 'Entreprises de génie civil, équipes terrassement et ingénieurs HSE.',
        requiredActions: ['Déployer des caissons de blindage', 'Inspecter le sol chaque matin'],
        deadline: 'Application Immédiate',
        nonComplianceRisks: 'Ensevelissement mortel et fermeture administrative du site.',
        relatedStandards: ['OSHA 1926.651', 'OSHA 1926.652', 'ISO 45001'],
      },
    },
    'ins-osha-heat-standard-2026': {
      headline: 'Mise à jour OSHA : Nouvelles Obligations contre le Stress Thermique Intérieur et Extérieur',
      summary:
        'Exigences clés pour les plans de prévention des coups de chaleur, hydratation, pauses ombragées et acclimatation.',
      executiveSummary: {
        keyChange: 'Plan écrit obligatoire dès les seuils d’indice de chaleur (27°C et 32°C).',
        businessImpact: 'Nécessite l’adaptation des horaires, points d’eau fraîche et suivi par les superviseurs.',
        requiredAction: 'Mettre à jour les analyses HIRA avec des plannings de pauses et protocoles d’acclimatation.',
      },
      impactAnalysis: {
        whatChanged: 'Seuils formalisés imposant eau fraîche, ombre/ventilation et pauses obligatoires.',
        whoAffected: 'BTP, logistique, fonderies, cuisines et équipes extérieures.',
        requiredActions: ['Aménager des zones de repos climatisées/ombragées', 'Appliquer l’acclimatation sur 14 jours'],
        deadline: 'Avant la Période Estivale',
        nonComplianceRisks: 'Coups de chaleur mortels et sanctions réglementaires OSHA.',
        relatedStandards: ['OSHA Heat Standard', 'ISO 45001'],
      },
    },
    'ins-iso-climate-amendment-2026': {
      headline: 'Amendement ISO 45001 & ISO 14001 : Intégrer les Risques Climatiques avant votre Audit',
      summary:
        'Ajout obligatoire aux clauses 4.1 et 4.2 exigeant d’évaluer l’impact du changement climatique sur les systèmes HSE.',
      executiveSummary: {
        keyChange: 'Évaluation documentée de la pertinence du changement climatique exigée aux chapitres 4.1 et 4.2.',
        businessImpact: 'Les auditeurs ISO vérifieront l’intégration climatique dans les registres de risques.',
        requiredAction: 'Mettre à jour le contexte de l’organisme (4.1) et les plans d’urgence météo extrême.',
      },
      impactAnalysis: {
        whatChanged: 'Intégration explicite du risque climatique dans ISO 45001 et ISO 14001.',
        whoAffected: 'Toutes les entreprises certifiées ISO 45001 / 14001.',
        requiredActions: ['Revoir les plans météo extrême', 'Actualiser les documents 4.1 / 4.2'],
        deadline: 'Avant le Prochain Audit ISO',
        nonComplianceRisks: 'Écarts de non-conformité lors des audits de certification.',
        relatedStandards: ['ISO 45001:2018', 'ISO 14001:2015'],
      },
    },
    'ins-nfpa-electrical-loto-2026': {
      headline: 'Mise à jour NFPA 70E Sécurité Électrique & Arc Flash : Priorité à la Consignation LOTO',
      summary:
        'Pourquoi la mise hors tension et la consignation LOTO restent obligatoires avant toute intervention sur armoire.',
      executiveSummary: {
        keyChange: 'Renforcement de l’analyse Arc Flash, étiquetage d’énergie incidente et vérification LOTO.',
        businessImpact: 'Réduit les brûlures graves par arc électrique et électrocutions en maintenance.',
        requiredAction: 'Imposer la vérification d’absence de tension (VAT) et les EPI anti-arc.',
      },
      impactAnalysis: {
        whatChanged: 'Traçabilité accrue des permis de travail sous tension et calcul des zones d’arc.',
        whoAffected: 'Électriciens, équipes maintenance et responsables installations.',
        requiredActions: ['Auditer cadenas LOTO et vérificateurs de tension', 'Vérifier les tenues Arc Flash'],
        deadline: 'Application Immédiate',
        nonComplianceRisks: 'Explosions d’arc électrique, électrocution et perte d’équipements.',
        relatedStandards: ['NFPA 70E', 'OSHA 1910.147', 'NFPA 70'],
      },
    },
    'ins-ilo-chemical-stats-2026': {
      headline: 'Rapport OIT / ILO : Prévention Chimique par Substitution & Ventilation Locale (LEV)',
      summary:
        'Indicateurs mondiaux soulignant l’importance de l’extraction locale et de la lecture des fiches SDS en 16 sections.',
      executiveSummary: {
        keyChange: 'Priorité à la substitution et au captage à la source (LEV) plutôt qu’aux seuls EPI.',
        businessImpact: 'Diminue les maladies respiratoires professionnelles et expositions chroniques.',
        requiredAction: 'Contrôler les fiches SDS et vérifier les débits d’extraction des hottes et postes.',
      },
      impactAnalysis: {
        whatChanged: 'Contrôle renforcé des valeurs limites TLV/PEL et substitution des agents CMR.',
        whoAffected: 'Usines chimiques, laboratoires, ateliers de peinture et production.',
        requiredActions: ['Mettre à jour l’inventaire COSHH/HAZMAT et SDS', 'Tester les systèmes LEV'],
        deadline: 'Cycle de Révision 30 Jours',
        nonComplianceRisks: 'Pathologies pulmonaires, brûlures chimiques et amendes.',
        relatedStandards: ['GHS', 'OSHA 1910.1200', 'ISO 45001'],
      },
    },
    'ins-hse-lifting-preliminary-2026': {
      headline: 'Alerte Retour d’Expérience : Inspecter les Élingues et le Centre de Gravité avant Levage',
      summary:
        'Bulletin préliminaire suite à une rupture d’élingue sur arête vive sans protection et charge non vérifiée.',
      executiveSummary: {
        keyChange: 'Contrôle visuel obligatoire des élingues, protections d’angles et validation par chef de manœuvre.',
        businessImpact: 'Élimine les chutes de charges suspendues sur chantiers et entrepôts.',
        requiredAction: 'Organiser une causerie sécurité sur les critères de réforme des élingues.',
      },
      impactAnalysis: {
        whatChanged: 'Contrôles pré-levage renforcés et interdiction stricte de circuler sous charge.',
        whoAffected: 'Grutiers, élingueurs, magasiniers et chefs de chantier.',
        requiredActions: ['Retirer immédiatement toute élingue endommagée', 'Poser des protecteurs d’arêtes'],
        deadline: 'Causerie Immédiate',
        nonComplianceRisks: 'Chute de charges lourdes, écrasement et renversement de grue.',
        relatedStandards: ['OSHA 1926.1400', 'OSHA 1926.251'],
      },
    },
    'ins-labor-law-compliance-2026': {
      headline: 'Conformité Réglementaire : Comités SST & Exercices d’Évacuation Semestriels',
      summary:
        'Obligations légales concernant les comités d’hygiène et sécurité, exercices semestriels d’évacuation et registres.',
      executiveSummary: {
        keyChange: 'Contrôle strict des comptes rendus de comités SST et exercices d’évacuation tous les 6 mois.',
        businessImpact: 'Garantit la conformité lors des inspections du travail et la réactivité en urgence.',
        requiredAction: 'Planifier l’exercice semestriel d’évacuation et archiver les procès-verbaux.',
      },
      impactAnalysis: {
        whatChanged: 'Traçabilité exigée des temps d’évacuation, présences et actions correctives.',
        whoAffected: 'Tous les établissements industriels, commerciaux et chantiers.',
        requiredActions: ['Tenir les réunions mensuelles SST', 'Documenter les exercices d’évacuation'],
        deadline: 'Sous 30 Jours',
        nonComplianceRisks: 'Amendes administratives et procès-verbaux d’inspection.',
        relatedStandards: ['Code du Travail', 'NFPA 101', 'ISO 45001'],
      },
    },
  },
};

export function getLocalizedInsight(insight: KnowledgeInsight, lang: AppLang): KnowledgeInsight {
  if (lang === 'ar') return insight;
  const ov = INSIGHT_TRANSLATIONS[lang]?.[insight.id];
  if (!ov) return insight;
  return {
    ...insight,
    headline: ov.headline,
    summary: ov.summary,
    whatHappened: ov.whatHappened || insight.whatHappened,
    analysis: ov.analysis || insight.analysis,
    facts: ov.facts || insight.facts,
    hypotheses: ov.hypotheses || insight.hypotheses,
    lessonsLearned: ov.lessonsLearned || insight.lessonsLearned,
    executiveSummary: ov.executiveSummary || insight.executiveSummary,
    impactAnalysis: ov.impactAnalysis || insight.impactAnalysis,
  };
}
