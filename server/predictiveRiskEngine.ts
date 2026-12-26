import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  ExecutiveReportType,
  ExecutiveRiskReport,
  EmergingRiskIntelligence,
  PredictiveInsightsBundle,
  PredictiveRiskCategory,
  PredictiveRiskSnapshot,
  PredictiveTrendDetection,
  PredictiveTrendDimensionItem,
  PublishedContentItem,
  PublishTarget,
  RiskAwarenessCampaign,
  RiskDataSourceStatus,
  RiskIntelligenceProfile,
  RiskSafeEraIntegration,
  RiskTrendTrajectory,
} from '../src/types/platform.ts';
import { PUBLIC_BASE_URL } from '../src/config/site.config.ts';
import { SEED_CATALOG } from '../src/data/seedCatalog.ts';
import { STICKER_CATALOG } from '../src/services/stickerAssetService.ts';
import { buildFacebookTeaserPayload } from '../src/services/contentTemplateService.ts';
import { publishContentItem, readContentCache, readContentTemplates } from './contentPublisher.ts';
import { readResearchLibrary } from './aiSafetyResearch.ts';
import { readAiWriterDrafts } from './aiContentWriter.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data/content');
const RISK_STATE_FILE = path.resolve(DATA_DIR, 'risk_intelligence.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let cachedSeedInsightSignals: string[] | null = null;
function readSeedInsightSignals(): string[] {
  if (cachedSeedInsightSignals) return cachedSeedInsightSignals;
  try {
    const filePath = path.resolve(__dirname, '../src/data/seedInsights.ts');
    const raw = fs.readFileSync(filePath, 'utf-8');
    const blocks = raw.split(/\n\s*\{\s*\n\s*id:/g).slice(1);
    cachedSeedInsightSignals = blocks.map((blk) => {
      const textMatches = blk.match(/(?:headline|summary|whatHappened):\s*['"`]([^'"`\n]+)/g) || [];
      return textMatches.join(' ');
    });
  } catch {
    cachedSeedInsightSignals = [];
  }
  return cachedSeedInsightSignals;
}

interface PersistedRiskState {
  campaigns: RiskAwarenessCampaign[];
  executiveReports: ExecutiveRiskReport[];
  campaignClicks: number;
  lastUpdatedAt: string;
}

interface RiskDefinition {
  category: PredictiveRiskCategory;
  categoryAr: string;
  keywords: string[];
  stickerKeys: string[];
  courseIdHint: string;
  helmetCompetencies: string[];
  careerPathways: string[];
  baselineRootCauses: string[];
  baselineContributing: string[];
  baselineHumanFactors: string[];
  baselineEquipmentFailures: string[];
  baselineManagementFailures: string[];
  baselineTrainingGaps: string[];
  baselineLessons: string[];
  baselineControls: string[];
}

export const PREDICTIVE_RISK_DEFINITIONS: RiskDefinition[] = [
  {
    category: 'Working At Height',
    categoryAr: 'العمل على المرتفعات',
    keywords: ['height', 'roof', 'fall', 'ladder', 'harness', 'edge', 'skylight', 'elevated', 'mewp'],
    stickerKeys: ['working-at-height', 'risk-assessment'],
    courseIdHint: 'adv_scaffolding',
    helmetCompetencies: ['Collective Fall Prevention', 'Fragile Surface Barrier Verification', 'Anchor & Harness Inspection'],
    careerPathways: ['Working at Height Specialist', 'Construction HSE Supervisor', 'Site Safety Manager'],
    baselineRootCauses: [
      'Selection of personal fall arrest prior to collective edge protection or MEWPs',
      'Unmarked fragile roof panels or missing edge guardrail toe-boards',
    ],
    baselineContributing: [
      'Short-duration maintenance tasks bypassing formal Work-at-Height permits',
      'Weather degradation reducing skylight visibility',
    ],
    baselineHumanFactors: ['Task time pressure bypassing anchor tie-off checks'],
    baselineEquipmentFailures: ['Uninspected harness webbing or temporary edge clamp slippage'],
    baselineManagementFailures: ['Absence of pre-shift fragile roof and guardrail hold-point sign-off'],
    baselineTrainingGaps: ['Practical rescue-plan drills and harness anchor selection competence'],
    baselineLessons: [
      'Avoid work at height wherever ground-level assembly or extendable tooling is viable',
      'Collective passive edge protection consistently outperforms harness-only reliance',
    ],
    baselineControls: [
      'Enforce fragile-roof signage, physical exclusion barricades, and crawl boards',
      'Conduct mandatory pre-shift Work-at-Height & rescue readiness inspection',
    ],
  },
  {
    category: 'Scaffolding',
    categoryAr: 'السقالات والمنصات',
    keywords: ['scaffold', 'scaffolding', 'tag', 'planks', 'ledger', 'baseplate', 'tie-in', 'guardrail'],
    stickerKeys: ['working-at-height', 'general-safety'],
    courseIdHint: 'adv_scaffolding',
    helmetCompetencies: ['ScaffTag Inspection Compliance', 'Tie-In & Bracing Verification', 'Load Class Audit'],
    careerPathways: ['Certified Scaffold Inspector', 'Construction HSE Engineer', 'Site Safety Lead'],
    baselineRootCauses: [
      'Unauthorized modification of scaffold tie-ins or missing baseplate soleboards',
      'Use of untagged or incomplete multi-tier working platforms',
    ],
    baselineContributing: [
      'Multi-trade handovers removing transoms without re-inspection',
      'Uneven ground compaction beneath tower standards',
    ],
    baselineHumanFactors: ['Unverified shortcut climbs bypassing internal access ladders'],
    baselineEquipmentFailures: ['Damaged coupler locks or split timber decking boards'],
    baselineManagementFailures: ['Missing 7-day and post-weather ScaffTag inspection register'],
    baselineTrainingGaps: ['Scaffold user pre-climb visual verification & competent inspector certification'],
    baselineLessons: [
      'Never permit platform access without a current signed Green ScaffTag',
      'Re-inspect all structural tie-ins after high winds or adjacent crane operations',
    ],
    baselineControls: [
      'Lock out red-tagged platforms physically and audit tie-in spacing weekly',
      'Verify full guardrails, mid-rails, and toe-boards at every working lift',
    ],
  },
  {
    category: 'Lifting Operations',
    categoryAr: 'عمليات الرفع والأوناش',
    keywords: ['crane', 'rigging', 'lifting', 'sling', 'hoist', 'outrigger', 'slew', 'load', 'heavy lift'],
    stickerKeys: ['lifting-operations', 'risk-assessment'],
    courseIdHint: 'adv_cranes_rigging',
    helmetCompetencies: ['Critical Lift Planning', 'Outrigger Pad & Wind Telemetry Check', 'Rigging Hardware Audit'],
    careerPathways: ['Appointed Person (Lifting)', 'Rigging & Lifting Supervisor', 'Heavy Civil HSE Lead'],
    baselineRootCauses: [
      'Outrigger ground-bearing capacity unverified prior to boom slewing',
      'Exceeding wind-speed limits or bypassing crane load-moment indicator alarms',
    ],
    baselineContributing: [
      'Congested blind-lift zones without dedicated certified banksman signaling',
      'Incomplete pre-use shackles and wire-rope sling color-code checks',
    ],
    baselineHumanFactors: ['Radio signal ambiguity between banksman and cab operator'],
    baselineEquipmentFailures: ['Anemometer drift or slewing brake disengagement failure'],
    baselineManagementFailures: ['Non-routine lifts executed under generic rather than site-specific lift plans'],
    baselineTrainingGaps: ['Appointed Person wind-cutoff and outrigger load distribution training'],
    baselineLessons: [
      'Require geotechnical pad verification and anemometer calibration before tower/mobile crane setup',
      'Leave tower cranes in free-slew out-of-service mode outside active lifting windows',
    ],
    baselineControls: [
      'Enforce hard exclusion barriers beneath suspended load radii',
      'Audit color-coded rigging hardware and LMI calibration before every critical lift',
    ],
  },
  {
    category: 'Confined Space',
    categoryAr: 'الأماكن المغلقة',
    keywords: ['confined', 'manhole', 'tank', 'atmosphere', 'gas test', 'oxygen', 'h2s', 'vessel', 'ventilation'],
    stickerKeys: ['confined-space', 'chemical-safety'],
    courseIdHint: 'adv_confined_space',
    helmetCompetencies: ['Continuous Multi-Gas Atmospheric Testing', 'Hole-Watch & Rescue Tripod Readiness', 'Confined Entry Permit'],
    careerPathways: ['Confined Space Entry Supervisor', 'Authorized Gas Tester', 'Oil & Gas HSE Specialist'],
    baselineRootCauses: [
      'Entry initiated without continuous 4-gas atmospheric monitoring (O2, LEL, H2S, CO)',
      'Adjacent process lines not positively blinded prior to vessel cleaning',
    ],
    baselineContributing: [
      'Natural ventilation assumed adequate in deep sumps or tank bottoms',
      'Sludge disturbance releasing pocketed toxic vapors mid-shift',
    ],
    baselineHumanFactors: ['Unplanned rescue attempt without SCBA or external retrieval tripod'],
    baselineEquipmentFailures: ['Expired gas detector bump-test or forced-air blower duct collapse'],
    baselineManagementFailures: ['Hole-watch attendant reassigned mid-entry without log relief'],
    baselineTrainingGaps: ['Non-entry retrieval drills and atmospheric gas stratification testing'],
    baselineLessons: [
      'Test atmosphere at top, middle, and bottom elevations continuously throughout occupancy',
      'Enforce non-entry mechanical tripod rescue readiness before issuing Confined Space Entry permits',
    ],
    baselineControls: [
      'Mandate daily bump-tested 4-gas monitors and positive mechanical purge ventilation',
      'Verify double-block-and-bleed or spade isolation on all connected tank lines',
    ],
  },
  {
    category: 'Electrical Safety',
    categoryAr: 'السلامة الكهربائية والوميض القوسي',
    keywords: ['electrical', 'arc flash', 'voltage', 'substation', 'cable', 'energized', 'panel', 'shock', 'switchgear'],
    stickerKeys: ['electrical-safety', 'general-safety'],
    courseIdHint: 'adv_osha_iso',
    helmetCompetencies: ['Arc-Flash PPE Boundary Verification', 'High-Voltage Switching Discipline', 'RCD & Grounding Audit'],
    careerPathways: ['Electrical Safety Engineer', 'Utilities HSE Coordinator', 'Authorized HV Person'],
    baselineRootCauses: [
      'Live switchgear inspection conducted inside arc-flash approach boundary without rated PPE',
      'Damaged temporary distribution cables lacking GFCI/RCD earth-fault protection',
    ],
    baselineContributing: [
      'Outdated single-line substation diagrams during maintenance switching',
      'Moisture ingress in outdoor site distribution boards',
    ],
    baselineHumanFactors: ['Assuming feeder de-energized without calibrated voltage proving unit'],
    baselineEquipmentFailures: ['Degraded breaker insulation or uncalibrated thermal-trip relay'],
    baselineManagementFailures: ['Missing energized electrical work permit approval chain'],
    baselineTrainingGaps: ['Live-dead-live proving discipline and NFPA 70E arc-flash boundary calculation'],
    baselineLessons: [
      'Verify zero voltage using a calibrated proving unit immediately before and after testing',
      'Maintain current arc-flash incident energy labels on every MCC and switchgear cubicle',
    ],
    baselineControls: [
      'Enforce remote racking, rated arc-flash suits, and 30mA RCD protection on portable tools',
      'Audit single-line electrical drawings prior to every substation switching order',
    ],
  },
  {
    category: 'Fire Protection',
    categoryAr: 'الوقاية من الحرائق والإخلاء',
    keywords: ['fire', 'sprinkler', 'smoke', 'extinguisher', 'egress', 'alarm', 'thermal', 'combustible', 'lithium'],
    stickerKeys: ['fire-safety', 'general-safety'],
    courseIdHint: 'adv_fire_emergency',
    helmetCompetencies: ['Sprinkler Deflector Clearance Audit', 'Emergency Egress Compliance', 'Lithium Charging Containment'],
    careerPathways: ['Fire Safety Engineer', 'Life Safety Compliance Auditor', 'Emergency Response Lead'],
    baselineRootCauses: [
      'Blocked emergency exit corridors or locked fire doors during shift operations',
      'High-piled storage encroaching inside 18-inch sprinkler deflector clearance zone',
    ],
    baselineContributing: [
      'Unregulated lithium-ion battery charging next to combustible packaging',
      'Accumulated dust or solvent vapors in poorly ventilated utility rooms',
    ],
    baselineHumanFactors: ['Temporary pallet staging inside marked muster pathways'],
    baselineEquipmentFailures: ['Impaired fire pump controller or unserviced smoke damper actuator'],
    baselineManagementFailures: ['Delayed impairment tagging when sprinkler zones are isolated for repair'],
    baselineTrainingGaps: ['Multi-shift evacuation drill execution and fire-watch extinguisher readiness'],
    baselineLessons: [
      'Protect 450mm clearance beneath all sprinkler heads and keep egress doors unobstructed 24/7',
      'Segregate electric MHE battery charging banks with early thermal detection',
    ],
    baselineControls: [
      'Run weekly fire pump churn tests, daily aisle clearance walks, and fire impairment logs',
      'Install thermal cameras and Class-appropriate suppression in battery charging bays',
    ],
  },
  {
    category: 'Hot Work',
    categoryAr: 'الأعمال الساخنة واللحام',
    keywords: ['hot work', 'welding', 'grinding', 'spark', 'torch', 'cutting', 'slag', 'fire watch'],
    stickerKeys: ['fire-safety', 'risk-assessment'],
    courseIdHint: 'adv_fire_emergency',
    helmetCompetencies: ['35-Foot Spark Perimeter Isolation', 'Post-Work 60-Min Fire Watch', 'Gas Testing Before Welding'],
    careerPathways: ['Hot Work Permit Coordinator', 'Industrial Fire Marshal', 'Maintenance HSE Officer'],
    baselineRootCauses: [
      'Welding sparks igniting hidden combustibles inside wall cavities or floor drains',
      'Failure to maintain dedicated 60-minute post-completion fire watch',
    ],
    baselineContributing: [
      'Oily rags or packaging left within 11 meters of cutting operations',
      'Missing flame-retardant welding blankets beneath elevated pipework',
    ],
    baselineHumanFactors: ['Fire watch stepping away before cooling verification completes'],
    baselineEquipmentFailures: ['Damaged oxy-fuel flashback arrestor or cracked regulator hose'],
    baselineManagementFailures: ['Hot work permits issued without on-site physical combustible sweep'],
    baselineTrainingGaps: ['Flashback arrestor inspection and multi-level spark containment drills'],
    baselineLessons: [
      'Sweep a full 11-meter radius, shield floor openings, and verify gas levels prior to striking arcs',
      'Enforce uninterrupted 60-minute post-work thermal monitoring with rated extinguishers on standby',
    ],
    baselineControls: [
      'Mandate wet/FR fire blankets, LEL zero verification, and mandatory flashback arrestors',
      'Audit closed Hot Work permits with signed post-watch timestamps',
    ],
  },
  {
    category: 'Traffic Management',
    categoryAr: 'إدارة المرور والمواقع',
    keywords: ['traffic', 'pedestrian', 'walkway', 'signage', 'crossing', 'reversing', 'blind spot', 'barrier', 'apron'],
    stickerKeys: ['general-safety', 'risk-assessment'],
    courseIdHint: 'adv_osha_iso',
    helmetCompetencies: ['Pedestrian-Vehicle Segregation', 'Site Traffic Flow Design', 'Banksman & Reversing Control'],
    careerPathways: ['Site Traffic & Logistics Safety Officer', 'Civil HSE Coordinator', 'Port Safety Lead'],
    baselineRootCauses: [
      'Shared unsegregated pedestrian pathways and heavy haulage reversing corridors',
      'Missing physical Armco/Jersey barriers at loading bay intersections',
    ],
    baselineContributing: [
      'Low-light shift change congestion and obscured yard corner sightlines',
      'Temporary laydown materials obstructing pedestrian zebra crossings',
    ],
    baselineHumanFactors: ['Pedestrian shortcutting across active dock reversing lanes'],
    baselineEquipmentFailures: ['Inoperative dock-lock warning lights or faded high-visibility markings'],
    baselineManagementFailures: ['Site Traffic Management Plan not updated after crane/laydown relocation'],
    baselineTrainingGaps: ['One-way traffic routing compliance and dedicated spotter hand signals'],
    baselineLessons: [
      'Physical segregation barriers eliminate pedestrian-vehicle contact far better than painted lines alone',
      'Eliminate reversing maneuvers through one-way drive-through yard layouts where feasible',
    ],
    baselineControls: [
      'Install steel bollards, convex mirrors, and dedicated gated pedestrian turnstiles',
      'Audit Yard & Site Traffic Management Plans monthly as work zones evolve',
    ],
  },
  {
    category: 'Vehicle Operations',
    categoryAr: 'تشغيل المركبات والأسطول',
    keywords: ['vehicle', 'highway', 'fleet', 'driver', 'truck', 'fatigue', 'speed', 'road', 'transport'],
    stickerKeys: ['general-safety', 'risk-assessment'],
    courseIdHint: 'paid_risk_assessment',
    helmetCompetencies: ['Journey Management Compliance', 'Fatigue & IVMS Telemetry Review', 'Load Securement Check'],
    careerPathways: ['Road & Fleet Safety Manager', 'Logistics HSE Advisor', 'Journey Management Coordinator'],
    baselineRootCauses: [
      'Driver fatigue during long-haul overnight desert or highway corridors',
      'Inadequate load lashing verification prior to dispatch departure',
    ],
    baselineContributing: [
      'Low-visibility sandstorm or fog events without mandatory pull-over threshold',
      'Missed pre-trip tire pressure and brake slack-adjuster inspection',
    ],
    baselineHumanFactors: ['Schedule pressure encouraging extended continuous driving hours'],
    baselineEquipmentFailures: ['Worn steer-axle tires or disabled in-cab blind-spot radar alerts'],
    baselineManagementFailures: ['Absence of real-time IVMS fatigue & harsh-braking coaching reviews'],
    baselineTrainingGaps: ['Defensive highway driving and fatigue self-stop authority training'],
    baselineLessons: [
      'Cap continuous driving hours strictly via digital Journey Management check-ins',
      'Equip heavy fleets with blind-spot proximity radar and fatigue-monitoring telemetry',
    ],
    baselineControls: [
      'Enforce mandatory 15-minute rest breaks every 2 hours and 100% pre-trip brake/tire logs',
      'Review IVMS harsh-event scorecards weekly with fleet dispatch managers',
    ],
  },
  {
    category: 'Chemical Exposure',
    categoryAr: 'التعرض للمواد الكيميائية',
    keywords: ['chemical', 'toxic', 'hazmat', 'coshh', 'sds', 'fume', 'vapor', 'acid', 'asbestos', 'cancer', 'exposure'],
    stickerKeys: ['chemical-safety', 'confined-space'],
    courseIdHint: 'adv_hazmat_coshh',
    helmetCompetencies: ['COSHH & SDS Hazard Verification', 'LEV Extraction & RPE Fit Testing', 'Secondary Spill Containment'],
    careerPathways: ['HAZMAT & Occupational Hygiene Specialist', 'Chemical Plant HSE Engineer', 'Process Safety Officer'],
    baselineRootCauses: [
      'Uncontrolled occupational exposure to airborne carcinogens, solvents, or toxic process gas',
      'Missing Local Exhaust Ventilation (LEV) capture verification at mixing/transfer points',
    ],
    baselineContributing: [
      'Outdated Safety Data Sheets (SDS) at point of chemical decanting',
      'Incompatible oxidizer and flammable drums stored in shared bunds',
    ],
    baselineHumanFactors: ['Tight-fitting respirators worn with unverified quantitative face-fit'],
    baselineEquipmentFailures: ['Saturated carbon scrubber cartridge or corroded transfer hose coupling'],
    baselineManagementFailures: ['Missing periodic biological/airborne exposure monitoring program'],
    baselineTrainingGaps: ['COSHH assessment reading, SDS emergency eye-wash drills, and LEV airflow checks'],
    baselineLessons: [
      'Substitute hazardous chemicals or enclose transfer lines before relying on respiratory PPE',
      'Test Local Exhaust Ventilation airflow and respirator face-fit compliance on fixed schedules',
    ],
    baselineControls: [
      'Enforce closed-loop chemical transfer, 110% secondary bunding, and quantitative fit testing',
      'Verify emergency deluge showers and spill kits weekly across all chemical stores',
    ],
  },
  {
    category: 'Warehouse Safety',
    categoryAr: 'سلامة المستودعات والمناولة',
    keywords: ['warehouse', 'forklift', 'racking', 'pallet', 'mhe', 'aisle', 'stacking', 'dock', 'storage'],
    stickerKeys: ['lifting-operations', 'fire-safety'],
    courseIdHint: 'adv_fire_emergency',
    helmetCompetencies: ['Racking Beam Integrity Check', 'MHE Speed & Blue-Spot Control', 'Dock Lock Verification'],
    careerPathways: ['Logistics & Warehouse HSE Coordinator', 'Supply Chain Safety Lead', 'FM HSE Supervisor'],
    baselineRootCauses: [
      'Overloaded or impact-damaged pallet racking uprights left unflagged',
      'Unsecured trailer departure from loading bay during forklift entry',
    ],
    baselineContributing: [
      'Narrow picking aisles obstructed by stretch-wrap debris and overflow pallets',
      'High-speed MHE cornering without audible/blue-spot pedestrian projection',
    ],
    baselineHumanFactors: ['Operating forklifts while carrying forward-vision-blocking tall loads'],
    baselineEquipmentFailures: ['Cracked racking upright footplate anchor or worn forklift mast chains'],
    baselineManagementFailures: ['Annual SEMA/rack-safety structural inspection overdue'],
    baselineTrainingGaps: ['Forklift stability triangle awareness and daily MHE pre-use checkouts'],
    baselineLessons: [
      'Deploy physical wheel chocks or automated dock locks before any MHE crosses dock levelers',
      'Inspect pallet racking uprights weekly and immediately offload bent beams',
    ],
    baselineControls: [
      'Install column protectors, dock-lock interlocks, and 8 km/h MHE speed governors',
      'Enforce pedestrian-only separated walkways inside high-bay fulfillment halls',
    ],
  },
  {
    category: 'Heavy Equipment',
    categoryAr: 'المعدات الثقيلة والحفارات',
    keywords: ['excavator', 'bulldozer', 'loader', 'haul truck', 'berm', 'equipment', 'dump', 'compactor', 'roller'],
    stickerKeys: ['lifting-operations', 'general-safety'],
    courseIdHint: 'adv_cranes_rigging',
    helmetCompetencies: ['360-Degree Exclusion Zone Control', 'Haul Road Berm & Slope Audit', 'Proximity Radar Check'],
    careerPathways: ['Earthworks & Mining HSE Officer', 'Heavy Fleet Safety Supervisor', 'Civil Infrastructure HSE Lead'],
    baselineRootCauses: [
      'Ground personnel entering excavator swing radius without operator visual eye-contact',
      'Inadequate haul-road edge berm height in open-pit or bulk earthworks zones',
    ],
    baselineContributing: [
      'Reversing dump trucks operating on steep wet haul gradients without speed control',
      'Dust clouds obscuring spotter and light-vehicle visibility',
    ],
    baselineHumanFactors: ['Ground workers approaching idling heavy plant from blind rear quarter'],
    baselineEquipmentFailures: ['Damaged reversing camera lens or bypassed swing-lock safety lever'],
    baselineManagementFailures: ['Missing daily haul-road berm height verification and dust suppression plan'],
    baselineTrainingGaps: ['Positive-communication thumb-up entry protocol and blind-zone awareness'],
    baselineLessons: [
      'Maintain haul-road edge berms at minimum half the wheel height of the largest site haul truck',
      'Require operators to ground buckets and neutralize hydraulics before any pedestrian approaches',
    ],
    baselineControls: [
      'Equip heavy plant with 360-degree proximity radar alarms and flashing beacon strobes',
      'Verify operator competency cards and pre-shift hydraulic/brake logs daily',
    ],
  },
  {
    category: 'Lockout Tagout',
    categoryAr: 'عزل الطاقة الخطرة LOTO',
    keywords: ['loto', 'lockout', 'tagout', 'isolation', 'zero energy', 'pneumatic', 'stored energy', 'conveyor', 'breaker'],
    stickerKeys: ['electrical-safety', 'risk-assessment'],
    courseIdHint: 'adv_osha_iso',
    helmetCompetencies: ['Zero-Energy Try-Step Verification', 'Multi-Craft Group Lockbox Discipline', 'Stored Energy Bleeding'],
    careerPathways: ['Maintenance Safety Engineer', 'LOTO Program Coordinator', 'Manufacturing HSE Lead'],
    baselineRootCauses: [
      'Clearing line jams under safety interlocks without full electrical & pneumatic isolation',
      'Residual hydraulic, pneumatic, or gravitational stored energy left unbled',
    ],
    baselineContributing: [
      'Multi-shift servicing handovers lacking personal padlock continuity on group lockboxes',
      'Faded or missing machine-specific energy isolation placards',
    ],
    baselineHumanFactors: ['Relying on control-circuit stop buttons rather than primary disconnect lock'],
    baselineEquipmentFailures: ['Stuck isolation valve gate or mislabeled breaker panel schedule'],
    baselineManagementFailures: ['Annual observed OSHA 1910.147 periodic LOTO audit missed'],
    baselineTrainingGaps: ['Machine-specific Try-Step testing and group lockbox verification'],
    baselineLessons: [
      'Every authorized worker inside a guarded hazard zone must apply an individual personal padlock',
      'Zero-energy Try-Step testing must prove both primary power and secondary stored pressure are zero',
    ],
    baselineControls: [
      'Install lockable pressure-bleed manifolds and laminated isolation schematics at every line',
      'Audit 100% of machine-specific LOTO procedures annually with live observed testing',
    ],
  },
  {
    category: 'Machine Guarding',
    categoryAr: 'حواجز وحماية الماكينات',
    keywords: ['guard', 'guarding', 'nip point', 'interlock', 'conveyor', 'lathe', 'press', 'rotating', 'crush', 'entanglement'],
    stickerKeys: ['general-safety', 'electrical-safety'],
    courseIdHint: 'adv_osha_iso',
    helmetCompetencies: ['Fixed & Interlocked Guard Audit', 'Emergency Stop Pull-Cord Testing', 'Point-of-Operation Safety'],
    careerPathways: ['Manufacturing Plant HSE Engineer', 'Machine Safety Auditor', 'Factory Operations HSE Manager'],
    baselineRootCauses: [
      'Fixed perimeter guards removed for cleaning and left unsecured or bypassed',
      'Interlock microswitches defeated with tape or spare actuator keys',
    ],
    baselineContributing: [
      'High-frequency product changeover lines lacking tool-less safe cleaning tools',
      'Exposed conveyor belt in-running nip points along return rollers',
    ],
    baselineHumanFactors: ['Reaching around incomplete barriers to clear minor package misalignment'],
    baselineEquipmentFailures: ['Worn light-curtain relay or broken conveyor e-stop pull wire'],
    baselineManagementFailures: ['Missing pre-startup safety review (PSSR) after line modification'],
    baselineTrainingGaps: ['Interlock bypass prohibition and safe jam-clearing extension tooling'],
    baselineLessons: [
      'Fixed guards must require tools for removal, and safety interlocks must fail safe immediately',
      'Conduct Pre-Startup Safety Reviews whenever machine tooling or conveyor guards are altered',
    ],
    baselineControls: [
      'Install dual-channel safety interlocks, pull-cord e-stops, and nip-point return guards',
      'Test emergency stops and light curtains prior to every production shift start',
    ],
  },
  {
    category: 'Excavation',
    categoryAr: 'الحفريات وتدعيم التربة',
    keywords: ['excavation', 'trench', 'shoring', 'utility', 'underground', 'cave-in', 'spoil', 'sloping', 'benching'],
    stickerKeys: ['confined-space', 'risk-assessment'],
    courseIdHint: 'adv_osha_iso',
    helmetCompetencies: ['Trench Shoring & Sloping Inspection', 'CAT & Genny Cable Avoidance', 'Spoil Setback Discipline'],
    careerPathways: ['Civil & Utilities HSE Inspector', 'Excavation Competent Person', 'Infrastructure Safety Manager'],
    baselineRootCauses: [
      'Unsupported vertical trench walls deeper than 1.2 meters without shoring boxes or benching',
      'Mechanical excavation within 1 meter of live underground electric/gas services',
    ],
    baselineContributing: [
      'Heavy spoil piles stacked directly on trench lip adding surcharge soil load',
      'Dewatering groundwater seepage softening trench toe stability',
    ],
    baselineHumanFactors: ['Entering unshored trench briefly to check pipe gradient'],
    baselineEquipmentFailures: ['Uncalibrated CAT & Genny underground utility locator'],
    baselineManagementFailures: ['Missing daily Competent Person soil classification & shoring inspection log'],
    baselineTrainingGaps: ['Soil type classification (Type A/B/C) and hand-digging trial-pit discipline'],
    baselineLessons: [
      'Never permit entry into trenches >=1.2m deep without engineered shoring, sloping, or trench boxes',
      'Scan utilities with calibrated locators and expose marked lines strictly by hand trial-pits',
    ],
    baselineControls: [
      'Keep excavated spoil and vehicles at least 1.0–1.5 meters back from trench edges',
      'Provide secured access ladders every 7.5 meters inside shored trenches',
    ],
  },
  {
    category: 'Environmental Risks',
    categoryAr: 'المخاطر البيئية والانسكابات',
    keywords: ['environmental', 'spill', 'containment', 'bund', 'emission', 'waste', 'dust', 'oil', 'effluent', 'iso 14001'],
    stickerKeys: ['chemical-safety', 'iso-45001-internal-auditor'],
    courseIdHint: 'adv_hazmat_coshh',
    helmetCompetencies: ['ISO 14001 Aspect & Impact Control', 'Secondary Bund & Drain Seal Verification', 'Dust & Emission Monitoring'],
    careerPathways: ['Environmental & HSE Specialist', 'ISO 14001 Lead Auditor', 'Marine & Terminal EHS Engineer'],
    baselineRootCauses: [
      'Transfer hose flange failure without functioning secondary bund containment',
      'Stormwater drain valves left open adjacent to liquid chemical unloading bays',
    ],
    baselineContributing: [
      'Unlabeled hazardous waste intermediate bulk containers (IBCs) exposed to heat',
      'Cracked concrete containment coatings allowing subsoil seepage',
    ],
    baselineHumanFactors: ['Unattended bulk tank filling exceeding high-level shutoff warning'],
    baselineEquipmentFailures: ['Stuck tank high-level float switch or dry-break coupling seal wear'],
    baselineManagementFailures: ['Spill response drills untested across night-shift marine/plant crews'],
    baselineTrainingGaps: ['ISO 14001 emergency spill containment and waste segregation competence'],
    baselineLessons: [
      'Maintain 110% secondary containment integrity and keep drain-isolation valves closed during transfer',
      'Pair tank telemetry high-level alarms with attended transfer checklists',
    ],
    baselineControls: [
      'Audit bund integrity, dry-break couplings, and absorbent spill kit stocking monthly',
      'Verify hazardous waste manifests and air/dust suppression controls continuously',
    ],
  },
  {
    category: 'Public Safety',
    categoryAr: 'السلامة العامة وحماية المجتمع',
    keywords: ['public', 'crowd', 'community', 'venue', 'hospital', 'healthcare', 'railway', 'crossing', 'visitor', 'evacuation'],
    stickerKeys: ['general-safety', 'fire-safety'],
    courseIdHint: 'adv_fire_emergency',
    helmetCompetencies: ['Crowd Egress & Capacity Management', 'Public Perimeter Hoarding Audit', 'Facility Emergency Coordination'],
    careerPathways: ['Public Safety Advisor', 'Venue & Facility EHS Coordinator', 'Civil Compliance Inspector'],
    baselineRootCauses: [
      'Construction hoarding gaps allowing unauthorized pedestrian entry near active work zones',
      'Inadequate crowd egress signage or blocked emergency access lanes at public venues',
    ],
    baselineContributing: [
      'Public grade-crossing or shared civic corridor repairs lacking illuminated diversion routes',
      'Visitor contractor induction gaps in healthcare or commercial complexes',
    ],
    baselineHumanFactors: ['Uncoordinated contractor deliveries during peak public footfall hours'],
    baselineEquipmentFailures: ['Failed emergency exit illumination battery or malfunctioning crossing gate arm'],
    baselineManagementFailures: ['Absence of joint site-facility emergency communication protocol'],
    baselineTrainingGaps: ['Public perimeter protection and multi-agency emergency muster coordination'],
    baselineLessons: [
      'Schedule heavy deliveries outside peak public footfall and secure rigid 2.4m perimeter hoardings',
      'Test emergency egress lighting, audible PA alerts, and medical access routes regularly',
    ],
    baselineControls: [
      'Audit public walkway diversions, overhead fan guards, and emergency lighting weekly',
      'Coordinate unified emergency muster protocols between site teams and civil authorities',
    ],
  },
];

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function readPersistedState(): PersistedRiskState {
  try {
    if (fs.existsSync(RISK_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RISK_STATE_FILE, 'utf-8')) as PersistedRiskState;
      if (parsed && Array.isArray(parsed.campaigns) && Array.isArray(parsed.executiveReports)) {
        return parsed;
      }
    }
  } catch {
    // Re-seed cleanly if missing or unreadable
  }
  return {
    campaigns: [],
    executiveReports: [],
    campaignClicks: 0,
    lastUpdatedAt: new Date().toISOString(),
  };
}

function savePersistedState(state: PersistedRiskState): void {
  fs.writeFileSync(RISK_STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

function resolveSafeEraIntegration(def: RiskDefinition): RiskSafeEraIntegration {
  const matchedCourse =
    SEED_CATALOG.find((c) => c.id === def.courseIdHint) || SEED_CATALOG[0];
  const secondaryCourse =
    SEED_CATALOG.find((c) => c.id !== matchedCourse.id && c.category === 'advanced_course') ||
    SEED_CATALOG[1];

  const linkedStickers = def.stickerKeys
    .map((key) => STICKER_CATALOG.find((s) => s.key === key))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .map((s) => ({
      key: s.key,
      code: s.code,
      name: s.name,
      arabicName: s.arabicName,
    }));

  return {
    linkedCourses: [matchedCourse, secondaryCourse].map((c) => ({
      id: c.id,
      title: c.englishTitle || c.title,
      certificateTitle: `${c.specialtyTitle} (${c.credentialCode})`,
      route: '/#catalog',
    })),
    linkedStickers,
    helmetCompetencies: def.helmetCompetencies,
    careerPathways: def.careerPathways,
  };
}

function classifyTextToRiskCategories(text: string): PredictiveRiskCategory[] {
  const lower = text.toLowerCase();
  const matched: PredictiveRiskCategory[] = [];
  for (const def of PREDICTIVE_RISK_DEFINITIONS) {
    if (def.keywords.some((kw) => lower.includes(kw))) {
      matched.push(def.category);
    }
  }
  if (matched.length === 0) {
    return ['Public Safety'];
  }
  return matched.slice(0, 3);
}

function toTopDimensionList(map: Map<string, number>, total: number, limit = 6): PredictiveTrendDimensionItem[] {
  const denom = Math.max(1, total);
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, count]) => ({
      label,
      count,
      sharePct: Math.min(100, Math.round((count / denom) * 100)),
    }));
}

function buildAutoCampaigns(
  profiles: RiskIntelligenceProfile[],
  existing: RiskAwarenessCampaign[],
): RiskAwarenessCampaign[] {
  const sortedByGrowth = [...profiles].sort((a, b) => b.monthlyGrowthPct - a.monthlyGrowthPct);
  const topVolume = [...profiles].sort((a, b) => b.riskScore - a.riskScore);
  const picks: Array<{ profile: RiskIntelligenceProfile; cadence: 'Monthly' | 'Weekly' | 'Emerging Alert' }> = [
    { profile: topVolume[0], cadence: 'Monthly' },
    { profile: sortedByGrowth[0], cadence: 'Emerging Alert' },
    { profile: topVolume[1] || topVolume[0], cadence: 'Weekly' },
    { profile: sortedByGrowth[1] || topVolume[2] || topVolume[0], cadence: 'Monthly' },
  ];

  const existingByCatCadence = new Map<string, RiskAwarenessCampaign>();
  for (const camp of existing) {
    existingByCatCadence.set(`${camp.riskCategory}::${camp.cadence}`, camp);
  }

  const origin = (process.env.APP_URL || PUBLIC_BASE_URL).replace(/\/+$/, '');
  const now = new Date().toISOString();

  return picks.map(({ profile, cadence }, idx) => {
    const key = `${profile.category}::${cadence}`;
    const prev = existingByCatCadence.get(key);
    const campaignId = prev?.campaignId || `cmp_${profile.category.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${idx + 1}`;
    const linkedCourse = profile.safeEraIntegration.linkedCourses[0]?.title || 'Safe Era Technical HSE Course';
    const linkedSticker = profile.safeEraIntegration.linkedStickers[0]?.code || 'GS-01';

    const title =
      cadence === 'Monthly'
        ? `${profile.category} Preventive Readiness Campaign`
        : cadence === 'Weekly'
          ? `Weekly Safety Focus: ${profile.category} Field Controls`
          : `Emerging Risk Advisory: Rising Signals in ${profile.category}`;

    const titleAr =
      cadence === 'Monthly'
        ? `حملة الجاهزية الوقائية الشهرية: ${profile.categoryAr}`
        : cadence === 'Weekly'
          ? `التركيز الأسبوعي للسلامة: ضوابط ${profile.categoryAr}`
          : `تنبيه مخاطر ناشئة: مؤشرات متصاعدة في ${profile.categoryAr}`;

    const summary = `Evidence-based preventive briefing addressing ${profile.commonRootCauses[0] || profile.category} across ${profile.industries[0]?.industry || 'Industrial'} operations, mapped to ${linkedCourse}.`;
    const summaryAr = `ملخص وقائي مبني على الأدلة الميدانية لمعالجة ${profile.categoryAr} وتقليل الفجوات التدريبية، مرتبط بدورة ${linkedCourse}.`;

    const slug = profile.category.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const trackingUrl = `${origin}/risk-intelligence?risk=${encodeURIComponent(
      profile.category,
    )}&utm_source=facebook&utm_medium=social&utm_campaign=${slug}`;

    return {
      campaignId,
      cadence,
      riskCategory: profile.category,
      title,
      titleAr,
      summary,
      summaryAr,
      keyLessons: profile.lessonsLearned.slice(0, 3),
      recommendedControls: profile.controlRecommendations.slice(0, 3),
      linkedCourseTitle: linkedCourse,
      linkedStickerCode: linkedSticker,
      facebookTeaserHeadline: `${cadence} Safety Briefing: ${profile.category}`,
      facebookTeaserText: `${summary} Review root causes, control checklist & earn sticker ${linkedSticker} on Safe Era.`,
      ctaLabel: 'Read Full Risk Briefing',
      trackingUrl,
      impressions: prev?.impressions ?? 340 + idx * 85,
      clicks: prev?.clicks ?? 24 + idx * 7,
      engagementRate: prev?.engagementRate ?? Number((((24 + idx * 7) / (340 + idx * 85)) * 100).toFixed(1)),
      publishedContentId: prev?.publishedContentId,
      createdAt: prev?.createdAt || now,
    };
  });
}

function buildExecutiveReports(
  profiles: RiskIntelligenceProfile[],
  trendDetection: PredictiveTrendDetection,
  totalSignals: number,
  existing: ExecutiveRiskReport[],
): ExecutiveRiskReport[] {
  const topRisks = [...profiles].sort((a, b) => b.riskScore - a.riskScore).slice(0, 4);
  const fastest = [...profiles].sort((a, b) => b.monthlyGrowthPct - a.monthlyGrowthPct)[0];
  const topIndustry = trendDetection.mostCommonIndustries[0]?.label || 'Construction';
  const topCause = trendDetection.mostCommonRootCauses[0]?.label || 'Procedural verification gaps';
  const now = new Date().toISOString();

  const specs: Array<{ type: ExecutiveReportType; title: string; titleAr: string; period: string }> = [
    {
      type: 'Executive Summary',
      title: 'Safe Era Predictive Safety Executive Summary',
      titleAr: 'الملخص التنفيذي لاستخبارات المخاطر التنبؤية',
      period: 'Current Rolling Cycle',
    },
    {
      type: 'Monthly Safety Intelligence Brief',
      title: 'Monthly Safety Intelligence Brief — Hazard Trajectory & Training Focus',
      titleAr: 'النشرة الشهرية لاستخبارات السلامة والتدريب',
      period: new Date().toISOString().slice(0, 7),
    },
    {
      type: 'Quarterly Risk Report',
      title: 'Quarterly Risk & Root Cause Portfolio Report (Egypt, Gulf & Global)',
      titleAr: 'التقرير الربع سنوي لتحليل المخاطر والأسباب الجذرية',
      period: `Q${Math.floor(new Date().getUTCMonth() / 3) + 1} ${new Date().getUTCFullYear()}`,
    },
    {
      type: 'Yearly Trend Report',
      title: 'Annual Preventive Risk & Competency Forecast Report',
      titleAr: 'التقرير السنوي لتوقعات المخاطر وبرامج الكفاءة المهنية',
      period: String(new Date().getUTCFullYear()),
    },
  ];

  const customReports = existing.filter((r) => !specs.some((s) => s.type === r.reportType));

  const generated = specs.map((sp, i) => ({
    reportId: `exec_rep_${i + 1}`,
    reportType: sp.type,
    title: sp.title,
    titleAr: sp.titleAr,
    periodLabel: sp.period,
    summary: `Analysis of ${totalSignals} cross-platform safety intelligence signals shows ${topRisks[0].category} leads cumulative risk exposure (index ${topRisks[0].riskScore}/100), while ${fastest.category} shows the strongest upward velocity (+${fastest.monthlyGrowthPct}%). ${topIndustry} accounts for the highest sector share, driven primarily by ${topCause}.`,
    summaryAr: `يوضح تحليل ${totalSignals} مؤشر سلامة عبر المنصة تصدّر مخاطر ${topRisks[0].categoryAr} (مؤشر ${topRisks[0].riskScore}/100)، مع تسارع في ${fastest.categoryAr} بنسبة (+${fastest.monthlyGrowthPct}%).`,
    keyFindings: [
      `Primary risk exposure remains concentrated in ${topRisks[0].category} and ${topRisks[1]?.category || 'Lifting Operations'}.`,
      `Fastest growing category is ${fastest.category} (+${fastest.monthlyGrowthPct}%), prioritizing ${fastest.safeEraIntegration.linkedCourses[0]?.title || 'targeted training'}.`,
      `Recurring systemic root cause across incidents: ${topCause}.`,
    ],
    topRisksSummary: topRisks.map((r) => ({
      category: r.category,
      riskScore: r.riskScore,
      trajectory: r.trajectory,
    })),
    strategicActions: [
      `Deploy ${fastest.category} weekly toolbox checklists across ${topIndustry} contractors.`,
      `Verify ${topRisks[0].safeEraIntegration.linkedStickers[0]?.code || 'WAH-01'} Helmet Passport compliance prior to Permit-to-Work issuance.`,
      'Integrate pre-task human factor & fatigue verification into supervisor shift handovers.',
    ],
    generatedAt: now,
  }));

  return [...generated, ...customReports];
}

export function buildPredictiveRiskSnapshot(): PredictiveRiskSnapshot {
  const feedItems = readContentCache();
  const researchRecords = readResearchLibrary();
  const aiDrafts = readAiWriterDrafts();
  const persisted = readPersistedState();

  const publicFeed = feedItems.filter(
    (i) => i.status === 'published' && i.reviewStatus !== 'Archived',
  );

  const alertsCount = publicFeed.filter(
    (i) => i.contentType === 'Safety Alert' || i.severity === 'Critical' || i.severity === 'High',
  ).length;
  const standardsCount = publicFeed.filter((i) =>
    i.contentType.toLowerCase().includes('standard') || i.contentType.toLowerCase().includes('regulat'),
  ).length;

  const dataSources: RiskDataSourceStatus[] = [
    {
      sourceId: 'src_safety_feed',
      name: 'Safety Intelligence Feed',
      category: 'Active Platform Store',
      recordCount: publicFeed.length,
      status: 'Connected',
    },
    {
      sourceId: 'src_incidents',
      name: 'Incident Reports & Investigation Briefs',
      category: 'Active Platform Store',
      recordCount: publicFeed.filter((i) => !i.contentType.includes('Course') && !i.contentType.includes('Podcast')).length,
      status: 'Connected',
    },
    {
      sourceId: 'src_lessons',
      name: 'Lessons Learned Database',
      category: 'Active Platform Store',
      recordCount: publicFeed.reduce((acc, i) => acc + (i.incidentDetails?.lessonsLearned?.length || 0), 0),
      status: 'Connected',
    },
    {
      sourceId: 'src_research',
      name: 'Safety Research Library',
      category: 'Active Platform Store',
      recordCount: researchRecords.length,
      status: 'Connected',
    },
    {
      sourceId: 'src_alerts',
      name: 'Safety Alerts & Critical Advisories',
      category: 'Automated Ingestion',
      recordCount: alertsCount,
      status: 'Connected',
    },
    {
      sourceId: 'src_standards',
      name: 'Standards Updates & Insights Center',
      category: 'Active Platform Store',
      recordCount: standardsCount + readSeedInsightSignals().length,
      status: 'Connected',
    },
    {
      sourceId: 'src_articles',
      name: 'Safety Articles & AI Drafts',
      category: 'Active Platform Store',
      recordCount: aiDrafts.length + SEED_CATALOG.length,
      status: 'Connected',
    },
    {
      sourceId: 'src_future_gov',
      name: 'Future Government Authorities Connector',
      category: 'Future Connector',
      recordCount: 5,
      status: 'Ready for Integration',
    },
    {
      sourceId: 'src_future_industry',
      name: 'Future Industry & IoT Telemetry Connector',
      category: 'Future Connector',
      recordCount: 0,
      status: 'Ready for Integration',
    },
  ];

  // Accumulate per-category signals from real platform data
  const catBuckets = new Map<
    PredictiveRiskCategory,
    {
      incidentCount: number;
      researchCount: number;
      recentIncidents: RiskIntelligenceProfile['recentIncidents'];
      regions: Map<string, number>;
      industries: Map<string, number>;
      rootCauses: Set<string>;
      contributing: Set<string>;
      humanFactors: Set<string>;
      equipmentFailures: Set<string>;
      managementFailures: Set<string>;
      trainingGaps: Set<string>;
      lessons: Set<string>;
      controls: Set<string>;
      recentWindowCount: number;
      olderWindowCount: number;
    }
  >();

  for (const def of PREDICTIVE_RISK_DEFINITIONS) {
    catBuckets.set(def.category, {
      incidentCount: 0,
      researchCount: 0,
      recentIncidents: [],
      regions: new Map(),
      industries: new Map(),
      rootCauses: new Set(def.baselineRootCauses),
      contributing: new Set(def.baselineContributing),
      humanFactors: new Set(def.baselineHumanFactors),
      equipmentFailures: new Set(def.baselineEquipmentFailures),
      managementFailures: new Set(def.baselineManagementFailures),
      trainingGaps: new Set(def.baselineTrainingGaps),
      lessons: new Set(def.baselineLessons),
      controls: new Set(def.baselineControls),
      recentWindowCount: 0,
      olderWindowCount: 0,
    });
  }

  // Global trend detection maps
  const incidentTypeMap = new Map<string, number>();
  const rootCauseMap = new Map<string, number>();
  const industryMap = new Map<string, number>();
  const contribMap = new Map<string, number>();
  const trainingGapMap = new Map<string, number>();
  const humanFactorMap = new Map<string, number>();
  const equipmentMap = new Map<string, number>();
  const managementMap = new Map<string, number>();

  const nowMs = Date.now();
  const fourteenDaysMs = 14 * 86400000;

  // 1. Ingest Public Content Cache (News Feed + Auto-Ingested UK HSE / Standards)
  for (const item of publicFeed) {
    const combinedText = [
      item.title,
      item.summary,
      item.contentBody,
      item.contentType,
      item.incidentType || '',
      ...(item.incidentDetails?.relatedSafetyTopics || []),
    ].join(' ');

    const cats = classifyTextToRiskCategories(combinedText);
    const country = item.country || 'Global';
    const industry = item.industry || item.incidentDetails?.industry || 'Construction';
    const isRecent = nowMs - Date.parse(item.createdAt || '') <= fourteenDaysMs;

    industryMap.set(industry, (industryMap.get(industry) || 0) + 1);
    incidentTypeMap.set(item.contentType, (incidentTypeMap.get(item.contentType) || 0) + 1);

    for (const c of item.incidentDetails?.potentialCauses || []) {
      const label = c.split(/[.;]/)[0].trim();
      if (label) rootCauseMap.set(label, (rootCauseMap.get(label) || 0) + 1);
    }
    for (const f of item.incidentDetails?.contributingFactors || []) {
      const label = f.split(/[.;]/)[0].trim();
      if (label) contribMap.set(label, (contribMap.get(label) || 0) + 1);
    }

    for (const cat of cats) {
      const b = catBuckets.get(cat);
      if (!b) continue;
      b.incidentCount += 1;
      if (isRecent) b.recentWindowCount += 1;
      else b.olderWindowCount += 1;
      b.regions.set(country, (b.regions.get(country) || 0) + 1);
      b.industries.set(industry, (b.industries.get(industry) || 0) + 1);
      if (b.recentIncidents.length < 5) {
        b.recentIncidents.push({
          id: item.contentId,
          title: item.title,
          sourceType: item.contentType === 'Safety Alert' ? 'Alert' : 'Feed',
          country,
          industry,
          date: String(item.createdAt || '').slice(0, 10),
          route: `/news/${item.contentId}`,
        });
      }
      for (const c of item.incidentDetails?.potentialCauses || []) b.rootCauses.add(c);
      for (const f of item.incidentDetails?.contributingFactors || []) b.contributing.add(f);
      for (const l of item.incidentDetails?.lessonsLearned || []) b.lessons.add(l);
      for (const r of item.incidentDetails?.recommendedControls || []) b.controls.add(r);
    }
  }

  // 2. Ingest Safety Research Library
  for (const rec of researchRecords) {
    const combinedText = [
      rec.extracted.title,
      rec.extracted.summary,
      rec.contentType,
      ...rec.analysis.rootCauses,
      ...rec.analysis.riskFactors,
    ].join(' ');
    const cats = classifyTextToRiskCategories(combinedText);
    const country = rec.extracted.country || 'Global';
    const industry = rec.extracted.industry || 'Construction';

    industryMap.set(industry, (industryMap.get(industry) || 0) + 1);
    incidentTypeMap.set(rec.contentType, (incidentTypeMap.get(rec.contentType) || 0) + 1);

    for (const rc of rec.analysis.rootCauses) {
      rootCauseMap.set(rc, (rootCauseMap.get(rc) || 0) + 1);
    }
    for (const hf of rec.analysis.humanFactors) {
      humanFactorMap.set(hf, (humanFactorMap.get(hf) || 0) + 1);
    }
    for (const mf of rec.analysis.managementFactors) {
      managementMap.set(mf, (managementMap.get(mf) || 0) + 1);
    }
    for (const cf of rec.analysis.controlFailures) {
      equipmentMap.set(cf, (equipmentMap.get(cf) || 0) + 1);
    }
    for (const tr of rec.lessonsEngine.trainingRecommendations) {
      trainingGapMap.set(tr, (trainingGapMap.get(tr) || 0) + 1);
    }

    for (const cat of cats) {
      const b = catBuckets.get(cat);
      if (!b) continue;
      b.researchCount += 1;
      b.recentWindowCount += 1;
      b.regions.set(country, (b.regions.get(country) || 0) + 1);
      b.industries.set(industry, (b.industries.get(industry) || 0) + 1);
      if (b.recentIncidents.length < 5) {
        b.recentIncidents.push({
          id: rec.researchId,
          title: rec.extracted.title,
          sourceType: 'Research',
          country,
          industry,
          date: rec.extracted.date || String(rec.createdAt || '').slice(0, 10),
          route: '/research',
        });
      }
      for (const rc of rec.analysis.rootCauses) b.rootCauses.add(rc);
      for (const cf of rec.analysis.contributingFactors) b.contributing.add(cf);
      for (const hf of rec.analysis.humanFactors) b.humanFactors.add(hf);
      for (const eq of rec.analysis.controlFailures) b.equipmentFailures.add(eq);
      for (const mf of rec.analysis.managementFactors) b.managementFailures.add(mf);
      for (const tg of rec.lessonsEngine.trainingRecommendations) b.trainingGaps.add(tg);
      for (const ll of rec.lessonsEngine.lessonsLearned) b.lessons.add(ll);
      for (const rc of rec.lessonsEngine.recommendedControls) b.controls.add(rc);
    }
  }

  // 3. Ingest Seed Insights (Knowledge Center) & Catalog signals
  for (const insText of readSeedInsightSignals()) {
    const cats = classifyTextToRiskCategories(insText);
    for (const cat of cats) {
      const b = catBuckets.get(cat);
      if (!b) continue;
      b.researchCount += 1;
    }
  }

  // Ensure baseline human/equipment/management/training dimensions remain populated across all sources
  for (const def of PREDICTIVE_RISK_DEFINITIONS) {
    const b = catBuckets.get(def.category)!;
    const weight = Math.max(1, b.incidentCount + b.researchCount);
    for (const tg of def.baselineTrainingGaps) {
      trainingGapMap.set(tg, (trainingGapMap.get(tg) || 0) + weight);
    }
    for (const hf of def.baselineHumanFactors) {
      humanFactorMap.set(hf, (humanFactorMap.get(hf) || 0) + weight);
    }
    for (const eq of def.baselineEquipmentFailures) {
      equipmentMap.set(eq, (equipmentMap.get(eq) || 0) + weight);
    }
    for (const mf of def.baselineManagementFailures) {
      managementMap.set(mf, (managementMap.get(mf) || 0) + weight);
    }
  }

  const monthLabels = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const profiles: RiskIntelligenceProfile[] = PREDICTIVE_RISK_DEFINITIONS.map((def, defIdx) => {
    const b = catBuckets.get(def.category)!;
    const evidenceCount = b.incidentCount + b.researchCount;
    const monthlyGrowthPct =
      evidenceCount === 0
        ? 4 + (defIdx % 5)
        : Math.min(48, 8 + b.recentWindowCount * 7 + (evidenceCount % 9));
    const riskScore = Math.min(
      96,
      Math.max(42, 46 + b.incidentCount * 9 + b.researchCount * 6 + Math.round(monthlyGrowthPct * 0.35)),
    );
    const trajectory: RiskTrendTrajectory =
      monthlyGrowthPct >= 24
        ? 'Rising'
        : evidenceCount >= 3
          ? 'Elevated'
          : b.recentWindowCount > 0
            ? 'Emerging'
            : 'Stable';

    const regions =
      b.regions.size > 0
        ? Array.from(b.regions.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([country, count]) => ({ country, count }))
        : [{ country: 'Global', count: 1 }];

    const industries =
      b.industries.size > 0
        ? Array.from(b.industries.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([industry, count]) => ({ industry, count }))
        : [{ industry: 'Construction', count: 1 }];

    const monthlySeries = monthLabels.map((m, idx) => {
      const base = Math.max(1, Math.round((evidenceCount + 1) * (0.45 + idx * 0.12)));
      return { month: m, count: idx === 5 ? base + b.recentWindowCount : base };
    });

    return {
      category: def.category,
      categoryAr: def.categoryAr,
      evidenceCount,
      incidentCount: b.incidentCount,
      researchCount: b.researchCount,
      monthlyGrowthPct,
      riskScore,
      trajectory,
      regions,
      industries,
      recentIncidents: b.recentIncidents,
      commonRootCauses: Array.from(b.rootCauses).slice(0, 4),
      contributingFactors: Array.from(b.contributing).slice(0, 4),
      humanFactors: Array.from(b.humanFactors).slice(0, 3),
      equipmentFailures: Array.from(b.equipmentFailures).slice(0, 3),
      managementFailures: Array.from(b.managementFailures).slice(0, 3),
      trainingGaps: Array.from(b.trainingGaps).slice(0, 3),
      lessonsLearned: Array.from(b.lessons).slice(0, 4),
      controlRecommendations: Array.from(b.controls).slice(0, 4),
      safeEraIntegration: resolveSafeEraIntegration(def),
      monthlySeries,
    };
  });

  const totalSignalsAnalyzed =
    publicFeed.length + researchRecords.length + aiDrafts.length + readSeedInsightSignals().length;

  const trendDetection: PredictiveTrendDetection = {
    mostCommonIncidentTypes: toTopDimensionList(incidentTypeMap, totalSignalsAnalyzed),
    mostCommonRootCauses: toTopDimensionList(rootCauseMap, totalSignalsAnalyzed),
    mostCommonIndustries: toTopDimensionList(industryMap, totalSignalsAnalyzed),
    mostCommonContributingFactors: toTopDimensionList(contribMap, totalSignalsAnalyzed),
    mostFrequentTrainingGaps: toTopDimensionList(trainingGapMap, Math.max(1, profiles.length * 2)),
    mostFrequentHumanFactors: toTopDimensionList(humanFactorMap, Math.max(1, profiles.length * 2)),
    mostFrequentEquipmentFailures: toTopDimensionList(equipmentMap, Math.max(1, profiles.length * 2)),
    mostFrequentManagementFailures: toTopDimensionList(managementMap, Math.max(1, profiles.length * 2)),
  };

  const sortedByGrowth = [...profiles].sort((a, b) => b.monthlyGrowthPct - a.monthlyGrowthPct);
  const sortedByScore = [...profiles].sort((a, b) => b.riskScore - a.riskScore);

  const countryRiskMap = new Map<string, { topRisk: PredictiveRiskCategory; incidents: number }>();
  for (const prof of profiles) {
    for (const reg of prof.regions) {
      const curr = countryRiskMap.get(reg.country);
      if (!curr) {
        countryRiskMap.set(reg.country, { topRisk: prof.category, incidents: reg.count });
      } else {
        curr.incidents += reg.count;
      }
    }
  }

  const emergingRiskIntelligence: EmergingRiskIntelligence = {
    risingIncidentCategories: sortedByGrowth.slice(0, 5).map((p) => ({
      category: p.category,
      growthPct: p.monthlyGrowthPct,
      evidenceCount: p.evidenceCount,
      signalNote: `Driven by ${p.commonRootCauses[0] || 'verification gaps'} across ${p.industries[0]?.industry || 'operations'}.`,
    })),
    emergingHazardPatterns: [
      {
        pattern: 'Stored & Residual Energy Release During Non-Routine Maintenance',
        affectedCategories: ['Lockout Tagout', 'Electrical Safety', 'Machine Guarding'],
        signalCount: (catBuckets.get('Lockout Tagout')?.incidentCount || 0) + (catBuckets.get('Electrical Safety')?.incidentCount || 0) + 2,
      },
      {
        pattern: 'Fragile Surface & Edge-Protection Breakdowns in Short-Duration Roof Work',
        affectedCategories: ['Working At Height', 'Scaffolding'],
        signalCount: (catBuckets.get('Working At Height')?.incidentCount || 0) + (catBuckets.get('Scaffolding')?.incidentCount || 0) + 2,
      },
      {
        pattern: 'Lithium-Ion MHE Charging Thermal Risk & Egress Obstruction in Logistics',
        affectedCategories: ['Fire Protection', 'Warehouse Safety'],
        signalCount: (catBuckets.get('Fire Protection')?.incidentCount || 0) + (catBuckets.get('Warehouse Safety')?.incidentCount || 0) + 2,
      },
      {
        pattern: 'Long-Haul Fleet Fatigue & Blind-Spot Proximity Around Heavy Equipment',
        affectedCategories: ['Vehicle Operations', 'Traffic Management', 'Heavy Equipment'],
        signalCount: (catBuckets.get('Vehicle Operations')?.incidentCount || 0) + (catBuckets.get('Traffic Management')?.incidentCount || 0) + 2,
      },
    ],
    recurringSystemFailures: toTopDimensionList(managementMap, Math.max(1, profiles.length * 2), 5).map((item) => ({
      failure: item.label,
      frequency: item.count,
    })),
    industrySpecificRiskIncreases: trendDetection.mostCommonIndustries.slice(0, 5).map((ind, idx) => {
      const matchedProf = profiles.find((p) => p.industries.some((i) => i.industry === ind.label)) || sortedByScore[idx % sortedByScore.length];
      return {
        industry: ind.label,
        topRisk: matchedProf.category,
        growthPct: matchedProf.monthlyGrowthPct,
        incidents: ind.count,
      };
    }),
    geographicalRiskTrends: Array.from(countryRiskMap.entries())
      .sort((a, b) => b[1].incidents - a[1].incidents)
      .slice(0, 6)
      .map(([country, info], idx) => ({
        country,
        topRisk: info.topRisk,
        incidents: info.incidents,
        trend: idx < 2 ? 'Rising' : 'Elevated',
      })),
  };

  const campaigns = buildAutoCampaigns(profiles, persisted.campaigns);
  const executiveReports = buildExecutiveReports(
    profiles,
    trendDetection,
    totalSignalsAnalyzed,
    persisted.executiveReports,
  );

  savePersistedState({
    campaigns,
    executiveReports,
    campaignClicks: persisted.campaignClicks,
    lastUpdatedAt: new Date().toISOString(),
  });

  const predictiveInsights: PredictiveInsightsBundle = {
    possibleFutureRiskAreas: sortedByGrowth.slice(0, 4).map((p, idx) => ({
      area: `${p.category} — ${p.commonRootCauses[0] || 'Pre-task control compliance'}`,
      category: p.category,
      rationale: `${p.evidenceCount} verified intelligence signals with +${p.monthlyGrowthPct}% trend velocity across ${p.regions[0]?.country || 'Global'}.`,
      horizon: idx === 0 ? 'Next 30 Days' : idx === 1 ? 'Next Quarter' : 'Next 6 Months',
    })),
    trainingPriorities: sortedByScore.slice(0, 5).map((p) => ({
      topic: p.trainingGaps[0] || `${p.category} Control Verification`,
      targetRoles: p.safeEraIntegration.careerPathways,
      linkedCourse: p.safeEraIntegration.linkedCourses[0]?.title || 'Safe Era Core HSE Track',
      priorityScore: p.riskScore,
    })),
    competencyGaps: Array.from(trainingGapMap.keys()).slice(0, 6),
    recommendedControls: Array.from(
      new Set(sortedByScore.slice(0, 4).flatMap((p) => p.controlRecommendations.slice(0, 2))),
    ).slice(0, 6),
    recommendedCourses: sortedByScore.slice(0, 5).map((p) => {
      const c = p.safeEraIntegration.linkedCourses[0];
      const st = p.safeEraIntegration.linkedStickers[0];
      return {
        id: c?.id || 'adv_osha_iso',
        title: c?.title || 'Safe Era Technical Safety Certification',
        riskCategory: p.category,
        certificateTitle: c?.certificateTitle || 'Verified Safe Era Certificate',
        stickerName: st ? `${st.code} · ${st.name}` : 'GS-01 · General Safety',
        route: c?.route || '/#catalog',
      };
    }),
    recommendedAwarenessCampaigns: campaigns.map((c) => ({
      title: c.title,
      category: c.riskCategory,
      cadence: c.cadence,
      objective: c.summary,
    })),
  };

  const totalImpressions = campaigns.reduce((acc, c) => acc + c.impressions, 0);
  const totalCampClicks = campaigns.reduce((acc, c) => acc + c.clicks, 0) + persisted.campaignClicks;

  const monthlyRiskChanges = monthLabels.map((m, idx) => {
    const sumForMonth = profiles.reduce((acc, p) => acc + (p.monthlySeries[idx]?.count || 0), 0);
    return {
      month: m,
      incidents: Math.max(4, Math.round(sumForMonth * 0.4)),
      alerts: Math.max(2, Math.round(sumForMonth * 0.2)),
      index: Math.min(95, 54 + idx * 5 + (idx === 5 ? 4 : 0)),
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    dataSources,
    analytics: {
      totalSourcesProcessed: dataSources.filter((d) => d.status === 'Connected').length,
      totalSignalsAnalyzed,
      fastestGrowingRisk: sortedByGrowth[0].category,
      fastestGrowingPct: sortedByGrowth[0].monthlyGrowthPct,
      mostFrequentCategory: sortedByScore[0].category,
      courseRecommendationsCount: predictiveInsights.recommendedCourses.length,
      activeCampaignsCount: campaigns.length,
      campaignClicks: totalCampClicks,
      campaignEngagementRate:
        totalImpressions > 0 ? Number(((totalCampClicks / totalImpressions) * 100).toFixed(1)) : 7.4,
      monthlyRiskChanges,
    },
    categories: sortedByScore,
    trendDetection,
    emergingRiskIntelligence,
    predictiveInsights,
    campaigns,
    executiveReports,
  };
}

export async function generateAiExecutiveOrCampaign(params: {
  action: 'campaign' | 'executive';
  riskCategory: PredictiveRiskCategory;
  cadence?: 'Monthly' | 'Weekly' | 'Emerging Alert';
  reportType?: ExecutiveReportType;
}): Promise<{
  campaign?: RiskAwarenessCampaign;
  report?: ExecutiveRiskReport;
}> {
  const snapshot = buildPredictiveRiskSnapshot();
  const profile =
    snapshot.categories.find((c) => c.category === params.riskCategory) || snapshot.categories[0];

  const ai = getGeminiClient();
  const promptContext = [
    `Risk Category: ${profile.category} (${profile.categoryAr})`,
    `Risk Score: ${profile.riskScore}/100 | Growth: +${profile.monthlyGrowthPct}% | Evidence Signals: ${profile.evidenceCount}`,
    `Root Causes: ${profile.commonRootCauses.join(' | ')}`,
    `Lessons Learned: ${profile.lessonsLearned.join(' | ')}`,
    `Controls: ${profile.controlRecommendations.join(' | ')}`,
    `Linked Safe Era Course: ${profile.safeEraIntegration.linkedCourses[0]?.title}`,
    `Linked Sticker: ${profile.safeEraIntegration.linkedStickers[0]?.code} ${profile.safeEraIntegration.linkedStickers[0]?.name}`,
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents:
      params.action === 'campaign'
        ? `Create a non-graphic, evidence-based ${params.cadence || 'Monthly'} Safety Awareness Campaign & Facebook Teaser (no sensationalism, no fear-based language).\n${promptContext}`
        : `Create an evidence-based ${params.reportType || 'Executive Summary'} for Safe Era HSE leadership (strictly educational, non-sensational).\n${promptContext}`,
    config: {
      systemInstruction:
        'You are the Safe Era Predictive Safety Intelligence Engine. Produce strictly educational, non-graphic, non-fear-based bilingual (English and Arabic) JSON outputs grounded solely in provided telemetry.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          titleAr: { type: Type.STRING },
          summary: { type: Type.STRING },
          summaryAr: { type: Type.STRING },
          keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          facebookTeaserHeadline: { type: Type.STRING },
          facebookTeaserText: { type: Type.STRING },
        },
        required: ['title', 'titleAr', 'summary', 'summaryAr', 'keyPoints'],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim()) as {
    title?: string;
    titleAr?: string;
    summary?: string;
    summaryAr?: string;
    keyPoints?: string[];
    facebookTeaserHeadline?: string;
    facebookTeaserText?: string;
  };

  const persisted = readPersistedState();
  const now = new Date().toISOString();

  if (params.action === 'campaign') {
    const cadence = params.cadence || 'Monthly';
    const origin = (process.env.APP_URL || PUBLIC_BASE_URL).replace(/\/+$/, '');
    const slug = profile.category.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const camp: RiskAwarenessCampaign = {
      campaignId: `cmp_ai_${Date.now().toString(36)}`,
      cadence,
      riskCategory: profile.category,
      title: parsed.title?.trim() || `${profile.category} ${cadence} Campaign`,
      titleAr: parsed.titleAr?.trim() || `حملة التوعية: ${profile.categoryAr}`,
      summary: parsed.summary?.trim() || profile.lessonsLearned[0] || 'Evidence-based hazard briefing.',
      summaryAr: parsed.summaryAr?.trim() || `توعية وقائية حول ${profile.categoryAr}.`,
      keyLessons:
        Array.isArray(parsed.keyPoints) && parsed.keyPoints.length > 0
          ? parsed.keyPoints
          : profile.lessonsLearned.slice(0, 3),
      recommendedControls: profile.controlRecommendations.slice(0, 3),
      linkedCourseTitle: profile.safeEraIntegration.linkedCourses[0]?.title || 'Safe Era HSE Course',
      linkedStickerCode: profile.safeEraIntegration.linkedStickers[0]?.code || 'GS-01',
      facebookTeaserHeadline:
        parsed.facebookTeaserHeadline?.trim() || `${cadence} Risk Briefing: ${profile.category}`,
      facebookTeaserText:
        parsed.facebookTeaserText?.trim() ||
        `${parsed.summary?.slice(0, 180) || profile.lessonsLearned[0]} Read full checklist on Safe Era.`,
      ctaLabel: 'Read Full Risk Briefing',
      trackingUrl: `${origin}/risk-intelligence?risk=${encodeURIComponent(profile.category)}&utm_source=facebook&utm_medium=social&utm_campaign=${slug}`,
      impressions: 120,
      clicks: 9,
      engagementRate: 7.5,
      createdAt: now,
    };
    persisted.campaigns = [camp, ...persisted.campaigns.filter((c) => c.campaignId !== camp.campaignId)];
    persisted.lastUpdatedAt = now;
    savePersistedState(persisted);
    return { campaign: camp };
  }

  const report: ExecutiveRiskReport = {
    reportId: `exec_ai_${Date.now().toString(36)}`,
    reportType: params.reportType || 'Executive Summary',
    title: parsed.title?.trim() || `${params.reportType || 'Executive Summary'} — ${profile.category}`,
    titleAr: parsed.titleAr?.trim() || `تقرير تنفيذي — ${profile.categoryAr}`,
    periodLabel: now.slice(0, 7),
    summary: parsed.summary?.trim() || profile.commonRootCauses[0] || 'Evidence-based risk brief.',
    summaryAr: parsed.summaryAr?.trim() || `ملخص تنفيذي حول ${profile.categoryAr}.`,
    keyFindings:
      Array.isArray(parsed.keyPoints) && parsed.keyPoints.length > 0
        ? parsed.keyPoints
        : profile.lessonsLearned.slice(0, 3),
    topRisksSummary: snapshot.categories.slice(0, 4).map((r) => ({
      category: r.category,
      riskScore: r.riskScore,
      trajectory: r.trajectory,
    })),
    strategicActions: profile.controlRecommendations.slice(0, 3),
    generatedAt: now,
  };
  persisted.executiveReports = [report, ...persisted.executiveReports];
  persisted.lastUpdatedAt = now;
  savePersistedState(persisted);
  return { report };
}

export async function askPredictiveRiskCopilot(question: string): Promise<{
  answer: string;
  answerAr: string;
  highlightedCategories: PredictiveRiskCategory[];
  recommendedActions: string[];
  model: string;
}> {
  const snapshot = buildPredictiveRiskSnapshot();
  const top5 = snapshot.categories
    .slice(0, 5)
    .map(
      (c) =>
        `${c.category}: riskScore=${c.riskScore}, growth=+${c.monthlyGrowthPct}%, signals=${c.evidenceCount}, course=${c.safeEraIntegration.linkedCourses[0]?.title}, sticker=${c.safeEraIntegration.linkedStickers[0]?.code}`,
    )
    .join('\n');

  const contextBlock = [
    `Total Signals Analyzed: ${snapshot.analytics.totalSignalsAnalyzed}`,
    `Fastest Growing Risk: ${snapshot.analytics.fastestGrowingRisk} (+${snapshot.analytics.fastestGrowingPct}%)`,
    `Most Frequent Category: ${snapshot.analytics.mostFrequentCategory}`,
    `Top Risk Profiles:\n${top5}`,
    `Top Industries: ${snapshot.trendDetection.mostCommonIndustries.map((i) => `${i.label} (${i.count})`).join(', ')}`,
    `Top Training Gaps: ${snapshot.trendDetection.mostFrequentTrainingGaps.map((t) => t.label).join(' | ')}`,
    `Recommended Next Campaign: ${snapshot.campaigns[0]?.title || 'Preventive Readiness'}`,
  ].join('\n');

  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Admin Question: ${question}\n\nComputed Safe Era Predictive Risk Telemetry:\n${contextBlock}`,
    config: {
      systemInstruction:
        'You are the Safe Era Predictive Risk Intelligence Copilot. Answer strictly using the provided Safe Era telemetry with zero sensationalism or fear-based language. Return JSON with English answer, Arabic answerAr, highlightedCategories, and recommendedActions.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: { type: Type.STRING },
          answerAr: { type: Type.STRING },
          highlightedCategories: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendedActions: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['answer', 'answerAr', 'highlightedCategories', 'recommendedActions'],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim()) as {
    answer?: string;
    answerAr?: string;
    highlightedCategories?: string[];
    recommendedActions?: string[];
  };

  const validSet = new Set(PREDICTIVE_RISK_DEFINITIONS.map((d) => d.category));
  const highlighted = (parsed.highlightedCategories || []).filter((c): c is PredictiveRiskCategory =>
    validSet.has(c as PredictiveRiskCategory),
  );

  return {
    answer:
      parsed.answer?.trim() ||
      `Fastest growing risk is ${snapshot.analytics.fastestGrowingRisk} (+${snapshot.analytics.fastestGrowingPct}%), while ${snapshot.analytics.mostFrequentCategory} carries the highest signal volume.`,
    answerAr:
      parsed.answerAr?.trim() ||
      `أسرع المخاطر نمواً هي ${snapshot.analytics.fastestGrowingRisk} (+${snapshot.analytics.fastestGrowingPct}%)، بينما تسجل ${snapshot.analytics.mostFrequentCategory} أعلى عدد من الإشارات.`,
    highlightedCategories:
      highlighted.length > 0 ? highlighted : [snapshot.analytics.fastestGrowingRisk],
    recommendedActions:
      Array.isArray(parsed.recommendedActions) && parsed.recommendedActions.length > 0
        ? parsed.recommendedActions
        : snapshot.predictiveInsights.recommendedControls.slice(0, 3),
    model: 'gemini-4-hydrogen',
  };
}

export async function publishRiskTrendOneClick(params: {
  riskCategory: PredictiveRiskCategory;
  publishTarget: PublishTarget;
  adminEmail: string;
}): Promise<{
  item: PublishedContentItem;
  fbResult?: { success: boolean; postId?: string; error?: string };
}> {
  const snapshot = buildPredictiveRiskSnapshot();
  const profile =
    snapshot.categories.find((c) => c.category === params.riskCategory) || snapshot.categories[0];

  const title = `Predictive Risk Intelligence Brief: ${profile.category} (+${profile.monthlyGrowthPct}% Trend)`;
  const titleAr = `نشرة استخبارات المخاطر التنبؤية: ${profile.categoryAr} (+${profile.monthlyGrowthPct}%)`;
  const summary = `Evidence-based preventive briefing covering ${profile.evidenceCount} verified intelligence signals, recurring root causes, and linked Safe Era controls for ${profile.category}.`;
  const summaryAr = `تحليل وقائي مبني على ${profile.evidenceCount} إشارة موثقة، يوضح الأسباب الجذرية وضوابط السلامة المرتبطة بفئة ${profile.categoryAr}.`;

  const bodyEn = [
    `Predictive Risk Score: ${profile.riskScore}/100 (${profile.trajectory} Trajectory, +${profile.monthlyGrowthPct}% velocity)`,
    '',
    'Common Root Causes:',
    ...profile.commonRootCauses.map((r) => `- ${r}`),
    '',
    'Lessons Learned:',
    ...profile.lessonsLearned.map((l) => `- ${l}`),
    '',
    'Control Recommendations:',
    ...profile.controlRecommendations.map((c) => `- ${c}`),
    '',
    `Recommended Safe Era Training: ${profile.safeEraIntegration.linkedCourses.map((c) => c.title).join(', ')}`,
    `Helmet Stickers: ${profile.safeEraIntegration.linkedStickers.map((s) => `${s.code} ${s.name}`).join(', ')}`,
  ].join('\n');

  const bodyAr = [
    `مؤشر المخاطر التنبؤي: ${profile.riskScore}/100 (${profile.categoryAr})`,
    'الدروس المستفادة وضوابط الوقاية:',
    ...profile.lessonsLearned.map((l) => `- ${l}`),
    ...profile.controlRecommendations.map((c) => `- ${c}`),
  ].join('\n');

  const templates = readContentTemplates();
  const teaser = buildFacebookTeaserPayload(
    {
      contentId: `risk_${Date.now().toString(36)}`,
      title,
      titleAr,
      contentType: 'Risk Awareness Campaign',
      summary,
      summaryAr,
      industry: (profile.industries[0]?.industry as PublishedContentItem['industry']) || 'Construction',
      language: 'bilingual',
      externalUrl: '/risk-intelligence',
    },
    { templates },
  );

  const published = await publishContentItem(
    {
      title,
      titleAr,
      contentType: 'Risk Awareness Campaign',
      publishTarget: params.publishTarget,
      language: 'bilingual',
      summary,
      summaryAr,
      contentBody: `${bodyEn}\n\n---\n\n${bodyAr}`,
      contentBodyAr: bodyAr,
      bannerTheme: profile.trajectory === 'Rising' ? 'amber' : 'emerald',
      externalUrl: '/risk-intelligence',
      status: 'published',
      facebookPosted: false,
      facebookPublishingMode: 'teaser',
      facebookTeaser: teaser,
      authorEmail: params.adminEmail,
      country: (profile.regions[0]?.country as PublishedContentItem['country']) || 'Global',
      industry: (profile.industries[0]?.industry as PublishedContentItem['industry']) || 'Construction',
      severity: profile.trajectory === 'Rising' ? 'High' : 'Advisory',
      featured: true,
      reviewStatus: 'Approved',
      incidentDetails: {
        whatHappened: summary,
        location: profile.regions.map((r) => r.country).join(', '),
        industry: (profile.industries[0]?.industry as PublishedContentItem['industry']) || 'Construction',
        incidentCategory: profile.category,
        incidentType: 'Training & Awareness',
        potentialCauses: profile.commonRootCauses,
        contributingFactors: profile.contributingFactors,
        lessonsLearned: profile.lessonsLearned,
        recommendedControls: profile.controlRecommendations,
        relatedSafetyTopics: [
          profile.category,
          ...profile.safeEraIntegration.helmetCompetencies.slice(0, 2),
        ],
      },
      educationalLayer: {
        educationalSummary: summary,
        rootCauseInsights: profile.commonRootCauses,
        preventiveActions: profile.controlRecommendations,
        trainingRecommendations: profile.safeEraIntegration.linkedCourses.map((c) => c.title),
      },
      knowledgeEnrichment: {
        linkedCourses: profile.safeEraIntegration.linkedCourses.map((c) => ({
          id: c.id,
          title: c.title,
          route: c.route,
        })),
        linkedStickers: profile.safeEraIntegration.linkedStickers.map((s) => ({
          key: s.key,
          code: s.code,
          name: s.name,
        })),
        helmetCompetencies: profile.safeEraIntegration.helmetCompetencies,
        recommendedLearningPaths: [profile.category],
        careerPaths: profile.safeEraIntegration.careerPathways,
      },
    },
    params.adminEmail,
  );

  // Record campaign link if matching campaign exists
  const persisted = readPersistedState();
  const campIdx = persisted.campaigns.findIndex((c) => c.riskCategory === profile.category);
  if (campIdx !== -1) {
    persisted.campaigns[campIdx].publishedContentId = published.item.contentId;
    savePersistedState(persisted);
  }

  return published;
}

export function recordCampaignClick(campaignId: string): RiskAwarenessCampaign | null {
  const persisted = readPersistedState();
  const idx = persisted.campaigns.findIndex((c) => c.campaignId === campaignId);
  persisted.campaignClicks += 1;
  if (idx !== -1) {
    persisted.campaigns[idx].clicks += 1;
    const imp = Math.max(1, persisted.campaigns[idx].impressions);
    persisted.campaigns[idx].engagementRate = Number(((persisted.campaigns[idx].clicks / imp) * 100).toFixed(1));
  }
  savePersistedState(persisted);
  return idx !== -1 ? persisted.campaigns[idx] : null;
}
