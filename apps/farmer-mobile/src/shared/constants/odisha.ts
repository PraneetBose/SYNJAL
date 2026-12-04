/**
 * Odisha Geographical & Agro-Climatic Data Constants
 */

export type OlicProgrammeCode = 'CLIP' | 'DBW' | 'STW' | 'LIP_REVIVAL';

export interface DistrictInfo {
  id: string;
  name: string;
  odiaName: string;
  basinContext?: string;
  olicProgrammes?: OlicProgrammeCode[];
  validationNote?: string;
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
    basinContext: 'Mahanadi basin; Hirakud reservoir/command',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Hirakud reservoir/canal command and local lift assets',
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
    basinContext: 'Mahanadi basin; Hirakud command context',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Hirakud canal command/offtake and local lift sources',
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
    basinContext: 'Mahanadi and Brahmani deltaic systems; Baitarani fringe',
    olicProgrammes: ['CLIP', 'DBW', 'STW', 'LIP_REVIVAL'],
    validationNote: 'Confirm barrage/canal command, delta channels and local lift sources',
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
    basinContext: 'Mahanadi delta and coastal drainage',
    olicProgrammes: ['CLIP', 'STW', 'LIP_REVIVAL'],
    validationNote: 'DBW excluded in OLIC coverage; validate canal & shallow groundwater sources',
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
    basinContext: 'Rushikulya and Bahuda',
    olicProgrammes: ['CLIP', 'DBW', 'STW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Rushikulya/Bahuda systems, tanks, and coastal groundwater conditions',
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
  {
    id: 'angul',
    name: 'Angul',
    odiaName: 'ଅନୁଗୋଳ',
    basinContext: 'Brahmani, Baitarani, Mahanadi',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Identify project-wise river/canal/tank intake and MMI command links',
    blocks: [],
  },
  {
    id: 'balangir',
    name: 'Balangir',
    odiaName: 'ବଲାଙ୍ଗୀର',
    basinContext: 'Mahanadi basin, including Tel sub-basin',
    olicProgrammes: ['CLIP', 'DBW', 'STW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Lower Suktel and local lift/tube-well assets individually',
    blocks: [],
  },
  {
    id: 'balasore',
    name: 'Balasore',
    odiaName: 'ବାଲେଶ୍ୱର',
    basinContext: 'Subarnarekha, Budhabalanga, Baitarani',
    olicProgrammes: ['CLIP', 'DBW', 'STW', 'LIP_REVIVAL'],
    validationNote: 'Confirm canal, river-lift and shallow-aquifer source per scheme',
    blocks: [],
  },
  {
    id: 'bhadrak',
    name: 'Bhadrak',
    odiaName: 'ଭଦ୍ରକ',
    basinContext: 'Baitarani; coastal drainage',
    olicProgrammes: ['CLIP', 'STW', 'LIP_REVIVAL'],
    validationNote: 'DBW excluded in OLIC coverage; validate local groundwater and canal assets',
    blocks: [],
  },
  {
    id: 'boudh',
    name: 'Boudh',
    odiaName: 'ବୌଦ୍ଧ',
    basinContext: 'Mahanadi basin',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Mahanadi/tributary/tank intake at individual project level',
    blocks: [],
  },
  {
    id: 'deogarh',
    name: 'Deogarh',
    odiaName: 'ଦେବଗଡ଼',
    basinContext: 'Brahmani and Mahanadi basin context',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm reservoir, tributary and minor-irrigation links',
    blocks: [],
  },
  {
    id: 'dhenkanal',
    name: 'Dhenkanal',
    odiaName: 'ଢେଙ୍କାନାଳ',
    basinContext: 'Brahmani and Mahanadi basin context',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Rengali/Brahmani command linkage and local projects',
    blocks: [],
  },
  {
    id: 'gajapati',
    name: 'Gajapati',
    odiaName: 'ଗଜପତି',
    basinContext: 'Vansadhara, Rushikulya, Bahuda',
    olicProgrammes: ['CLIP', 'DBW', 'STW', 'LIP_REVIVAL'],
    validationNote: 'Confirm river/stream lift intake and hill-stream seasonality',
    blocks: [],
  },
  {
    id: 'jagatsinghpur',
    name: 'Jagatsinghpur',
    odiaName: 'ଜଗତସିଂହପୁର',
    basinContext: 'Mahanadi delta; coastal drainage',
    olicProgrammes: ['CLIP', 'STW', 'LIP_REVIVAL'],
    validationNote: 'DBW excluded in OLIC coverage; validate canal and shallow groundwater assets',
    blocks: [],
  },
  {
    id: 'jajpur',
    name: 'Jajpur',
    odiaName: 'ଯାଜପୁର',
    basinContext: 'Baitarani and Brahmani',
    olicProgrammes: ['CLIP', 'DBW', 'STW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Anandapur/Baitarani and Brahmani command links and local assets',
    blocks: [],
  },
  {
    id: 'jharsuguda',
    name: 'Jharsuguda',
    odiaName: 'ଝାରସୁଗୁଡ଼ା',
    basinContext: 'Mahanadi basin',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Hirakud command and local river/tank sources',
    blocks: [],
  },
  {
    id: 'kalahandi',
    name: 'Kalahandi',
    odiaName: 'କଳାହାଣ୍ଡି',
    basinContext: 'Indravati, Mahanadi/Tel and Nagavali basin edges',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Upper Indravati canal/lift systems and local project intake',
    blocks: [],
  },
  {
    id: 'kandhamal',
    name: 'Kandhamal',
    odiaName: 'କନ୍ଧମାଳ',
    basinContext: 'Rushikulya and Vansadhara',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm hill streams, tanks, and groundwater source for each scheme',
    blocks: [],
  },
  {
    id: 'kendrapada',
    name: 'Kendrapada',
    odiaName: 'କେନ୍ଦ୍ରାପଡ଼ା',
    basinContext: 'Brahmani and Baitarani delta; Mahanadi delta fringe',
    olicProgrammes: ['CLIP', 'STW', 'LIP_REVIVAL'],
    validationNote: 'DBW excluded in OLIC coverage; validate canal/tidal and shallow aquifer assets',
    blocks: [],
  },
  {
    id: 'keonjhar',
    name: 'Keonjhar',
    odiaName: 'କେନ୍ଦୁଝର',
    basinContext: 'Baitarani and Brahmani',
    olicProgrammes: ['CLIP', 'DBW', 'STW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Kanupur/Baitarani and local lift/tube-well sources',
    blocks: [],
  },
  {
    id: 'khordha',
    name: 'Khordha',
    odiaName: 'ଖୋର୍ଦ୍ଧା',
    basinContext: 'Mahanadi delta fringe and Rushikulya basin fringe',
    olicProgrammes: ['CLIP', 'DBW', 'STW', 'LIP_REVIVAL'],
    validationNote: 'Confirm local canal, tank, river and groundwater sources',
    blocks: [],
  },
  {
    id: 'koraput',
    name: 'Koraput',
    odiaName: 'କୋରାପୁଟ',
    basinContext: 'Kolab, Indravati and Nagavali',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Kolab/Machhkund/Upper Indravati project links and local intakes',
    blocks: [],
  },
  {
    id: 'malkangiri',
    name: 'Malkangiri',
    odiaName: 'ମାଲକାନଗିରି',
    basinContext: 'Kolab basin; Godavari-system tributary context',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm reservoir/river and local lift sources project by project',
    blocks: [],
  },
  {
    id: 'mayurbhanj',
    name: 'Mayurbhanj',
    odiaName: 'ମୟୂରଭଞ୍ଜ',
    basinContext: 'Subarnarekha, Budhabalanga, Baitarani',
    olicProgrammes: ['CLIP', 'DBW', 'STW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Subarnarekha/Budhabalanga and local river/canal/tube-well assets',
    blocks: [],
  },
  {
    id: 'nabarangpur',
    name: 'Nabarangpur',
    odiaName: 'ନବରଙ୍ଗପୁର',
    basinContext: 'Indravati and Mahanadi/Tel basin context',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Indravati, Bhaskel and other local project intake links',
    blocks: [],
  },
  {
    id: 'nayagarh',
    name: 'Nayagarh',
    odiaName: 'ନୟାଗଡ଼',
    basinContext: 'Mahanadi and Rushikulya',
    olicProgrammes: ['CLIP', 'DBW', 'STW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Mahanadi/Rushikulya tributaries, tanks and canal links',
    blocks: [],
  },
  {
    id: 'nuapada',
    name: 'Nuapada',
    odiaName: 'ନୂଆପଡ଼ା',
    basinContext: 'Mahanadi/Tel basin context',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm local streams, check dams, tube wells and project-specific source',
    blocks: [],
  },
  {
    id: 'rayagada',
    name: 'Rayagada',
    odiaName: 'ରାୟଗଡ଼ା',
    basinContext: 'Vansadhara, Nagavali and Indravati basin context',
    olicProgrammes: ['CLIP', 'DBW', 'STW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Vansadhara/Nagavali/Indravati source and project intake',
    blocks: [],
  },
  {
    id: 'subarnapur',
    name: 'Subarnapur',
    odiaName: 'ସୁବର୍ଣ୍ଣପୁର',
    basinContext: 'Mahanadi and Tel basin',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Lower Suktel/Bagh and Mahanadi-Tel command link per project',
    blocks: [],
  },
  {
    id: 'sundargarh',
    name: 'Sundargarh',
    odiaName: 'ସୁନ୍ଦରଗଡ଼',
    basinContext: 'Brahmani and Mahanadi basin context',
    olicProgrammes: ['CLIP', 'DBW', 'LIP_REVIVAL'],
    validationNote: 'Confirm Rengali/Brahmani and local river/stream/tube-well assets',
    blocks: [],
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

export interface DistrictManagementScheme {
  id: string;
  code: string;
  name: string;
  districtId: string;
  agency: 'OLIC' | 'DoWR / CWC' | 'DoWR / Mega Lift';
  category: 'CLIP' | 'DBW' | 'STW' | 'LIP_REVIVAL' | 'MAJOR_MEDIUM' | 'MEGA_LIFT';
  basinContext: string;
  verificationStatus: 'verified' | 'official_document' | 'indicative';
  commandAreaHectares?: number;
  note: string;
}

const NAMED_PROJECTS_BY_DISTRICT: Record<
  string,
  Omit<DistrictManagementScheme, 'districtId' | 'basinContext'>[]
> = {
  angul: [
    {
      id: 'proj_rengali_angul',
      code: 'CWC-RNG-ANGUL',
      name: 'Rengali Irrigation Project (Brahmani Basin)',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Named Major Irrigation Project (CWC Lok Sabha Dec 2024); verify block-level canal intake.',
    },
  ],
  balangir: [
    {
      id: 'proj_lowersuktel_bgr',
      code: 'CWC-LSK-BALANGIR',
      name: 'Lower Suktel Irrigation Project',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Named Major Irrigation Project (CWC Lok Sabha Dec 2024); verify command outlet.',
    },
  ],
  balasore: [
    {
      id: 'proj_anandapur_bls',
      code: 'CWC-ANB-BALASORE',
      name: 'Integrated Anandapur Barrage (Baitarani)',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Published DoWR/CWC Barrage Project benefiting Balasore division.',
    },
  ],
  boudh: [
    {
      id: 'proj_bagh_boudh',
      code: 'CWC-BGH-BOUDH',
      name: 'Bagh Barrage Project (Mahanadi / Bagh)',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Published DoWR/CWC Barrage Project serving Boudh district.',
    },
  ],
  cuttack: [
    {
      id: 'proj_rengali_ctc',
      code: 'CWC-RNG-CUTTACK',
      name: 'Rengali Irrigation Project (Brahmani Canal)',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Published CWC Major Project extending command to Cuttack.',
    },
    {
      id: 'proj_anandapur_ctc',
      code: 'CWC-ANB-CUTTACK',
      name: 'Integrated Anandapur Barrage Link',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Published CWC Barrage Project associated with Cuttack.',
    },
  ],
  dhenkanal: [
    {
      id: 'proj_rengali_dkl',
      code: 'CWC-RNG-DHENKANAL',
      name: 'Rengali Irrigation Project (Brahmani Basin)',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Published CWC Major Project associated with Dhenkanal.',
    },
    {
      id: 'proj_anandapur_dkl',
      code: 'CWC-ANB-DHENKANAL',
      name: 'Integrated Anandapur Barrage Link',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Published CWC Barrage Project associated with Dhenkanal.',
    },
  ],
  jajpur: [
    {
      id: 'proj_anandapur_jjr',
      code: 'CWC-ANB-JAJPUR',
      name: 'Integrated Anandapur Barrage (Baitarani)',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Published CWC Barrage Project serving Jajpur.',
    },
    {
      id: 'proj_rengali_jjr',
      code: 'CWC-RNG-JAJPUR',
      name: 'Rengali Irrigation Project Link',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Published CWC Major Project serving Jajpur.',
    },
  ],
  kalahandi: [
    {
      id: 'proj_indravati_klh',
      code: 'CWC-UIL-KALAHANDI',
      name: 'Upper Indravati Lift Canal Project',
      agency: 'DoWR / CWC',
      category: 'MEGA_LIFT',
      verificationStatus: 'official_document',
      note: 'Published CWC Lift Canal Project in Kalahandi.',
    },
  ],
  keonjhar: [
    {
      id: 'proj_kanupur_kjr',
      code: 'CWC-KNP-KEONJHAR',
      name: 'Kanupur Irrigation Project (Baitarani)',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Published CWC Major Irrigation Project in Keonjhar.',
    },
  ],
  mayurbhanj: [
    {
      id: 'proj_subarnarekha_mbj',
      code: 'CWC-SBR-MAYURBHANJ',
      name: 'Subarnarekha Irrigation Project',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Published CWC Major Irrigation Project in Mayurbhanj.',
    },
  ],
  nabarangpur: [
    {
      id: 'proj_nawarangpur_mega',
      code: 'DOWR-ML-NABARANGPUR',
      name: 'Nawarangpur Mega Lift Project',
      agency: 'DoWR / Mega Lift',
      category: 'MEGA_LIFT',
      verificationStatus: 'official_document',
      note: 'Reported started in DoWR Annual Report 2024-25; verify exact intake in DPR.',
    },
  ],
  subarnapur: [
    {
      id: 'proj_lowersuktel_sbp',
      code: 'CWC-LSK-SUBARNAPUR',
      name: 'Lower Suktel Irrigation Project',
      agency: 'DoWR / CWC',
      category: 'MAJOR_MEDIUM',
      verificationStatus: 'official_document',
      note: 'Published CWC Major Project benefiting Subarnapur.',
    },
  ],
};

/**
 * Returns verified operational schemes, documented CWC/DoWR projects, and
 * OLIC district-wise management programmes for any Odisha district.
 */
export function getSchemesForDistrict(districtIdOrName: string): DistrictManagementScheme[] {
  const key = districtIdOrName.trim().toLowerCase();
  const district =
    ODISHA_DISTRICTS.find(
      (d) => d.id.toLowerCase() === key || d.name.toLowerCase() === key
    ) || ODISHA_DISTRICTS[0];

  const basin = district.basinContext || 'Odisha river/canal command';
  const result: DistrictManagementScheme[] = [];

  // 1. Primary verified lift schemes (from ODISHA_LIFT_SCHEMES)
  for (const s of ODISHA_LIFT_SCHEMES) {
    if (s.districtId === district.id) {
      result.push({
        id: s.id,
        code: s.code,
        name: s.name,
        districtId: district.id,
        agency: 'OLIC',
        category: 'CLIP',
        basinContext: s.sourceRiverCanal,
        verificationStatus: 'verified',
        commandAreaHectares: s.commandAreaHectares,
        note: `Verified primary cluster (${s.totalPumps} pumps, ${s.commandAreaHectares} Ha command)`,
      });
    }
  }

  // 2. Documented CWC / DoWR named projects for this district
  const named = NAMED_PROJECTS_BY_DISTRICT[district.id] || [];
  for (const p of named) {
    result.push({
      ...p,
      districtId: district.id,
      basinContext: basin,
    });
  }

  // 3. OLIC District-wise Management Programmes (indicative programme coverage)
  const programmes = district.olicProgrammes || ['CLIP', 'LIP_REVIVAL'];
  const distCode = district.id.toUpperCase();
  if (programmes.includes('CLIP')) {
    result.push({
      id: `olic_${district.id}_clip`,
      code: `OLIC-${distCode}-CLIP`,
      name: `OLIC Community Lift Irrigation (CLIP) — ${district.name}`,
      districtId: district.id,
      agency: 'OLIC',
      category: 'CLIP',
      basinContext: basin,
      verificationStatus: 'indicative',
      note: district.validationNote || 'Verify exact river/canal intake with OLIC division.',
    });
  }

  if (programmes.includes('DBW')) {
    result.push({
      id: `olic_${district.id}_dbw`,
      code: `OLIC-${distCode}-DBW`,
      name: `Cluster Deep Bore Well (DBW) Scheme — ${district.name}`,
      districtId: district.id,
      agency: 'OLIC',
      category: 'DBW',
      basinContext: `Groundwater / ${basin}`,
      verificationStatus: 'indicative',
      note: 'Indicative OLIC cluster DBW coverage; confirm well ID & DISCOM feeder.',
    });
  }

  if (programmes.includes('STW')) {
    result.push({
      id: `olic_${district.id}_stw`,
      code: `OLIC-${distCode}-STW`,
      name: `Cluster Shallow Tube Well (STW) Scheme — ${district.name}`,
      districtId: district.id,
      agency: 'OLIC',
      category: 'STW',
      basinContext: `Shallow Aquifer / ${basin}`,
      verificationStatus: 'indicative',
      note: 'Indicative OLIC cluster STW coverage; verify individual tube-well asset.',
    });
  }

  if (programmes.includes('LIP_REVIVAL')) {
    result.push({
      id: `olic_${district.id}_revival`,
      code: `OLIC-${distCode}-REV`,
      name: `Revival of Defunct Community LIP — ${district.name}`,
      districtId: district.id,
      agency: 'OLIC',
      category: 'LIP_REVIVAL',
      basinContext: basin,
      verificationStatus: 'indicative',
      note: 'OLIC asset revival programme; confirm functional pump status with division office.',
    });
  }

  return result;
}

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
