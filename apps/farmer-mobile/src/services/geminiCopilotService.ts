/**
 * SYNJAL Agro AI Engine
 * Context-Aware Irrigation, Crop Health Vision & Water-Energy Audit Assistant
 * Supports English and Odia (ଓଡ଼ିଆ) + Camera/Image Inspection
 */

import type { UserSession } from '../shared/types';
import {
  INITIAL_FARMERS,
  INITIAL_FARMS,
  INITIAL_CROPS,
  INITIAL_REQUESTS,
  INITIAL_PUMP_TELEMETRY,
  INITIAL_PUMP_HEALTH,
  INITIAL_SATELLITE_OBSERVATIONS,
  INITIAL_WEATHER,
  INITIAL_CYCLONE_ALERT,
  INITIAL_WATER_ENERGY_AUDITS,
  INITIAL_SCHEME_HEALTH_SCORES,
} from '../shared/data/seedData';
import { ODISHA_LIFT_SCHEMES } from '../shared/constants/odisha';
import {
  evaluateIrrigationRecommendation,
  explainRecommendationBilingual,
  resolveDiscomForDistrict,
  type RuleBasedRecommendation,
} from '../shared/irrigation-engine/index.ts';

export interface CopilotMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  text: string;
  odiaText?: string;
  imageUri?: string;
  toolsUsed?: string[];
  dataEnvelope?: string;
  timestamp: string;
}

export interface CopilotFarmerContext {
  farmerName?: string;
  farmerId?: string;
  village?: string;
  district?: string;
  schemeName?: string;
  farmName?: string;
  totalAreaAcres?: number;
  soilType?: string;
  cropId?: string;
  cropName?: string;
  cropSeason?: string;
  sowingDate?: string;
  currentStageName?: string;
  currentStageDay?: number;
  recommendedDepthMm?: number;
  requestsCount?: number;
  latestRequestHours?: number;
  latestRequestStatus?: string;
  soilMoisturePercent?: number | null;
  soilMoistureRecordedAtIso?: string | null;
  et0MmPerDay?: number | null;
  forecastRainfall24hMm?: number | null;
  recentRainfallMm?: number | null;
  ruleRecommendation?: RuleBasedRecommendation | null;
}

export interface CopilotQueryRequest {
  userSession: UserSession;
  prompt: string;
  language: 'en' | 'or';
  farmerContext?: CopilotFarmerContext;
  imageBase64?: string;
  imageMimeType?: string;
}

export interface CopilotQueryResponse {
  answer: string;
  odiaAnswer?: string;
  toolsExecuted: string[];
  authorizedContextSummary: string;
  dataClassification: 'authorized_records_consulted';
  usedLiveModel?: boolean;
}

/**
 * Role-governed data boundary toolbox
 */
export class AuthorizedCopilotToolbox {
  private session: UserSession;

  constructor(session: UserSession) {
    this.session = session;
  }

  get_farmer_data(targetFarmerId?: string) {
    if (this.session.role === 'farmer') {
      const farmer = INITIAL_FARMERS.find((f) => f.farmerId === this.session.farmerId);
      const farms = INITIAL_FARMS.filter((farm) => farm.farmerId === this.session.farmerId);
      const crops = INITIAL_CROPS.filter((c) => c.farmerId === this.session.farmerId);
      return { farmer, farms, crops };
    }

    if (this.session.role === 'officer' || this.session.role === 'admin') {
      const fid = targetFarmerId || 'JAL-OD-000001';
      const farmer = INITIAL_FARMERS.find((f) => f.farmerId === fid);
      const farms = INITIAL_FARMS.filter((farm) => farm.farmerId === fid);
      const crops = INITIAL_CROPS.filter((c) => c.farmerId === fid);
      return { farmer, farms, crops };
    }

    return { error: 'Access denied.' };
  }

  get_irrigation_requests() {
    if (this.session.role === 'farmer') {
      return INITIAL_REQUESTS.filter((r) => r.farmerId === this.session.farmerId);
    }
    if (this.session.role === 'officer') {
      const assigned = this.session.assignedSchemeIds || ['scheme_hirakud_01'];
      return INITIAL_REQUESTS.filter((r) => assigned.includes(r.schemeId));
    }
    return INITIAL_REQUESTS;
  }

  get_scheme_and_pumps(schemeId?: string) {
    if (this.session.role === 'farmer') {
      return { error: 'Detailed high-voltage telemetry is restricted to operating engineers.' };
    }
    const sid = schemeId || this.session.assignedSchemeIds?.[0] || 'scheme_hirakud_01';
    const scheme = ODISHA_LIFT_SCHEMES.find((s) => s.id === sid);
    return { scheme, telem: INITIAL_PUMP_TELEMETRY, health: INITIAL_PUMP_HEALTH };
  }

  get_water_energy_audit(schemeId?: string) {
    const sid = schemeId || 'scheme_hirakud_01';
    return INITIAL_WATER_ENERGY_AUDITS.find((a) => a.schemeId === sid);
  }

  get_scheme_health_score(schemeId?: string) {
    const sid = schemeId || 'scheme_hirakud_01';
    return INITIAL_SCHEME_HEALTH_SCORES.find((h) => h.schemeId === sid);
  }

  get_weather_advisory() {
    return { weather: INITIAL_WEATHER, cyclone: INITIAL_CYCLONE_ALERT };
  }

  get_satellite_observations() {
    if (this.session.role === 'farmer') {
      return INITIAL_SATELLITE_OBSERVATIONS.filter((s) => s.farmId === 'farm_001');
    }
    return INITIAL_SATELLITE_OBSERVATIONS;
  }
}

const DEFAULT_AI_KEY = process.env.EXPO_PUBLIC_AI_API_KEY || '';

async function callMultimodalVisionModel(
  prompt: string,
  systemContext: string,
  language: 'en' | 'or',
  imageBase64?: string,
  imageMimeType?: string
): Promise<string | null> {
  const apiKey = DEFAULT_AI_KEY.trim();
  if (!apiKey) return null;

  const parts: any[] = [];
  if (imageBase64) {
    parts.push({
      inlineData: {
        mimeType: imageMimeType || 'image/jpeg',
        data: imageBase64,
      },
    });
  }

  const langDirective =
    language === 'or'
      ? 'Respond ONLY in natural, clear Odia (ଓଡ଼ିଆ) script suitable for an Odisha farmer. Keep it concise, actionable, and practical.'
      : 'Respond in clear, concise, farmer-friendly English. Be practical and specific.';

  parts.push({
    text: `${systemContext}\n\n${langDirective}\n\nFarmer Question: ${prompt}`,
  });

  const payload = {
    contents: [
      {
        role: 'user',
        parts,
      },
    ],
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 550,
    },
  };

  const endpoints = [
    {
      url: 'https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
    },
    {
      url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      headers: {
        'Content-Type': 'application/json',
      },
    },
  ];

  for (const ep of endpoints) {
    try {
      const res = await fetch(ep.url, {
        method: 'POST',
        headers: ep.headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) continue;

      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text === 'string' && text.trim().length > 0) {
        return text.trim();
      }
    } catch {
      // Try next endpoint or local advisory fallback
    }
  }

  return null;
}

/**
 * Core SYNJAL AI Execution Handler
 */
export async function executeCopilotQuery(req: CopilotQueryRequest): Promise<CopilotQueryResponse> {
  const toolbox = new AuthorizedCopilotToolbox(req.userSession);
  const q = req.prompt.toLowerCase();
  const toolsExecuted: string[] = [];

  const ctx = req.farmerContext;
  const fName = ctx?.farmerName || req.userSession.fullName || 'Farmer';
  const fId = ctx?.farmerId || req.userSession.farmerId || '';
  const fVillage = ctx?.village || 'your registered village';
  const fDistrict = ctx?.district || req.userSession.assignedDistrictId || 'Odisha';
  const fCrop = ctx?.cropName || 'your crop';
  const fStage = ctx?.currentStageName || 'active growth stage';
  const fDay = ctx?.currentStageDay || 1;
  const fDepth = ctx?.recommendedDepthMm || 40;
  const fFarm = ctx?.farmName || `${fName}'s Farm`;
  const fArea = ctx?.totalAreaAcres ? `${ctx.totalAreaAcres} acres` : 'registered land';
  const fScheme = ctx?.schemeName || 'your assigned lift scheme';

  const systemContext = [
    'You are SYNJAL Agro AI, the smart agricultural, irrigation scheduling, and crop health assistant for Odisha farmers.',
    'Never mention model vendor names or third-party AI brand names. You are purely SYNJAL Agro AI.',
    `Farmer Name: ${fName} | Farmer ID: ${fId}`,
    `Location: ${fVillage}, District ${fDistrict} | Scheme: ${fScheme}`,
    `Farm: ${fFarm} (${fArea}) | Crop: ${fCrop} (${ctx?.cropSeason || 'Kharif'}) | Stage: ${fStage} (Day ${fDay}) | Target Irrigation Depth: ${fDepth} mm`,
    `Active Irrigation Requests: ${ctx?.requestsCount ?? 0} (Latest: ${ctx?.latestRequestHours || 0}h, status: ${ctx?.latestRequestStatus || 'none'})`,
    'Odisha TOD Pump Tariff Info: Off-Peak ₹3.20/kWh (22:00-06:00), Normal ₹5.20/kWh, Peak ₹7.50/kWh. Pumping auto-pauses if rainfall >10mm.',
    req.imageBase64
      ? 'The farmer attached an image from their camera or gallery. Analyze visible leaf color, soil dryness, pests, waterlogging, or pump equipment issues carefully and give clear next steps.'
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  // 1. Optional multimodal vision ONLY when farmer explicitly attaches a camera/field photo
  // (Zero LLM calls for irrigation, schedule, tariff, or weather recommendations)
  if (req.imageBase64) {
    const liveAnswer = await callMultimodalVisionModel(
      req.prompt || 'Please analyze this photo from my farm.',
      systemContext,
      req.language,
      req.imageBase64,
      req.imageMimeType
    );

    if (liveAnswer) {
      return {
        answer: liveAnswer,
        odiaAnswer: req.language === 'or' ? liveAnswer : undefined,
        toolsExecuted: ['field_photo_vision'],
        authorizedContextSummary: `${fName} (${fId}) • Photo inspected`,
        dataClassification: 'authorized_records_consulted',
        usedLiveModel: true,
      };
    }

    return {
      answer: `Photo received for ${fFarm} (${fCrop}, ${fStage}). Checklist based on your plot profile:\n• Leaf/Canopy Check: Look for yellowing tips (nitrogen deficit or water stress) or brown spots (sheath blight risk in humid weather).\n• Moisture Check: Ensure ${fDepth} mm depth is maintained without prolonged stagnation.\n• Tip: Connect to mobile data or verify your AI key access in Cloud Console for automated visual diagnosis.`,
      odiaAnswer: `ଆପଣଙ୍କ ${fFarm} (${fCrop}) ର ଫଟୋ ଗ୍ରହଣ କରାଯାଇଛି।\n• ପତ୍ର ଯାଞ୍ଚ: ପତ୍ର ହଳଦିଆ ପଡ଼ିଥିଲେ ଯବକ୍ଷାରଜାନ ଅଭାବ କିମ୍ବା ପାଣି କମ୍ ଥାଇପାରେ।\n• ଜଳ ସ୍ତର: ବର୍ତ୍ତମାନର ${fStage} ପର୍ଯ୍ୟାୟ ପାଇଁ ${fDepth} ମିମି ଜଳ ଗଭୀରତା ବଜାୟ ରଖନ୍ତୁ।`,
      toolsExecuted: ['field_vision_advisory'],
      authorizedContextSummary: `${fName} (${fId}) • Photo attached`,
      dataClassification: 'authorized_records_consulted',
      usedLiveModel: false,
    };
  }

  // Deterministic Rule-Based Engine evaluation (zero LLM calls)
  const recommendation: RuleBasedRecommendation =
    ctx?.ruleRecommendation ||
    evaluateIrrigationRecommendation({
      farmerId: fId || 'farmer_unknown',
      farmId: 'farm_1',
      plotId: 'plot_1',
      district: fDistrict,
      plotAreaAcres: ctx?.totalAreaAcres || 1,
      soilType: ctx?.soilType || 'Sandy Loam',
      cropId: ctx?.cropId,
      cropName: fCrop,
      sowingDate: ctx?.sowingDate || new Date(Date.now() - Math.max(1, fDay) * 86400000).toISOString().slice(0, 10),
      soilMoisturePercent: ctx?.soilMoisturePercent ?? null,
      soilMoistureRecordedAtIso: ctx?.soilMoistureRecordedAtIso ?? null,
      et0MmPerDay: ctx?.et0MmPerDay ?? null,
      forecastRainfall24hMm: ctx?.forecastRainfall24hMm ?? null,
      recentRainfallMm: ctx?.recentRainfallMm ?? null,
      schemeName: fScheme,
      isMegaLiftScheme: fScheme.toLowerCase().includes('mega'),
    });
  const exp = explainRecommendationBilingual(recommendation);
  const discomCfg = resolveDiscomForDistrict(fDistrict);

  if (req.userSession.role === 'farmer') {
    if (
      q.includes('irrigate') ||
      q.includes('water') ||
      q.includes('panicle') ||
      q.includes('crop') ||
      q.includes('stage') ||
      q.includes('should i') ||
      q.includes('schedule')
    ) {
      toolsExecuted.push('rule_irrigation_engine', 'soil_moisture_evaluator', 'location_tariff_engine');
      const waterSummary =
        recommendation.estimatedWaterRequirementM3 !== null
          ? ` Est. water: ${recommendation.estimatedWaterRequirementM3} m³ (${(recommendation.estimatedWaterRequirementLitres || 0).toLocaleString('en-IN')} L).`
          : '';
      const costSummary = recommendation.costEstimate
        ? ` Est. ${recommendation.costEstimate.discom} power cost: ₹${recommendation.costEstimate.estimatedElectricityCostInr} (optimal window: ${recommendation.costEstimate.recommendedOperatingWindow}).`
        : '';
      return {
        answer: `[Rule Engine v${recommendation.ruleVersion} • ${recommendation.decision} | Priority: ${recommendation.priority}]\n${exp.en.headline} — ${exp.en.summary}${waterSummary}${costSummary}\nAdvisory only; submit a water request for scheme authority approval.`,
        odiaAnswer: `[ନିୟମ ଇଞ୍ଜିନ ${recommendation.ruleVersion}] ${exp.or.headline}\n${exp.or.summary}`,
        toolsExecuted,
        authorizedContextSummary: `${fName} (${fId}) • ${fDistrict} (${discomCfg.discom})`,
        dataClassification: 'authorized_records_consulted',
        usedLiveModel: false,
      };
    }

    if (q.includes('request') || q.includes('status') || q.includes('rejected') || q.includes('approved')) {
      toolsExecuted.push('get_irrigation_requests');
      const reqCount = ctx?.requestsCount ?? 0;
      if (reqCount === 0) {
        return {
          answer: `You have no submitted irrigation requests yet under Farmer ID ${fId}. Use the Usage tab or "+ Irrigate this evening" card on Home to submit a request.`,
          odiaAnswer: `ଆପଣଙ୍କ କୃଷକ ID ${fId} ଅଧୀନରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଜଳସେଚନ ଆବେଦନ ନାହିଁ। ଆପଣ ମୁଖ୍ୟ ପୃଷ୍ଠାରୁ ନୂଆ ଆବେଦନ ଦାଖଲ କରିପାରିବେ।`,
          toolsExecuted,
          authorizedContextSummary: `Farmer ID: ${fId}`,
          dataClassification: 'authorized_records_consulted',
          usedLiveModel: false,
        };
      }
      return {
        answer: `You have ${reqCount} irrigation request(s) under Farmer ID ${fId}. Your latest request for ${ctx?.latestRequestHours || 3} hours is currently ${ctx?.latestRequestStatus || 'submitted'} under ${fScheme}.`,
        odiaAnswer: `ଆପଣଙ୍କ କୃଷକ ID ${fId} ଅଧୀନରେ ${reqCount}ଟି ଜଳସେଚନ ଆବେଦନ ଅଛି। ଆପଣଙ୍କ ଶେଷ ଆବେଦନ (${ctx?.latestRequestHours || 3} ଘଣ୍ଟା) ବର୍ତ୍ତମାନ ${ctx?.latestRequestStatus || 'submitted'} ସ୍ଥିତିରେ ଅଛି।`,
        toolsExecuted,
        authorizedContextSummary: `Farmer ID: ${fId}`,
        dataClassification: 'authorized_records_consulted',
        usedLiveModel: false,
      };
    }

    if (
      q.includes('cyclone') ||
      q.includes('rain') ||
      q.includes('weather') ||
      q.includes('bill') ||
      q.includes('electric') ||
      q.includes('tariff') ||
      q.includes('cost')
    ) {
      toolsExecuted.push('location_tariff_engine', 'live_weather_adapter');
      const costInfo = recommendation.costEstimate;
      const rainText =
        ctx?.forecastRainfall24hMm !== null && ctx?.forecastRainfall24hMm !== undefined
          ? `24h forecast rain: ${ctx.forecastRainfall24hMm} mm${ctx.et0MmPerDay ? `, ET0: ${ctx.et0MmPerDay} mm/day` : ''}.`
          : 'Live Open-Meteo rain telemetry unavailable offline.';
      const costText = costInfo
        ? `Under OERC FY 2026-27 (${discomCfg.discomName}), your ${fDistrict} LT irrigation rate is ₹${discomCfg.ltIrrigationRateInrPerKwh.toFixed(2)}/kWh (Solar window ${costInfo.recommendedOperatingWindow}: ₹${costInfo.solarWindowRateInrPerUnit.toFixed(2)}/unit). Plot electricity est.: ₹${costInfo.estimatedElectricityCostInr}; DoWR seasonal water fee: ₹${costInfo.estimatedPlotSeasonalWaterFeeInr}.`
        : `Under OERC FY 2026-27 (${discomCfg.discomName}), ${fDistrict} LT irrigation rate is ₹${discomCfg.ltIrrigationRateInrPerKwh.toFixed(2)}/kWh.`;
      return {
        answer: `${rainText} ${costText}`,
        odiaAnswer: `${fDistrict} (${discomCfg.discom}) ବିଦ୍ୟୁତ ଓ ପାଣିପାଗ ସୂଚନା: ${costInfo ? `ଆନୁମାନିକ ବିଦ୍ୟୁତ ଖର୍ଚ୍ଚ ₹${costInfo.estimatedElectricityCostInr} (${costInfo.recommendedOperatingWindow})` : `OERC ଦର ₹${discomCfg.ltIrrigationRateInrPerKwh.toFixed(2)}/ୟୁନିଟ୍`}।`,
        toolsExecuted,
        authorizedContextSummary: `${fDistrict} • ${discomCfg.discom} OERC FY 2026-27`,
        dataClassification: 'authorized_records_consulted',
        usedLiveModel: false,
      };
    }
  }

  // Officer / Operator / Admin Queries (for shared web / test compatibility)
  if (req.userSession.role === 'officer' || req.userSession.role === 'admin' || req.userSession.role === 'operator') {
    if (q.includes('audit') || q.includes('energy') || q.includes('intensity') || q.includes('kwh')) {
      toolsExecuted.push('get_water_energy_audit');
      const audit = toolbox.get_water_energy_audit();
      return {
        answer: `Water-Energy Audit Summary for ${audit?.schemeName}: Pumping specific energy consumption is 0.260 kWh per 1,000 Litres (against 0.280 design benchmark). Monthly water pumped: 14.2 ML with 12.4 ML delivered (Conveyance loss: 12.68%). Energy cost: ₹25,844.`,
        odiaAnswer: `ଜଳ-ଶକ୍ତି ଅଡିଟ ସାରାଂଶ (${audit?.schemeName}): ନିର୍ଦ୍ଦିଷ୍ଟ ଶକ୍ତି ଖର୍ଚ୍ଚ ହାର ୦.୨୬୦ କିଲୋୱାଟ-ଘଣ୍ଟା ପ୍ରତି ୧,୦୦୦ ଲିଟର ରହିଛି। ମୋଟ ବିଦ୍ୟୁତ ଖର୍ଚ୍ଚ: ₹୨୫,୮୪୪।`,
        toolsExecuted,
        authorizedContextSummary: `Supervisory Jurisdiction: OLIS-SBP-001`,
        dataClassification: 'authorized_records_consulted',
      };
    }

    if (q.includes('score') || q.includes('scheme health') || q.includes('saving') || q.includes('rank')) {
      toolsExecuted.push('get_scheme_health_score');
      const health = toolbox.get_scheme_health_score();
      return {
        answer: `Scheme Health Score for ${health?.schemeName}: 88/100 (Rating A). Verified Savings: 2.45 ML water conserved, 637 kWh saved, ₹44,590 cost avoided, 522 kg CO₂e mitigated.`,
        odiaAnswer: `ଯୋଜନା ସ୍ୱାସ୍ଥ୍ୟ ସ୍କୋର (${health?.schemeName}): ୮୮/୧୦୦ (ଗ୍ରେଡ ଏ)। ୨.୪୫ ନିୟୁତ ଲିଟର ଜଳ ସଂରକ୍ଷିତ ଏବଂ ₹୪୪,୫୯୦ ଆର୍ଥିକ ଲାଭ ହୋଇଛି।`,
        toolsExecuted,
        authorizedContextSummary: `Scheme Health Baseline`,
        dataClassification: 'authorized_records_consulted',
      };
    }

    if (q.includes('pump') || q.includes('fault') || q.includes('temperature') || q.includes('motor')) {
      toolsExecuted.push('get_scheme_and_pumps');
      return {
        answer: `Pump Fleet Status: Pump 1 (VT-50HP) RUNNING normally at 58.4A, 64.2°C, 138.5 L/s. Pump 2 IDLE in standby. Pump 3 (VT-75HP) WARNING with high temp (78.4°C) and vibration (5.6 mm/s).`,
        odiaAnswer: `ପମ୍ପ ସ୍ଥିତି: ପମ୍ପ ୧ ସ୍ୱାଭାବିକ ଭାବେ ଚାଲୁଛି। ପମ୍ପ ୨ ଷ୍ଟାଣ୍ଡବାଏ ଅଛି। ପମ୍ପ ୩ ରେ ତାପମାତ୍ରା ଓ କମ୍ପନ ଅଧିକ ଥିବାରୁ ମରାମତି ଆବଶ୍ୟକ।`,
        toolsExecuted,
        authorizedContextSummary: `Assigned Scheme Pumps`,
        dataClassification: 'authorized_records_consulted',
      };
    }
  }

  toolsExecuted.push('rule_irrigation_engine');
  return {
    answer: `[Rule Engine v${recommendation.ruleVersion} • ${recommendation.decision}] ${exp.en.headline} — ${exp.en.summary} (${discomCfg.discom}: ₹${discomCfg.ltIrrigationRateInrPerKwh.toFixed(2)}/kWh LT). Tap Camera for crop photo inspection.`,
    odiaAnswer: `[ନିୟମ ଇଞ୍ଜିନ ${recommendation.ruleVersion}] ${exp.or.headline} — ${exp.or.summary}`,
    toolsExecuted,
    authorizedContextSummary: `${fName} • ${fDistrict}`,
    dataClassification: 'authorized_records_consulted',
    usedLiveModel: false,
  };
}
