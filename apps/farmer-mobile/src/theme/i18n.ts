/**
 * JalSetu Farmer Mobile Internationalization (i18n) Engine
 * Strictly segregated: English OR Odia (Never mixed on the same screen)
 */

export type SupportedLanguage = 'en' | 'or';

export function getFormattedCurrentDate(lang: SupportedLanguage = 'en'): string {
  const now = new Date();
  if (lang === 'or') {
    const dayNamesOr = ['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'];
    const monthNamesOr = [
      'ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେଲ', 'ମେ', 'ଜୁନ',
      'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'
    ];
    const odiaNumerals = ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'];
    const dateStr = now.getDate().toString().split('').map((d) => odiaNumerals[parseInt(d, 10)] || d).join('');
    return `${dayNamesOr[now.getDay()]}, ${dateStr} ${monthNamesOr[now.getMonth()]}`;
  }
  const dayNamesEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const monthNamesEn = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return `${dayNamesEn[now.getDay()]}, ${monthNamesEn[now.getMonth()]} ${now.getDate()}`;
}

export function getTimeGreeting(lang: SupportedLanguage = 'en'): string {
  const hr = new Date().getHours();
  if (lang === 'or') {
    if (hr < 12) return 'ଶୁଭ ସକାଳ,';
    if (hr < 17) return 'ଶୁଭ ଅପରାହ୍ନ,';
    return 'ଶୁଭ ସନ୍ଧ୍ୟା,';
  }
  if (hr < 12) return 'Good morning,';
  if (hr < 17) return 'Good afternoon,';
  return 'Good evening,';
}

export const TRANSLATIONS = {
  en: {
    // Welcome
    welcomeHeroTitle: 'Optimize irrigation for farmers',
    welcomeHeroSubtitle: 'Smarter Water. Better Farming.',
    welcomeContinue: 'Continue →',
    welcomeHaveAccount: 'Have an account? Sign In',

    // Auth & OTP
    signInTitle: 'Welcome Back',
    signInSubtitle: 'Sign in with your registered Email or Farmer ID',
    identifierPlaceholder: 'Email or Farmer ID (e.g. JAL-OD-000001)',
    sendOtpBtn: 'Send Verification Code',
    otpSentTo: 'We sent a 6-digit code to',
    enterOtpTitle: 'Enter Verification Code',
    enterOtpSubtitle: 'Enter the 6-digit code sent to your email',
    verifyAndLoginBtn: 'Verify & Sign In',
    resendOtp: 'Resend Code',
    invalidOtp: 'Invalid code. Please check and try again.',
    dontHaveAccount: "Don't have an account? Sign Up",
    needHelp: 'Need help? Contact local irrigation officer',

    // Onboarding
    onboardingTitle: 'Farmer Registration',
    step1Title: 'Verify Email & Mobile',
    step2Title: 'Personal Details',
    step3Title: 'Farm Location',
    step4Title: 'Irrigation Scheme',
    step5Title: 'Crop Details',
    step6Title: 'Confirm & Generate ID',
    fullNameLabel: 'Full Name',
    fullNamePlaceholder: 'e.g. Ramesh Chandra Sahoo',
    mobileLabel: 'Mobile Number',
    mobilePlaceholder: 'e.g. 9876543210',
    emailLabel: 'Email Address (for official alerts & OTP)',
    emailPlaceholder: 'e.g. farmer@gmail.com',
    districtLabel: 'District',
    blockLabel: 'Block',
    gpLabel: 'Gram Panchayat',
    villageLabel: 'Village',
    farmAreaLabel: 'Total Cultivated Land (in Acres)',
    plotsCountLabel: 'Number of Plots',
    schemeLabel: 'Lift Irrigation Scheme',
    cropLabel: 'Primary Crop',
    sowingDateLabel: 'Sowing / Transplanting Date',
    completeOnboardingBtn: 'Complete Registration & Get ID',
    yourFarmerIdIs: 'Your Official Farmer ID:',

    // Tabs
    tabHome: 'Home',
    tabFields: 'Fields',
    tabWeather: 'Weather',
    tabUsage: 'Usage',
    tabMore: 'More',

    // Home Screen (Reference matching)
    greetingMorning: 'Good morning,',
    greetingAfternoon: 'Good afternoon,',
    greetingEvening: 'Good evening,',
    todayDate: 'Tuesday, August 21',
    humidityLevel: 'Humidity level',
    rainfallStat: 'Rainfall',
    windStat: 'Wind',
    tempStat: 'Temp',
    irrigateActionTitle: '+ Irrigate this evening',
    irrigateActionSubtitle: '12mm forecast, irrigation will pause automatically',
    soilMoistureTitle: 'Soil moisture',
    satelliteCanopyTitle: 'Canopy vigor index (Sentinel-2 proxy)',
    quickActionsTitle: 'Quick Actions',
    requestWater: 'Request Water',
    copilotAi: 'AI Copilot',
    schemeHealth: 'Scheme Health',
    pumpOperationalWindow: 'Next pump schedule window: 16:00 - 20:00 (TOD Off-Peak)',

    // Fields / Plots Screen
    fieldsTitle: 'My Fields & Plots',
    fieldsSubtitle: 'Geographic and crop calendar overview',
    totalArea: 'Total Area',
    registeredPlots: 'Registered Plots',
    soilType: 'Soil Type',
    plotBoundaries: 'Plot Boundaries & Outlets',
    cropCalendar: 'Crop Calendar',
    growthStage: 'Growth Stage',
    waterDemand: 'Water Demand',
    recommendedDepth: 'Recommended Depth',
    days: 'Days',
    acres: 'Acres',
    gpsCoordinates: 'GPS Coordinates',

    // Weather & Insights Screen
    weatherInsightsTitle: 'Weather & Satellite Radar',
    weatherSubtitle: 'Basin forecast and Sentinel-2 multi-spectral indicators',
    sevenDayForecast: '7-Day Basin Weather Forecast',
    satelliteTitle: 'Sentinel-2 Satellite Indices',
    cycloneAlert: 'Bay of Bengal Weather Alert',
    satelliteNotice: 'Satellite optical indices observe canopy vigor and surface wetness across lift schemes to minimize costly physical soil probes. Validated with select IoT field sensors.',
    canopyVigor: 'Canopy Vigor',
    waterIndex: 'Water Index',
    vegetation: 'Vegetation',
    confidenceScore: 'Data Confidence',

    // Irrigation & Usage Screen
    requestIrrigationTitle: 'Request Irrigation Water',
    requestSubtitle: 'Submit plot requirement for upcoming lift irrigation cycle',
    wateringDuration: 'Watering Duration (Hours)',
    estimatedVolume: 'Estimated Volume',
    litres: 'Litres',
    urgencyLevel: 'Urgency Level',
    routineUrgency: 'Routine',
    urgentUrgency: 'Urgent',
    criticalUrgency: 'Critical',
    fieldNotes: 'Field Observation Notes (Optional)',
    submitRequestBtn: 'Submit Request',
    requestHistory: 'Request History & Water Audit',
    approvedStatus: 'Approved',
    pendingStatus: 'Pending Verification',
    allocatedVolume: 'Allocated',
    requestSuccessBanner: 'Irrigation request transmitted to Assistant Executive Engineer!',

    // Notifications
    notificationsTitle: 'Notifications',
    notificationsEmptyTitle: 'No notifications yet',
    notificationsEmptyDesc: 'Account updates, irrigation approvals, and alerts appear here.',

    // Settings / More
    moreTitle: 'Settings & Account',
    languageSectionTitle: 'Language Selection',
    englishOption: 'English',
    odiaOption: 'ଓଡ଼ିଆ (Odia)',
    farmerIdLabel: 'Farmer ID',
    registeredSchemeLabel: 'Assigned Lift Scheme',
    connectedDistrictLabel: 'Jurisdiction',
    signOutBtn: 'Sign Out',
    versionInfo: 'SYNJAL - Smart Yield Network for Irrigation & Agriculture Logistics • v1.0.0',
  },

  or: {
    // Welcome
    welcomeHeroTitle: 'କୃଷକଙ୍କ ପାଇଁ ଜଳସେଚନ ଅପ୍ଟିମାଇଜ୍ କରନ୍ତୁ',
    welcomeHeroSubtitle: 'ସୁନିୟନ୍ତ୍ରିତ ଜଳ • ସମୃଦ୍ଧ ଚାଷୀ',
    welcomeContinue: 'ଆଗକୁ ବଢ଼ନ୍ତୁ →',
    welcomeHaveAccount: 'ଆକାଉଣ୍ଟ ଅଛି କି? ଲଗ୍ ଇନ୍ କରନ୍ତୁ',

    // Auth & OTP
    signInTitle: 'ସ୍ୱାଗତ',
    signInSubtitle: 'ଆପଣଙ୍କ ପଞ୍ଜୀକୃତ ଇମେଲ୍ କିମ୍ବା କୃଷକ ପରିଚୟପତ୍ର ଦ୍ୱାରା ଲଗ୍ ଇନ୍ କରନ୍ତୁ',
    identifierPlaceholder: 'ଇମେଲ୍ କିମ୍ବା କୃଷକ ID (ଯଥା: JAL-OD-000001)',
    sendOtpBtn: 'ଯାଞ୍ଚ କୋଡ୍ ପଠାନ୍ତୁ',
    otpSentTo: 'ଆମେ ୬-ଅଙ୍କ ବିଶିଷ୍ଟ କୋଡ୍ ପଠାଇଛୁ:',
    enterOtpTitle: 'ଯାଞ୍ଚ କୋଡ୍ ଦିଅନ୍ତୁ',
    enterOtpSubtitle: 'ଆପଣଙ୍କ ଇମେଲ୍ କୁ ପଠାଯାଇଥିବା ୬-ଅଙ୍କ ବିଶିଷ୍ଟ OTP ଦାଖଲ କରନ୍ତୁ',
    verifyAndLoginBtn: 'ଯାଞ୍ଚ କରି ଲଗ୍ ଇନ୍ କରନ୍ତୁ',
    resendOtp: 'କୋଡ୍ ପୁନର୍ବାର ପଠାନ୍ତୁ',
    invalidOtp: 'ଅବୈଧ କୋଡ୍। ଦୟାକରି ଯାଞ୍ଚ କରି ପୁନଃ ଚେଷ୍ଟା କରନ୍ତୁ।',
    dontHaveAccount: 'ନୂତନ କୃଷକ କି? ପଞ୍ଜୀକରଣ କରନ୍ତୁ',
    needHelp: 'ସହାୟତା ଦରକାର କି? ଜଳସେଚନ ଅଧିକାରୀଙ୍କ ସହିତ ଯୋଗାଯୋଗ କରନ୍ତୁ',

    // Onboarding
    onboardingTitle: 'କୃଷକ ପଞ୍ଜୀକରଣ',
    step1Title: 'ଇମେଲ୍ ଏବଂ ମୋବାଇଲ୍ ଯାଞ୍ଚ',
    step2Title: 'ବ୍ୟକ୍ତିଗତ ବିବରଣୀ',
    step3Title: 'ଜମିର ଅବସ୍ଥିତି',
    step4Title: 'ଉଠା ଜଳସେଚନ ଯୋଜନା',
    step5Title: 'ଫସଲ ବିବରଣୀ',
    step6Title: 'ନିଶ୍ଚିତ କରି ID ପାଆନ୍ତୁ',
    fullNameLabel: 'ସମ୍ପୂର୍ଣ୍ଣ ନାମ',
    fullNamePlaceholder: 'ଯଥା: ରମେଶ ଚନ୍ଦ୍ର ସାହୁ',
    mobileLabel: 'ମୋବାଇଲ୍ ନମ୍ବର',
    mobilePlaceholder: 'ଯଥା: 9876543210',
    emailLabel: 'ଇମେଲ୍ ଠିକଣା (ସୂଚନା ଏବଂ OTP ପାଇଁ)',
    emailPlaceholder: 'ଯଥା: farmer@gmail.com',
    districtLabel: 'ଜିଲ୍ଲା',
    blockLabel: 'ବ୍ଲକ',
    gpLabel: 'ଗ୍ରାମ ପଞ୍ଚାୟତ',
    villageLabel: 'ଗ୍ରାମ',
    farmAreaLabel: 'ମୋଟ ଚାଷ ଜମି (ଏକରରେ)',
    plotsCountLabel: 'ପ୍ଲଟ୍ ସଂଖ୍ୟା',
    schemeLabel: 'ଉଠା ଜଳସେଚନ ପ୍ରକଳ୍ପ',
    cropLabel: 'ମୁଖ୍ୟ ଫସଲ',
    sowingDateLabel: 'ବୁଣା / ରୁଆ ତାରିଖ',
    completeOnboardingBtn: 'ପଞ୍ଜୀକରଣ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ',
    yourFarmerIdIs: 'ଆପଣଙ୍କ ସରକାରୀ କୃଷକ ପରିଚୟପତ୍ର (ID):',

    // Tabs
    tabHome: 'ମୁଖ୍ୟ',
    tabFields: 'ଜମି',
    tabWeather: 'ପାଣିପାଗ',
    tabUsage: 'ବ୍ୟବହାର',
    tabMore: 'ଅଧିକ',

    // Home Screen
    greetingMorning: 'ଶୁଭ ସକାଳ,',
    greetingAfternoon: 'ଶୁଭ ଅପରାହ୍ନ,',
    greetingEvening: 'ଶୁଭ ସନ୍ଧ୍ୟା,',
    todayDate: 'ମଙ୍ଗଳବାର, ୨୧ ଅଗଷ୍ଟ',
    humidityLevel: 'ଆର୍ଦ୍ରତା ସ୍ତର',
    rainfallStat: 'ବର୍ଷା',
    windStat: 'ପବନ',
    tempStat: 'ତାପମାତ୍ରା',
    irrigateActionTitle: '+ ଆଜି ସନ୍ଧ୍ୟାରେ ଜଳସେଚନ କରନ୍ତୁ',
    irrigateActionSubtitle: '୧୨ ମିମି ବର୍ଷା ସମ୍ଭାବନା, ଜଳସେଚନ ସ୍ୱତଃ ବନ୍ଦ ରହିବ',
    soilMoistureTitle: 'ମାଟିର ଆର୍ଦ୍ରତା',
    satelliteCanopyTitle: 'ଉପଗ୍ରହ କାନୋପି ସୂଚକାଙ୍କ (Sentinel-2)',
    quickActionsTitle: 'ମୁଖ୍ୟ କାର୍ଯ୍ୟ',
    requestWater: 'ପାଣି ଆବେଦନ',
    copilotAi: 'AI ସହାୟକ',
    schemeHealth: 'ଯୋଜନାର ସ୍ଥିତି',
    pumpOperationalWindow: 'ପରବର୍ତ୍ତୀ ପମ୍ପ ସମୟ: ଅପରାହ୍ନ ୪:୦୦ - ରାତି ୮:୦୦',

    // Fields / Plots Screen
    fieldsTitle: 'ମୋର କ୍ଷେତ ଏବଂ ପ୍ଲଟ୍',
    fieldsSubtitle: 'ଭୌଗୋଳିକ ଅବସ୍ଥିତି ଏବଂ ଫସଲ କ୍ୟାଲେଣ୍ଡର ସୂଚନା',
    totalArea: 'ମୋଟ କ୍ଷେତ୍ରଫଳ',
    registeredPlots: 'ପଞ୍ଜୀକୃତ ପ୍ଲଟ୍',
    soilType: 'ମାଟିର ପ୍ରକାର',
    plotBoundaries: 'ପ୍ଲଟ୍ ସୀମା ଓ ନିଷ୍କାସନ',
    cropCalendar: 'ଫସଲ କ୍ୟାଲେଣ୍ଡର',
    growthStage: 'ବୃଦ୍ଧି ଅବସ୍ଥା',
    waterDemand: 'ଜଳ ଆବଶ୍ୟକତା',
    recommendedDepth: 'ସୁପାରିଶ ଗଭୀରତା',
    days: 'ଦିନ',
    acres: 'ଏକର',
    gpsCoordinates: 'GPS ସ୍ଥାନାଙ୍କ',

    // Weather & Insights Screen
    weatherInsightsTitle: 'ପାଣିପାଗ ଓ ଉପଗ୍ରହ ସର୍ବେକ୍ଷଣ',
    weatherSubtitle: '୭-ଦିନିଆ ପୂର୍ବାନୁମାନ ଏବଂ Sentinel-2 ଉପଗ୍ରହ ସୂଚକାଙ୍କ',
    sevenDayForecast: '୭-ଦିନିଆ ଅବବାହିକା ପୂର୍ବାନୁମାନ',
    satelliteTitle: 'Sentinel-2 ଉପଗ୍ରହ ବିଶ୍ଳେଷଣ',
    cycloneAlert: 'ବଙ୍ଗୋପସାଗର ପାଣିପାଗ ସତର୍କତା',
    satelliteNotice: 'ଉପଗ୍ରହ ସର୍ବେକ୍ଷଣ ସମସ୍ତ କ୍ଷେତ୍ରର ସବୁଜିମା ଓ ଆର୍ଦ୍ରତା ନିରୀକ୍ଷଣ କରେ, ଯାହା ମୂଲ୍ୟବାନ ସେନ୍ସର ଉପରେ ନିର୍ଭରତା କମାଏ। ନିର୍ଦ୍ଦିଷ୍ଟ କ୍ଷେତ୍ରରେ ସେନ୍ସର ଦ୍ୱାରା ଯାଞ୍ଚ ହୁଏ।',
    canopyVigor: 'କାନୋପି ଶକ୍ତି',
    waterIndex: 'ଜଳ ସୂଚକାଙ୍କ',
    vegetation: 'ଉଦ୍ଭିଦ ସୂଚକାଙ୍କ',
    confidenceScore: 'ତଥ୍ୟ ବିଶ୍ୱସନୀୟତା',

    // Irrigation & Usage Screen
    requestIrrigationTitle: 'ଜଳସେଚନ ଜଳ ଆବେଦନ',
    requestSubtitle: 'ଆଗାମୀ ଉଠା ଜଳସେଚନ ଚକ୍ର ପାଇଁ ପ୍ଲଟ୍ ଆବଶ୍ୟକତା ଦାଖଲ କରନ୍ତୁ',
    wateringDuration: 'ଜଳସେଚନ ସମୟ (ଘଣ୍ଟା)',
    estimatedVolume: 'ଆନୁମାନିକ ଜଳ ପରିମାଣ',
    litres: 'ଲିଟର',
    urgencyLevel: 'ଜରୁରୀ ସ୍ଥିତି',
    routineUrgency: 'ନିୟମିତ',
    urgentUrgency: 'ଜରୁରୀ',
    criticalUrgency: 'ଅତ୍ୟନ୍ତ ଜରୁରୀ',
    fieldNotes: 'କ୍ଷେତ ବିବରଣୀ (ଐଚ୍ଛିକ)',
    submitRequestBtn: 'ଆବେଦନ ଦାଖଲ କରନ୍ତୁ',
    requestHistory: 'ଆବେଦନ ଇତିହାସ ଏବଂ ଜଳ ଅଡିଟ୍',
    approvedStatus: 'ଅନୁମୋଦିତ',
    pendingStatus: 'ଯାଞ୍ଚ ଅପେକ୍ଷାରେ',
    allocatedVolume: 'ବଣ୍ଟିତ',
    requestSuccessBanner: 'ଜଳସେଚନ ଆବେଦନ ସହକାରୀ ନିର୍ବାହୀ ଯନ୍ତ୍ରୀଙ୍କ ନିକଟକୁ ପଠାଗଲା!',

    // Notifications
    notificationsTitle: 'ବାର୍ତ୍ତାଗୁଡ଼ିକ',
    notificationsEmptyTitle: 'କୌଣସି ନୂଆ ସୂଚନା ନାହିଁ',
    notificationsEmptyDesc: 'ଆକାଉଣ୍ଟ ଅପଡେଟ୍, ଜଳସେଚନ ଅନୁମୋଦନ ଏବଂ ସତର୍କତା ଏଠାରେ ଦେଖାଯିବ।',

    // Settings / More
    moreTitle: 'ସେଟିଂସ୍ ଏବଂ ବିବରଣୀ',
    languageSectionTitle: 'ଭାଷା ଚୟନ',
    englishOption: 'English (ଇଂରାଜୀ)',
    odiaOption: 'ଓଡ଼ିଆ',
    farmerIdLabel: 'କୃଷକ ID',
    registeredSchemeLabel: 'ଯୋଜନାର ନାମ',
    connectedDistrictLabel: 'ଜିଲ୍ଲା କାର୍ଯ୍ୟାଳୟ',
    signOutBtn: 'ଲଗ୍ ଆଉଟ୍ କରନ୍ତୁ',
    versionInfo: 'SYNJAL (ସିନ୍‌ଜଳ) - ସ୍ମାର୍ଟ ଉଠା ଜଳସେଚନ ନେଟୱର୍କ • ସଂସ୍କରଣ ୧.୦.୦',
  },
};
