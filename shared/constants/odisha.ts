/**
 * Odisha Geographical & Agro-Climatic Data Constants
 */

export interface DistrictInfo {
  id: string;
  name: string;
  odiaName: string;
  blocks: {
    id: string;
    name: string;
    odiaName: string;
    gramPanchayats: string[];
  }[];
}

export const ODISHA_DISTRICTS: DistrictInfo[] = [
  {
    id: 'sambalpur',
    name: 'Sambalpur',
    odiaName: 'ସମ୍ବଲପୁର',
    blocks: [
      {
        id: 'dhankauda',
        name: 'Dhankauda',
        odiaName: 'ଧନକଉଡା',
        gramPanchayats: ['Kalamati', 'Sankarma', 'Basantapur', 'Chaunrpur', 'Khetrajpur'],
      },
      {
        id: 'mananeswar',
        name: 'Mananeswar',
        odiaName: 'ମାନେଶ୍ୱର',
        gramPanchayats: ['Dakara', 'Mathpali', 'Thebra', 'Tabala'],
      },
      {
        id: 'renga',
        name: 'Rengali',
        odiaName: 'ରେଙ୍ଗାଲି',
        gramPanchayats: ['Rengali', 'Lapanga', 'Jangala', 'Nishankhajura'],
      },
    ],
  },
  {
    id: 'bargarh',
    name: 'Bargarh',
    odiaName: 'ବରଗଡ଼',
    blocks: [
      {
        id: 'attabira',
        name: 'Attabira',
        odiaName: 'ଅତାବିରା',
        gramPanchayats: ['Attabira', 'Godabhaga', 'Kadalipali', 'Paharsigida'],
      },
      {
        id: 'bargarh_block',
        name: 'Bargarh Block',
        odiaName: 'ବରଗଡ଼ ବ୍ଲକ',
        gramPanchayats: ['Barahagoda', 'Govindpur', 'Kalamati', 'Tora'],
      },
      {
        id: 'bhatli',
        name: 'Bhatli',
        odiaName: 'ଭଟଲି',
        gramPanchayats: ['Bhatli', 'Kamgaon', 'Kushnepali', 'Sukha'],
      },
    ],
  },
  {
    id: 'cuttack',
    name: 'Cuttack',
    odiaName: 'କଟକ',
    blocks: [
      {
        id: 'banki',
        name: 'Banki',
        odiaName: 'ବାଙ୍କୀ',
        gramPanchayats: ['Banki', 'Charchika', 'Baidyeswar', 'Kalapathar'],
      },
      {
        id: 'salepur',
        name: 'Salepur',
        odiaName: 'ସାଲେପୁର',
        gramPanchayats: ['Salepur', 'Bahugram', 'Rodhapur', 'Mirzapur'],
      },
      {
        id: 'tangi_choudwar',
        name: 'Tangi Choudwar',
        odiaName: 'ଟାଙ୍ଗୀ ଚୌଦ୍ୱାର',
        gramPanchayats: ['Mangrajpur', 'Narasimhapur', 'Kotsahi', 'Safipur'],
      },
    ],
  },
  {
    id: 'puri',
    name: 'Puri',
    odiaName: 'ପୁରୀ',
    blocks: [
      {
        id: 'pipili',
        name: 'Pipili',
        odiaName: 'ପିପିଲି',
        gramPanchayats: ['Pipili', 'Dandamakundapur', 'Govindpur', 'Teisipur'],
      },
      {
        id: 'nimapara',
        name: 'Nimapara',
        odiaName: 'ନିମାପଡ଼ା',
        gramPanchayats: ['Nimapara', 'Bhapan', 'Chanrapada', 'Dhanua'],
      },
    ],
  },
  {
    id: 'ganjam',
    name: 'Ganjam',
    odiaName: 'ଗଞ୍ଜାମ',
    blocks: [
      {
        id: 'chhatrapur',
        name: 'Chhatrapur',
        odiaName: 'ଛତ୍ରପୁର',
        gramPanchayats: ['Chhatrapur', 'Agasti Nuagaon', 'Bipulingi', 'Kanamana'],
      },
      {
        id: 'hinjilicut',
        name: 'Hinjilicut',
        odiaName: 'ହିଞ୍ଜିଳିକାଟୁ',
        gramPanchayats: ['Hinjilicut', 'Balisara', 'Durbandho', 'Pochilima'],
      },
    ],
  },
];

export interface LiftSchemeConfig {
  id: string;
  code: string;
  name: string;
  districtId: string;
  blockId: string;
  sourceRiverCanal: string;
  installedCapacityKw: number;
  dischargeCapacityLps: number; // Litres per second
  commandAreaHectares: number;
  totalPumps: number;
  pumps: {
    id: string;
    name: string;
    ratingKw: number;
    flowRateLps: number;
    headMeters: number;
  }[];
}

export const ODISHA_LIFT_SCHEMES: LiftSchemeConfig[] = [
  {
    id: 'scheme_hirakud_01',
    code: 'OLIS-SBP-001',
    name: 'Mahanadi Right Bank Lift Irrigation Scheme Unit 1',
    districtId: 'sambalpur',
    blockId: 'dhankauda',
    sourceRiverCanal: 'Mahanadi River / Hirakud Reservoir tail-reach',
    installedCapacityKw: 150,
    dischargeCapacityLps: 420,
    commandAreaHectares: 340,
    totalPumps: 3,
    pumps: [
      { id: 'pmp_hrk_01', name: 'Pump 1 (VT-50HP)', ratingKw: 37, flowRateLps: 140, headMeters: 18 },
      { id: 'pmp_hrk_02', name: 'Pump 2 (VT-50HP)', ratingKw: 37, flowRateLps: 140, headMeters: 18 },
      { id: 'pmp_hrk_03', name: 'Pump 3 (VT-75HP)', ratingKw: 55, flowRateLps: 200, headMeters: 20 },
    ],
  },
  {
    id: 'scheme_attabira_02',
    code: 'OLIS-BGR-004',
    name: 'Attabira Distributary Lift Cluster 4',
    districtId: 'bargarh',
    blockId: 'attabira',
    sourceRiverCanal: 'Bargarh Main Canal Lift feeder',
    installedCapacityKw: 110,
    dischargeCapacityLps: 310,
    commandAreaHectares: 260,
    totalPumps: 2,
    pumps: [
      { id: 'pmp_atb_01', name: 'Pump A (Centrifugal 75HP)', ratingKw: 55, flowRateLps: 155, headMeters: 22 },
      { id: 'pmp_atb_02', name: 'Pump B (Centrifugal 75HP)', ratingKw: 55, flowRateLps: 155, headMeters: 22 },
    ],
  },
  {
    id: 'scheme_banki_01',
    code: 'OLIS-CTC-012',
    name: 'Mahanadi South Basin Lift Scheme - Banki',
    districtId: 'cuttack',
    blockId: 'banki',
    sourceRiverCanal: 'Mahanadi River Intake',
    installedCapacityKw: 180,
    dischargeCapacityLps: 500,
    commandAreaHectares: 450,
    totalPumps: 3,
    pumps: [
      { id: 'pmp_bnk_01', name: 'Intake Pump 1 (Submersible 80HP)', ratingKw: 60, flowRateLps: 170, headMeters: 24 },
      { id: 'pmp_bnk_02', name: 'Intake Pump 2 (Submersible 80HP)', ratingKw: 60, flowRateLps: 170, headMeters: 24 },
      { id: 'pmp_bnk_03', name: 'Intake Pump 3 (Submersible 80HP)', ratingKw: 60, flowRateLps: 170, headMeters: 24 },
    ],
  },
];

export interface CropCalendarStage {
  stageName: string;
  odiaName: string;
  startDay: number;
  endDay: number;
  waterDemandLevel: 'low' | 'moderate' | 'high' | 'critical';
  kcCoefficient: number; // Crop coefficient for evapotranspiration
  recommendedDepthMm: number; // mm of irrigation
  advisoryNotes: string;
  odiaAdvisory: string;
}

export interface OdishaCropCalendarDefinition {
  cropId: string;
  cropName: string;
  odiaName: string;
  season: 'Kharif' | 'Rabi' | 'Zaid';
  durationDays: number;
  soilSuitability: string[];
  stages: CropCalendarStage[];
}

export const ODISHA_CROP_CALENDARS: Record<string, OdishaCropCalendarDefinition> = {
  paddy_kharif: {
    cropId: 'paddy_kharif',
    cropName: 'Paddy (Kharif / Sarada Dhan)',
    odiaName: 'ଧାନ (ଖରିଫ / ଶାରଦ)',
    season: 'Kharif',
    durationDays: 135,
    soilSuitability: ['Clay loam', 'Alluvial', 'Black soil'],
    stages: [
      {
        stageName: 'Nursery & Seedling',
        odiaName: 'ତଳି ଘର ଓ ଅଙ୍କୁରୋଦ୍ଗମ',
        startDay: 1,
        endDay: 25,
        waterDemandLevel: 'moderate',
        kcCoefficient: 1.1,
        recommendedDepthMm: 40,
        advisoryNotes: 'Keep nursery beds saturated. Avoid submerging tender shoots.',
        odiaAdvisory: 'ତଳି ଘରେ ପାଣି ଜମିବାକୁ ଦିଅନ୍ତୁ ନାହିଁ, ଆର୍ଦ୍ରତା ବଜାୟ ରଖନ୍ତୁ।',
      },
      {
        stageName: 'Transplanting & Tillering',
        odiaName: 'ରୁଆ ଓ ପିଲ ବାହାରିବା',
        startDay: 26,
        endDay: 55,
        waterDemandLevel: 'high',
        kcCoefficient: 1.25,
        recommendedDepthMm: 50,
        advisoryNotes: 'Maintain 2-3 cm standing water depth for tillering.',
        odiaAdvisory: 'ପିଲ ବାହାରିବା ସମୟରେ ୨-୩ ସେମି ସ୍ଥିର ଜଳ ରଖନ୍ତୁ।',
      },
      {
        stageName: 'Panicle Initiation & Flowering',
        odiaName: 'ଥୋଡ଼ ବାହାରିବା ଓ ଫୁଲ ଫୁଟିବା',
        startDay: 56,
        endDay: 95,
        waterDemandLevel: 'critical',
        kcCoefficient: 1.35,
        recommendedDepthMm: 65,
        advisoryNotes: 'Critical moisture period. Water stress causes high spikelet sterility.',
        odiaAdvisory: 'ଅତି ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ସମୟ। ଜଳାଭାବ ହେଲେ ଧାନ ଫମ୍ପା ହୋଇପାରେ।',
      },
      {
        stageName: 'Grain Filling (Milking & Dough)',
        odiaName: 'କ୍ଷୀର ଧରିବା ଓ ପରିପକ୍ୱତା',
        startDay: 96,
        endDay: 120,
        waterDemandLevel: 'moderate',
        kcCoefficient: 1.0,
        recommendedDepthMm: 35,
        advisoryNotes: 'Maintain light soil saturation; drain out standing water 10 days before harvest.',
        odiaAdvisory: 'ମଧ୍ୟମ ଆର୍ଦ୍ରତା ରଖନ୍ତୁ। ଅମଳର ୧୦ ଦିନ ପୂର୍ବରୁ ପାଣି କାଢ଼ି ଦିଅନ୍ତୁ।',
      },
      {
        stageName: 'Ripening & Harvesting',
        odiaName: 'ପାକଳ ଓ ଅମଳ',
        startDay: 121,
        endDay: 135,
        waterDemandLevel: 'low',
        kcCoefficient: 0.7,
        recommendedDepthMm: 0,
        advisoryNotes: 'No irrigation required. Field must be dry for harvest.',
        odiaAdvisory: 'ପାଣି ଦରକାର ନାହିଁ। କ୍ଷେତ ଶୁଖିଲା ରହିବା ଆବଶ୍ୟକ।',
      },
    ],
  },
  green_gram_rabi: {
    cropId: 'green_gram_rabi',
    cropName: 'Green Gram / Moong (Rabi)',
    odiaName: 'ମୁଗ (ରବି)',
    season: 'Rabi',
    durationDays: 70,
    soilSuitability: ['Sandy loam', 'Alluvial'],
    stages: [
      {
        stageName: 'Vegetative Growth',
        odiaName: 'ବୃଦ୍ଧି ପର୍ଯ୍ୟାୟ',
        startDay: 1,
        endDay: 20,
        waterDemandLevel: 'low',
        kcCoefficient: 0.5,
        recommendedDepthMm: 25,
        advisoryNotes: 'Light irrigation only if topsoil is completely desiccated.',
        odiaAdvisory: 'ମାଟି ଶୁଖିଲା ଥିଲେ ହାଲୁକା ପାଣି ଦିଅନ୍ତୁ।',
      },
      {
        stageName: 'Pre-flowering & Pod Formation',
        odiaName: 'ଫୁଲ ଓ ଛୁଇଁ ଧରିବା',
        startDay: 21,
        endDay: 48,
        waterDemandLevel: 'high',
        kcCoefficient: 1.05,
        recommendedDepthMm: 45,
        advisoryNotes: 'Crucial irrigation window for pod yield optimization.',
        odiaAdvisory: 'ଛୁଇଁ ବଢିବା ସମୟରେ ପାଣି ଦେବା ନିତାନ୍ତ ଆବଶ୍ୟକ।',
      },
      {
        stageName: 'Pod Maturation',
        odiaName: 'ଛୁଇଁ ପାକଳ ହେବା',
        startDay: 49,
        endDay: 70,
        waterDemandLevel: 'low',
        kcCoefficient: 0.6,
        recommendedDepthMm: 0,
        advisoryNotes: 'Discontinue irrigation to prevent pod shattering.',
        odiaAdvisory: 'ପାଣି ବନ୍ଦ କରନ୍ତୁ ଯେପରି ଫଳ ନଷ୍ଟ ନ ହୁଏ।',
      },
    ],
  },
  mustard_rabi: {
    cropId: 'mustard_rabi',
    cropName: 'Mustard / Rai (Rabi)',
    odiaName: 'ସୋରିଷ (ରବି)',
    season: 'Rabi',
    durationDays: 85,
    soilSuitability: ['Loam', 'Sandy loam'],
    stages: [
      {
        stageName: 'Rosette & Early Branching',
        odiaName: 'ଡାଳ ବାହାରିବା',
        startDay: 1,
        endDay: 28,
        waterDemandLevel: 'moderate',
        kcCoefficient: 0.65,
        recommendedDepthMm: 35,
        advisoryNotes: 'First irrigation 25-28 days after sowing.',
        odiaAdvisory: 'ବୁଣିବାର ୨୫-୨୮ ଦିନ ପରେ ପ୍ରଥମ ପାଣି ଦିଅନ୍ତୁ।',
      },
      {
        stageName: 'Siliqua (Pod) Development',
        odiaName: 'ଫଳ ଧରିବା',
        startDay: 29,
        endDay: 60,
        waterDemandLevel: 'high',
        kcCoefficient: 1.1,
        recommendedDepthMm: 45,
        advisoryNotes: 'Second irrigation at siliqua filling stage for oil content.',
        odiaAdvisory: 'ଫଳ ଭରିବା ସମୟରେ ଦ୍ୱିତୀୟ ପାଣି ଦିଅନ୍ତୁ।',
      },
      {
        stageName: 'Maturity',
        odiaName: 'ପରିପକ୍ୱତା',
        startDay: 61,
        endDay: 85,
        waterDemandLevel: 'low',
        kcCoefficient: 0.5,
        recommendedDepthMm: 0,
        advisoryNotes: 'Stop watering.',
        odiaAdvisory: 'ପାଣି ଦେବା ଆବଶ୍ୟକ ନାହିଁ।',
      },
    ],
  },
};
