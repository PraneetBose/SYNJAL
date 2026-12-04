import type {
  DecisionStatus,
  ReasonCode,
  RuleBasedRecommendation,
} from './irrigation-engine.types.ts';

interface BilingualTemplate {
  en: string;
  or: string;
}

const REASON_CODE_TEMPLATES: Record<ReasonCode, BilingualTemplate> = {
  SOIL_MOISTURE_BELOW_THRESHOLD: {
    en: 'Your soil moisture has depleted below the configured threshold for this crop and soil type.',
    or: 'ଆପଣଙ୍କ ଜମିର ମାଟି ଆର୍ଦ୍ରତା ଏହି ଫସଲ ଓ ମାଟି ପାଇଁ ନିର୍ଦ୍ଧାରିତ ସୀମା ଠାରୁ କମିଯାଇଛି।',
  },
  SOIL_MOISTURE_ADEQUATE: {
    en: 'Current root-zone soil moisture is above the depletion trigger threshold.',
    or: 'ବର୍ତ୍ତମାନ ମାଟିର ଆର୍ଦ୍ରତା ପର୍ଯ୍ୟାପ୍ତ ଅଛି, ତୁରନ୍ତ ଜଳସେଚନ ଆବଶ୍ୟକ ନାହିଁ।',
  },
  SOIL_SENSOR_MISSING: {
    en: 'Live soil sensor reading is unavailable; verify sensor connection before automatic scheduling.',
    or: 'ଜୀବନ୍ତ ମୃତ୍ତିକା ସେନ୍ସର ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ; ସ୍ୱୟଂଚାଳିତ ସୁପାରିଶ ପୂର୍ବରୁ ସେନ୍ସର ଯାଞ୍ଚ କରନ୍ତୁ।',
  },
  SOIL_SENSOR_STALE: {
    en: 'Last soil sensor reading is older than the freshness limit; refresh reading before irrigating.',
    or: 'ଶେଷ ସେନ୍ସର ତଥ୍ୟ ପୁରୁଣା ହୋଇଯାଇଛି; ଜଳସେଚନ ପୂର୍ବରୁ ନୂତନ ପଠନ ଯାଞ୍ଚ କରନ୍ତୁ।',
  },
  SOIL_SENSOR_OUT_OF_RANGE: {
    en: 'Sensor reading fell outside valid 0-100% bounds; hardware check or calibration required.',
    or: 'ସେନ୍ସର ପଠନ ବୈଧ ୦-୧୦୦% ସୀମା ବାହାରେ ଅଛି; ସେନ୍ସର ଯାଞ୍ଚ ଆବଶ୍ୟକ।',
  },
  CRITICAL_CROP_STAGE: {
    en: 'Crop is currently in a water-sensitive critical growth stage; moisture stress must be avoided.',
    or: 'ଫସଲ ବର୍ତ୍ତମାନ ଅତି ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ବୃଦ୍ଧି ପର୍ଯ୍ୟାୟରେ ଅଛି; ଜଳାଭାବ ରୋକିବା ଜରୁରୀ।',
  },
  NORMAL_CROP_STAGE: {
    en: 'Crop is in a standard moisture-sensitivity growth stage.',
    or: 'ଫସଲ ସାଧାରଣ ଜଳ ଆବଶ୍ୟକତା ପର୍ଯ୍ୟାୟରେ ଅଛି।',
  },
  NO_IRRIGATION_MATURITY_STAGE: {
    en: 'Crop is at ripening/maturity stage where irrigation is withheld by Odisha crop guidelines.',
    or: 'ଫସଲ ପାକଳ ଅବସ୍ଥାରେ ଅଛି; ଏହି ପର୍ଯ୍ୟାୟରେ ଜଳସେଚନ ବନ୍ଦ ରଖିବାକୁ ପରାମର୍ଶ ଦିଆଯାଏ।',
  },
  MIN_INTERVAL_NOT_ELAPSED: {
    en: 'Minimum gap since the previous irrigation has not yet elapsed.',
    or: 'ପୂର୍ବ ଜଳସେଚନ ପରେ ନ୍ୟୁନତମ ବ୍ୟବଧାନ ସମୟ ଏପର୍ଯ୍ୟନ୍ତ ପୂରଣ ହୋଇନାହିଁ।',
  },
  MAX_INTERVAL_EXCEEDED: {
    en: 'Maximum recommended irrigation interval has been exceeded.',
    or: 'ସର୍ବାଧିକ ସୁପାରିଶ କରାଯାଇଥିବା ଜଳସେଚନ ବ୍ୟବଧାନ ଅତିକ୍ରମ ହୋଇସାରିଛି।',
  },
  SUFFICIENT_EFFECTIVE_RAINFALL: {
    en: 'Verified effective rainfall meets crop demand; irrigation can be deferred safely.',
    or: 'ପର୍ଯ୍ୟାପ୍ତ ବର୍ଷା ଜଳ ଉପଲବ୍ଧ ଥିବାରୁ ବର୍ତ୍ତମାନ ଜଳସେଚନ ସ୍ଥଗିତ ରଖାଯାଇପାରିବ।',
  },
  INSUFFICIENT_EFFECTIVE_RAINFALL: {
    en: 'Effective rainfall is insufficient to cover crop water requirement.',
    or: 'ଫସଲର ଜଳ ଆବଶ୍ୟକତା ପୂରଣ ପାଇଁ ପ୍ରଭାବୀ ବର୍ଷା ପର୍ଯ୍ୟାପ୍ତ ନୁହେଁ।',
  },
  CRITICAL_STAGE_RAIN_OVERRIDE_GUARD: {
    en: 'Automatic rain postponement was blocked to protect a critical crop stage with depleted moisture.',
    or: 'ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ଫସଲ ପର୍ଯ୍ୟାୟକୁ ରକ୍ଷା କରିବା ପାଇଁ ବର୍ଷା ଆଧାରିତ ସ୍ଥଗିତାଦେଶ ଅଟକାଯାଇଛି।',
  },
  WEATHER_DATA_MISSING: {
    en: 'Live weather forecast data is unavailable; calculation uses conservative local bounds.',
    or: 'ଲାଇଭ୍ ପାଣିପାଗ ପୂର୍ବାନୁମାନ ଉପଲବ୍ଧ ନାହିଁ; ସତର୍କତାମୂଳକ ସ୍ଥାନୀୟ ହିସାବ ବ୍ୟବହୃତ ହୋଇଛି।',
  },
  MISSING_ET0_USING_STAGE_DEPTH: {
    en: 'Daily ET0 unavailable; net water depth fell back to approved Odisha stage target depth.',
    or: 'ଦୈନିକ ET0 ଉପଲବ୍ଧ ନଥିବାରୁ ପର୍ଯ୍ୟାୟଭିତ୍ତିକ ଅନୁମୋଦିତ ଜଳ ଗଭୀରତା ବ୍ୟବହୃତ ହୋଇଛି।',
  },
  MISSING_CROP_CONFIGURATION: {
    en: 'Verified agronomic rules are missing for this crop; expert configuration is required.',
    or: 'ଏହି ଫସଲ ପାଇଁ ଅନୁମୋଦିତ କୃଷି ନିୟମ ଉପଲବ୍ଧ ନାହିଁ; ବିଶେଷଜ୍ଞ ବିନ୍ୟାସ ଆବଶ୍ୟକ।',
  },
  MISSING_SOIL_CONFIGURATION: {
    en: 'Verified soil retention parameters are missing for this soil class.',
    or: 'ଏହି ମାଟି ପ୍ରକାର ପାଇଁ ଅନୁମୋଦିତ ଜଳଧାରଣ ନିୟମ ଉପଲବ୍ଧ ନାହିଁ।',
  },
  PUMP_UNAVAILABLE: {
    en: 'No healthy pump or power supply is currently available on this scheme.',
    or: 'ଏହି ଯୋଜନାରେ ବର୍ତ୍ତମାନ କୌଣସି କାର୍ଯ୍ୟକ୍ଷମ ପମ୍ପ କିମ୍ବା ବିଦ୍ୟୁତ ଉପଲବ୍ଧ ନାହିଁ।',
  },
  WATER_SUPPLY_INSUFFICIENT: {
    en: 'Available scheme water allocation cannot satisfy the full calculated plot volume.',
    or: 'ଯୋଜନାରେ ଉପଲବ୍ଧ ଜଳ ପରିମାଣ ସମ୍ପୂର୍ଣ୍ଣ ଆବଶ୍ୟକତା ପୂରଣ କରିବାକୁ ଅପର୍ଯ୍ୟାପ୍ତ।',
  },
  PUMP_SCHEDULE_CONFLICT: {
    en: 'Existing pump schedules occupy operating hours; manual slot adjustment needed.',
    or: 'ପୂର୍ବ ନିର୍ଦ୍ଧାରିତ ପମ୍ପ ସମୟ ସୂଚୀ ଯୋଗୁଁ ଖାଲି ସମୟ ମିଳିଲା ନାହିଁ।',
  },
  SOLAR_OFFPEAK_WINDOW_OPTIMAL: {
    en: 'Scheduled in the lowest-tariff Solar/Off-Peak OERC window for maximum cost savings.',
    or: 'ସର୍ବନିମ୍ନ OERC ବିଦ୍ୟୁତ ଦର ସମୟରେ (ସୌର/ଅଫ୍-ପିକ୍) ଚଳାଇବାକୁ ସୁପାରିଶ କରାଯାଇଛି।',
  },
  LOW_FLAT_AGRI_TARIFF_APPLIED: {
    en: 'Official OERC FY 2026-27 agricultural irrigation tariff (₹1.50/kWh LT, ₹1.40 net) applied.',
    or: 'ସରକାରୀ OERC FY 2026-27 କୃଷି ଜଳସେଚନ ବିଦ୍ୟୁତ ଦର (₹୧.୫୦/kWh) ପ୍ରୟୋଗ ହୋଇଛି।',
  },
  ADVISORY_ONLY_REQUIRES_APPROVAL: {
    en: 'This is a farmer advisory only; official pump operation still requires authority approval.',
    or: 'ଏହା କେବଳ ଏକ ପରାମର୍ଶ; ସରକାରୀ ପମ୍ପ ଚଳାଇବା ପାଇଁ ଅଧିକାରୀଙ୍କ ଅନୁମୋଦନ ଆବଶ୍ୟକ।',
  },
};

const DECISION_HEADLINES: Record<DecisionStatus, BilingualTemplate> = {
  IRRIGATION_REQUIRED: {
    en: 'Irrigation Required',
    or: 'ଜଳସେଚନ ଆବଶ୍ୟକ',
  },
  NO_IRRIGATION_REQUIRED: {
    en: 'No Irrigation Required',
    or: 'ଜଳସେଚନ ଆବଶ୍ୟକ ନାହିଁ',
  },
  POSTPONE_AND_RECHECK: {
    en: 'Postpone & Recheck Soil Moisture',
    or: 'ସ୍ଥଗିତ ରଖନ୍ତୁ ଓ ପୁନଃ ଯାଞ୍ଚ କରନ୍ତୁ',
  },
  MANUAL_REVIEW: {
    en: 'Manual Review Required',
    or: 'ଅଧିକାରୀଙ୍କ ସମୀକ୍ଷା ଆବଶ୍ୟକ',
  },
  INSUFFICIENT_DATA: {
    en: 'Insufficient Live Sensor / Field Data',
    or: 'ପର୍ଯ୍ୟାପ୍ତ ଜୀବନ୍ତ ତଥ୍ୟ ନାହିଁ',
  },
  INSUFFICIENT_AGRONOMIC_DATA: {
    en: 'Insufficient Agronomic Rules',
    or: 'ଅନୁମୋଦିତ କୃଷି ନିୟମ ଉପଲବ୍ଧ ନାହିଁ',
  },
};

export interface ExplainedRecommendation {
  headline: string;
  summary: string;
  reasons: string[];
}

export interface BilingualExplainedRecommendation {
  en: ExplainedRecommendation;
  or: ExplainedRecommendation;
  traces: Array<{
    code: ReasonCode;
    en: string;
    or: string;
  }>;
}

export function explainRecommendation(
  rec: RuleBasedRecommendation,
  language: 'en' | 'or' = 'en'
): ExplainedRecommendation {
  const headline = DECISION_HEADLINES[rec.decision][language];
  const reasons = rec.reasonCodes.map((code) => REASON_CODE_TEMPLATES[code][language]);
  const summary = reasons.slice(0, 2).join(' ');
  return { headline, summary, reasons };
}

export function explainRecommendationBilingual(
  rec: RuleBasedRecommendation
): BilingualExplainedRecommendation {
  return {
    en: explainRecommendation(rec, 'en'),
    or: explainRecommendation(rec, 'or'),
    traces: rec.reasonCodes.map((code) => ({
      code,
      en: REASON_CODE_TEMPLATES[code].en,
      or: REASON_CODE_TEMPLATES[code].or,
    })),
  };
}
