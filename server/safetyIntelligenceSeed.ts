import type { PublishedContentItem } from '../src/types/platform.ts';
import {
  buildDefaultEducationLayer,
  buildDefaultIncidentDetails,
  buildDefaultSourceMeta,
  enrichSafetyKnowledge,
} from '../src/services/safetyIntelligenceService.ts';

const RAW_INTELLIGENCE_ITEMS: Array<
  Omit<PublishedContentItem, 'knowledgeEnrichment' | 'educationalLayer' | 'sourceMeta'>
> = [
  {
    contentId: 'gsi_const_egypt_01',
    title: 'Tower Crane Wind-Load & Outrigger Stability Advisory on High-Rise Construction Sites',
    contentType: 'Construction Incidents',
    publishTarget: 'Platform Feed',
    summary:
      'Preventive engineering review following an unscheduled crane slewing lock failure during seasonal wind gusts in New Administrative Capital construction corridors.',
    contentBody:
      'An educational engineering review examining crane anemometer calibration, ground bearing capacity checks under outrigger pads, and wind-speed stop-work thresholds. No injuries occurred due to proactive exclusion zoning. Site teams reinforced pre-shift wind-forecast lockouts and independent structural foundation sign-offs.',
    bannerTheme: 'amber',
    externalUrl: '/#catalog',
    status: 'published',
    facebookPosted: false,
    facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
    platformViews: 1480,
    platformClicks: 520,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: '2026-12-14T08:30:00.000Z',
    publishedAt: '2026-12-14T08:30:00.000Z',
    country: 'Egypt',
    industry: 'Construction',
    incidentType: 'Construction Sites',
    severity: 'High',
    featured: true,
    reviewStatus: 'Approved',
    incidentDetails: {
      whatHappened:
        'Unscheduled crane jib rotation occurred during gusting desert winds after an anemometer sensor failed to trigger the automated audible threshold warning.',
      location: 'New Administrative Capital, Cairo, Egypt',
      industry: 'Construction',
      incidentCategory: 'Construction Incidents',
      incidentType: 'Construction Sites',
      potentialCauses: [
        'Delayed preventive calibration of tower-top anemometer wind sensors',
        'Outrigger load-spreading timber cribbing inspection skipped after rain saturation',
      ],
      contributingFactors: [
        'Rapid afternoon crosswind gusts exceeding 42 km/h',
        'Overlapping lift zones across adjacent subcontractor tower cranes',
      ],
      lessonsLearned: [
        'Always verify wind-speed alarm thresholds before morning lift briefings',
        'Establish hard exclusion barriers beneath suspended load corridors',
      ],
      recommendedControls: [
        'Enforce daily crane anemometer function tests and dual-sensor redundancy',
        'Require documented geotechnical plate-bearing verification for mobile & tower cranes',
      ],
      relatedSafetyTopics: ['Working at Height', 'Lifting Operations', 'Heavy Equipment', 'Wind Lockout'],
    },
  },
  {
    contentId: 'gsi_road_ksa_02',
    title: 'Heavy Fleet Highway Fatigue & Blind-Spot Mitigation Along Riyadh–Dammam Logistics Corridor',
    contentType: 'Road & Transport Safety',
    publishTarget: 'Platform Feed',
    summary:
      'Lessons learned from commercial logistics fleet telematics reviews targeting night-shift driver fatigue and blind-spot collision prevention on intercity highways.',
    contentBody:
      'Transport safety authorities across GCC freight corridors highlight how mandatory 4-hour rest intervals, in-cab fatigue detection alerts, and 360-degree blind-spot radar cut severe highway heavy-vehicle incidents significantly. This briefing provides fleet HSE checklists and defensive driving standards.',
    bannerTheme: 'navy',
    externalUrl: '/#catalog',
    status: 'published',
    facebookPosted: false,
    facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
    platformViews: 1320,
    platformClicks: 460,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: '2026-12-13T14:20:00.000Z',
    publishedAt: '2026-12-13T14:20:00.000Z',
    country: 'Saudi Arabia',
    industry: 'Transportation',
    incidentType: 'Highway Incidents',
    severity: 'High',
    featured: true,
    reviewStatus: 'Approved',
    incidentDetails: {
      whatHappened:
        'A multi-axle logistics transport experienced a lane-departure near-incident during pre-dawn highway transit due to cumulative driver fatigue and obscured right-side mirror zones.',
      location: 'Riyadh–Dammam Highway Corridor, Saudi Arabia',
      industry: 'Transportation',
      incidentCategory: 'Road & Transport Safety',
      incidentType: 'Highway Incidents',
      potentialCauses: [
        'Extended continuous driving hours without scheduled rest-stop compliance',
        'Absence of side-radar blind-spot sensors on older trailer chassis',
      ],
      contributingFactors: [
        'Low-visibility pre-dawn fog patches and glare on desert highway stretches',
        'Tight delivery window scheduling encouraging minimal buffer time',
      ],
      lessonsLearned: [
        'Journey Management Plans (JMP) must enforce hard electronic rest-break locks',
        'Fleet camera & radar retrofits eliminate high-risk lateral blind spots',
      ],
      recommendedControls: [
        'Implement automated IVMS speed & continuous-driving hour alerts',
        'Mandate defensive driving certification and realistic transit scheduling',
      ],
      relatedSafetyTopics: ['Road Accidents', 'Highway Incidents', 'Fleet Management', 'Fatigue Risk'],
    },
  },
  {
    contentId: 'gsi_ind_uae_03',
    title: 'Lockout/Tagout (LOTO) Verification Protocol for Automated Conveyor Lines in Industrial Plants',
    contentType: 'Industrial Incidents',
    publishTarget: 'Platform Feed',
    summary:
      'Technical safety bulletin detailing zero-energy verification steps after an unisolated pneumatic actuator caused a maintenance near-event in a manufacturing facility.',
    contentBody:
      'A clear educational analysis of stored pneumatic and electrical energy hazards inside automated packaging factories. Technicians must isolate all energy sources—electrical, pneumatic, hydraulic, and gravity—and perform a documented Try-Out test before reaching into machine guarding zones.',
    bannerTheme: 'emerald',
    externalUrl: '/#catalog',
    status: 'published',
    facebookPosted: false,
    facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
    platformViews: 1190,
    platformClicks: 410,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: '2026-12-12T10:15:00.000Z',
    publishedAt: '2026-12-12T10:15:00.000Z',
    country: 'UAE',
    industry: 'Manufacturing',
    incidentType: 'Factories',
    severity: 'High',
    featured: true,
    reviewStatus: 'Approved',
    incidentDetails: {
      whatHappened:
        'During routine sensor cleaning on an industrial conveyor plant, residual air pressure activated a diverter arm because only the main electrical breaker was locked out.',
      location: 'Jebel Ali Industrial Zone, Dubai, UAE',
      industry: 'Manufacturing',
      incidentCategory: 'Industrial Incidents',
      incidentType: 'Factories',
      potentialCauses: [
        'Incomplete multi-energy LOTO matrix omitting stored pneumatic accumulator lines',
        'Interlock guard bypassed in maintenance jog mode without secondary physical block',
      ],
      contributingFactors: [
        'Missing localized bleed-valve tags at the line manifold',
        'Time pressure to restore shift production throughput',
      ],
      lessonsLearned: [
        'Electrical isolation alone never guarantees zero mechanical energy',
        'Physical bleed-down verification and personal padlock control save lives',
      ],
      recommendedControls: [
        'Update machine-specific LOTO placards with all pneumatic and hydraulic bleed points',
        'Require dual-signature Try-Out verification on every plant maintenance PTW',
      ],
      relatedSafetyTopics: ['LOTO', 'Machine Guarding', 'Factories', 'Industrial Plants'],
    },
  },
  {
    contentId: 'gsi_fire_qatar_04',
    title: 'Lithium-Ion Battery Storage Thermal Runaway & Early Suppression in Logistics Warehouses',
    contentType: 'Fire & Emergency Events',
    publishTarget: 'Platform Feed',
    summary:
      'Emergency preparedness review covering infrared thermal monitoring, aisle fire-break clearances, and specialized suppression tactics for high-bay warehouses.',
    contentBody:
      'Modern logistics warehouses handling lithium-ion power modules require dedicated thermal imaging sweeps, isolated charging bays, and NFPA-compliant sprinkler spacing. This bulletin outlines early smoke-detection triggers and safe perimeter evacuation procedures.',
    bannerTheme: 'crimson',
    externalUrl: '/#catalog',
    status: 'published',
    facebookPosted: false,
    facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
    platformViews: 1640,
    platformClicks: 590,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: '2026-12-11T16:40:00.000Z',
    publishedAt: '2026-12-11T16:40:00.000Z',
    country: 'Qatar',
    industry: 'Logistics',
    incidentType: 'Warehouses',
    severity: 'Critical',
    featured: true,
    reviewStatus: 'Approved',
    incidentDetails: {
      whatHappened:
        'Elevated thermal signatures in a palletized storage rack triggered aspirating smoke detectors early, enabling rapid isolation and controlled suppression without structural spread.',
      location: 'Ras Bufontas Logistics Park, Qatar',
      industry: 'Logistics',
      incidentCategory: 'Fire & Emergency Events',
      incidentType: 'Warehouses',
      potentialCauses: [
        'Damaged battery casing stored near ambient heat source without quarantine inspection',
        'Over-stacked racking reducing overhead sprinkler deflection clearance',
      ],
      contributingFactors: [
        'High ambient outdoor temperature increasing HVAC load',
        'Mixed combustible packaging stored alongside high-density cells',
      ],
      lessonsLearned: [
        'Aspirating early-warning smoke detection buys critical minutes before thermal runaway',
        'Dedicated fire-rated quarantine cages prevent warehouse-wide propagation',
      ],
      recommendedControls: [
        'Enforce 18-inch minimum sprinkler deflector clearance across all warehouse bays',
        'Install thermal imaging monitors in charging and high-risk storage aisles',
      ],
      relatedSafetyTopics: ['Fire Safety', 'Warehouses', 'NFPA', 'Emergency Evacuation'],
    },
  },
  {
    contentId: 'gsi_env_kuwait_05',
    title: 'Secondary Containment & Chemical Transfer Integrity at Petrochemical Marine Terminals',
    contentType: 'Environmental Incidents',
    publishTarget: 'Platform Feed',
    summary:
      'Environmental protection and spill prevention review focusing on loading-arm flange integrity, bund wall inspection, and marine terminal spill response.',
    contentBody:
      'Port and chemical handling facilities protect coastal ecosystems through double-walled transfer hoses, automated pressure-drop shutoffs, and regular hydro-testing of containment bunds. This educational summary details preventive maintenance standards for marine loading arms.',
    bannerTheme: 'emerald',
    externalUrl: '/#catalog',
    status: 'published',
    facebookPosted: false,
    facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
    platformViews: 940,
    platformClicks: 310,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: '2026-12-10T09:00:00.000Z',
    publishedAt: '2026-12-10T09:00:00.000Z',
    country: 'Kuwait',
    industry: 'Marine',
    incidentType: 'Ports',
    severity: 'High',
    featured: false,
    reviewStatus: 'Approved',
    incidentDetails: {
      whatHappened:
        'A minor weeping gasket on a coastal loading manifold was detected during pre-transfer pressure testing and contained entirely inside drip-tray secondary bunding.',
      location: 'Shuaiba Marine Terminal, Kuwait',
      industry: 'Marine',
      incidentCategory: 'Environmental Incidents',
      incidentType: 'Ports',
      potentialCauses: [
        'Gasket elastomer degradation from thermal cycling across transfer seasons',
        'Uneven flange bolt torque pattern during previous turnaround reassembly',
      ],
      contributingFactors: [
        'Saltwater mist accelerating external flange fastener corrosion',
      ],
      lessonsLearned: [
        'Pre-transfer hydrostatic leak checks catch flange anomalies before hazardous flow begins',
        'Cleaned and inspected secondary containment trays prevent marine discharge',
      ],
      recommendedControls: [
        'Use calibrated torque wrenches with witness-marked flange bolts on chemical lines',
        'Inspect port spill kits and floating containment booms prior to every vessel berth',
      ],
      relatedSafetyTopics: ['Chemical Safety', 'Ports', 'Environmental Protection', 'Oil & Gas'],
    },
  },
  {
    contentId: 'gsi_nearmiss_oman_06',
    title: 'Near Miss Study: Haul-Truck Proximity Alert & Berm Height Verification in Open-Pit Mining',
    contentType: 'Near Miss Events',
    publishTarget: 'Platform Feed',
    summary:
      'Proactive near-miss learning report demonstrating how collision-avoidance radar and standardized safety berms prevent heavy equipment haul-road incidents.',
    contentBody:
      'Mining operations depend on strict traffic separation between light utility pickups and ultra-class haul trucks. This near-miss learning case explains how mandatory positive radio acknowledgment, high-visibility buggy whips, and axle-height safety berms eliminate blind-zone interactions.',
    bannerTheme: 'amber',
    externalUrl: '/#catalog',
    status: 'published',
    facebookPosted: false,
    facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
    platformViews: 870,
    platformClicks: 295,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: '2026-12-09T11:30:00.000Z',
    publishedAt: '2026-12-09T11:30:00.000Z',
    country: 'Oman',
    industry: 'Mining',
    incidentType: 'Mining Operations',
    severity: 'Moderate',
    featured: false,
    reviewStatus: 'Approved',
    incidentDetails: {
      whatHappened:
        'An automated radar proximity alarm alerted both a haul-truck operator and a light inspection vehicle approaching a blind haul-road crest, allowing safe controlled braking.',
      location: 'Sohar Copper & Mineral Corridor, Oman',
      industry: 'Mining',
      incidentCategory: 'Near Miss Events',
      incidentType: 'Mining Operations',
      potentialCauses: [
        'Light vehicle entered active haul-road segment without obtaining positive radio clearance',
        'Dust plume reduced line-of-sight visibility at haul crest intersection',
      ],
      contributingFactors: [
        'Water-truck dust suppression cycle delayed by 45 minutes',
      ],
      lessonsLearned: [
        'Proximity detection systems serve as vital engineering backup for human communication',
        'Blame-free near-miss reporting accelerates traffic rule reinforcement',
      ],
      recommendedControls: [
        'Enforce positive two-way radio confirmation before entering active heavy equipment zones',
        'Maintain haul-road safety berms at least half the largest tire diameter',
      ],
      relatedSafetyTopics: ['Mining Operations', 'Heavy Equipment', 'Near Miss', 'Risk Assessment'],
    },
  },
  {
    contentId: 'gsi_inv_bahrain_07',
    title: 'Root Cause Investigation: Substation Arc-Flash Switching Protocol & PPE Boundary Audit',
    contentType: 'Investigation Reports',
    publishTarget: 'Platform Feed',
    summary:
      'Formal root-cause breakdown of an industrial power plant switchgear rack-out anomaly highlighting remote racking tools and arc-flash boundary verification.',
    contentBody:
      'Electrical utilities and power plants can virtually eliminate arc-flash exposure during medium-voltage breaker racking by mandating remote racking actuators, updated arc-flash incident energy labels, and verified lockout verification.',
    bannerTheme: 'navy',
    externalUrl: '/#catalog',
    status: 'published',
    facebookPosted: false,
    facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
    platformViews: 1110,
    platformClicks: 390,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: '2026-12-08T13:10:00.000Z',
    publishedAt: '2026-12-08T13:10:00.000Z',
    country: 'Bahrain',
    industry: 'Utilities',
    incidentType: 'Power Plants',
    severity: 'High',
    featured: false,
    reviewStatus: 'Approved',
    incidentDetails: {
      whatHappened:
        'During scheduled switchgear maintenance at a coastal utility substation, an interlock misalignment triggered a protective trip while technicians stood behind a remote barrier.',
      location: 'Al-Hidd Power & Water Complex, Bahrain',
      industry: 'Utilities',
      incidentCategory: 'Investigation Reports',
      incidentType: 'Power Plants',
      potentialCauses: [
        'Mechanical shutter linkage fatigue inside 11 kV breaker cubicle',
        'Outdated short-circuit study label lagging grid load expansion',
      ],
      contributingFactors: [
        'High coastal humidity promoting micro-tracking on insulator surfaces',
      ],
      lessonsLearned: [
        'Remote racking operators keep technicians completely outside the arc-flash boundary',
        'Update arc-flash engineering studies after every grid transformer upgrade',
      ],
      recommendedControls: [
        'Mandate remote racking mechanisms for all medium/high-voltage switchgear operations',
        'Verify infrared thermography scans prior to switching maneuvers',
      ],
      relatedSafetyTopics: ['Electrical Safety', 'Power Plants', 'Utilities', 'Root Cause Analysis'],
    },
  },
  {
    contentId: 'gsi_learn_global_08',
    title: 'Airport Apron Ground-Handling & Railway Yard Zero-Harm Awareness Framework',
    contentType: 'Learning & Awareness',
    publishTarget: 'Platform Feed',
    summary:
      'Cross-industry training guide comparing aviation ramp wing-walker discipline and railway shunting clearance protocols for high-tempo transit hubs.',
    contentBody:
      'Airports and railways share strict time-critical turnaround pressures. This learning digest demonstrates how standardized hand signals, wheel-chock verification, and digital stop-work authority protect ground crews from struck-by hazards.',
    bannerTheme: 'emerald',
    externalUrl: '/#catalog',
    status: 'published',
    facebookPosted: false,
    facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
    platformViews: 980,
    platformClicks: 350,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: '2026-12-07T15:00:00.000Z',
    publishedAt: '2026-12-07T15:00:00.000Z',
    country: 'Global',
    industry: 'Aviation',
    incidentType: 'Airports',
    severity: 'Advisory',
    featured: false,
    reviewStatus: 'Approved',
    incidentDetails: {
      whatHappened:
        'Global aviation and rail safety benchmarks highlight human-factors wins when standardized wing-walker marshaling and chock-first verification are strictly enforced.',
      location: 'International Aviation & Rail Hubs',
      industry: 'Aviation',
      incidentCategory: 'Learning & Awareness',
      incidentType: 'Airports',
      potentialCauses: [
        'Turnaround schedule pressure causing rushed equipment positioning near aircraft or railcars',
        'Ambiguous visual marshaling signals in noisy apron environments',
      ],
      contributingFactors: [
        'Multi-agency ground contractors operating under distinct shift schedules',
      ],
      lessonsLearned: [
        'Standardized silent hand signals and positive visual contact prevent ground collisions',
        'No movement begins until wing-walkers confirm full clearance',
      ],
      recommendedControls: [
        'Enforce designated pedestrian walkways and mandatory high-visibility PPE across aprons and yards',
        'Run joint multi-contractor ground safety drills every quarter',
      ],
      relatedSafetyTopics: ['Airports', 'Railways', 'Public Safety Events', 'Safety Culture'],
    },
  },
  {
    contentId: 'gsi_std_global_09',
    title: 'Standards & Regulations Briefing: Healthcare Bio-Safety, Chemical Facilities & Public Venue Readiness',
    contentType: 'Standards & Regulations',
    publishTarget: 'Platform Feed',
    summary:
      'Updated international safety governance covering healthcare sterilization ventilation, chemical facility PSM audits, and public event crowd-flow capacities.',
    contentBody:
      'Regulatory bodies updated compliance guidance across three critical non-construction sectors: clinical facilities management (negative-pressure HVAC verification), chemical plants (Management of Change audits), and public assembly venues (egress width & emergency signage testing).',
    bannerTheme: 'navy',
    externalUrl: '/#standards',
    status: 'published',
    facebookPosted: false,
    facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
    platformViews: 1050,
    platformClicks: 380,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: '2026-12-06T12:00:00.000Z',
    publishedAt: '2026-12-06T12:00:00.000Z',
    country: 'Global',
    industry: 'Healthcare',
    incidentType: 'Public Safety Events',
    severity: 'Advisory',
    featured: false,
    reviewStatus: 'Approved',
    incidentDetails: {
      whatHappened:
        'Updated multi-sector compliance circulars standardize facility life-safety inspections across hospitals, chemical plants, and public gathering venues.',
      location: 'MENA & International Jurisdictions',
      industry: 'Healthcare',
      incidentCategory: 'Standards & Regulations',
      incidentType: 'Public Safety Events',
      potentialCauses: [
        'Unreviewed facility layout modifications obstructing emergency egress routes',
        'Delayed Management of Change (MOC) sign-offs on chemical ventilation interlocks',
      ],
      contributingFactors: [
        'Seasonal occupancy surges in public venues and healthcare complexes',
      ],
      lessonsLearned: [
        'Every building or process change requires formal Management of Change (MOC) safety sign-off',
        'Monthly emergency lighting and exit-door hardware checks ensure rapid evacuation',
      ],
      recommendedControls: [
        'Maintain digital Facility Safety Audit logs covering HVAC, fire doors, and SDS registers',
        'Conduct unannounced quarterly evacuation table-top and field drills',
      ],
      relatedSafetyTopics: ['ISO 45001', 'Healthcare', 'Chemical Facilities', 'Public Safety Events'],
    },
  },
  {
    contentId: 'gsi_rail_egypt_10',
    title: 'Railway Grade-Crossing Signal Redundancy & Utilities Trenching Safety Bulletin',
    contentType: 'Safety Incidents',
    publishTarget: 'Platform Feed',
    summary:
      'Infrastructure safety digest reviewing automated railway crossing interlocks and underground utility cable-strike prevention during municipal trenching.',
    contentBody:
      'Municipal utilities teams and railway corridor operators prevent costly service disruptions and severe hazards by combining CAT & Genny underground utility scanning, trial hand-digging pits, and fail-safe railway grade-crossing barrier telemetry.',
    bannerTheme: 'amber',
    externalUrl: '/#catalog',
    status: 'published',
    facebookPosted: false,
    facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
    platformViews: 890,
    platformClicks: 305,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: '2026-12-05T10:00:00.000Z',
    publishedAt: '2026-12-05T10:00:00.000Z',
    country: 'Egypt',
    industry: 'Facilities Management',
    incidentType: 'Railways',
    severity: 'High',
    featured: false,
    reviewStatus: 'Approved',
    incidentDetails: {
      whatHappened:
        'A municipal fiber-optic excavation team detected an unmarked live utility feeder adjacent to a railway signaling duct using pre-dig electromagnetic scanning, avoiding a major service strike.',
      location: 'Delta Rail & Utilities Corridor, Egypt',
      industry: 'Facilities Management',
      incidentCategory: 'Safety Incidents',
      incidentType: 'Railways',
      potentialCauses: [
        'Legacy as-built utility drawings missing recent municipal duct rerouting',
        'Mechanical trenching started without prior hand-dug trial holes',
      ],
      contributingFactors: [
        'Multiple infrastructure contractors sharing narrow road-rail easement widths',
      ],
      lessonsLearned: [
        'Never rely solely on legacy utility maps; always scan and hand-expose first',
        'Coordinate railway signaling departments before any adjacent ground disturbance',
      ],
      recommendedControls: [
        'Require Excavation Permit-to-Work with live CAT & Genny scan sign-off',
        'Enforce vacuum excavation or hand tools within 1 meter of suspected utility lines',
      ],
      relatedSafetyTopics: ['Railways', 'Utilities', 'Excavation Safety', 'Electrical Safety'],
    },
  },
];

export function buildSeededPhase81IntelligenceItems(): PublishedContentItem[] {
  return RAW_INTELLIGENCE_ITEMS.map((raw) => {
    const base = { ...raw } as PublishedContentItem;
    const details = buildDefaultIncidentDetails(base);
    const edu = buildDefaultEducationLayer(base, details);
    const knowledge = enrichSafetyKnowledge(base);
    const sourceMeta = buildDefaultSourceMeta(base);
    return {
      ...base,
      incidentDetails: details,
      educationalLayer: edu,
      knowledgeEnrichment: knowledge,
      sourceMeta,
    };
  });
}
