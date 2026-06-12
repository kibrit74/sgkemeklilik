const REQUIREMENTS = {
  mild: {
    label: "Hafif engellilik derecesi",
    requiredPremiumDays: 4100,
    requiredInsuranceYears: 18,
  },
  moderate: {
    label: "Orta engellilik derecesi",
    requiredPremiumDays: 3700,
    requiredInsuranceYears: 16,
  },
  severe: {
    label: "Ağır engellilik derecesi",
    requiredPremiumDays: 3700,
    requiredInsuranceYears: 15,
  },
};

export function getDisabilityRequirements(disabilityLevel) {
  return REQUIREMENTS[disabilityLevel] ?? REQUIREMENTS.mild;
}

export function getFullInsuranceYears(insuranceStartDate, today = new Date()) {
  const start = new Date(`${insuranceStartDate}T00:00:00.000Z`);
  const current = new Date(today);
  let years = current.getUTCFullYear() - start.getUTCFullYear();
  const anniversary = new Date(Date.UTC(current.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));

  if (current < anniversary) {
    years -= 1;
  }

  return Math.max(0, years);
}

export function calculateRetirementReadiness({
  insuranceStartDate,
  premiumDays,
  disabilityLevel,
  today = new Date().toISOString().slice(0, 10),
}) {
  const requirements = getDisabilityRequirements(disabilityLevel);
  const currentInsuranceYears = getFullInsuranceYears(insuranceStartDate, today);
  const missingPremiumDays = Math.max(0, requirements.requiredPremiumDays - Number(premiumDays || 0));
  const missingInsuranceYears = Math.max(0, requirements.requiredInsuranceYears - currentInsuranceYears);
  const canApply = missingPremiumDays === 0 && missingInsuranceYears === 0;

  return {
    ...requirements,
    currentInsuranceYears,
    currentPremiumDays: Number(premiumDays || 0),
    missingPremiumDays,
    missingInsuranceYears,
    status: canApply ? "BAŞVURULUR" : "HENÜZ BAŞVURULAMAZ",
    summary: canApply
      ? "Prim gününüz ve sigortalılık süreniz ön başvuru eşiğini karşılıyor."
      : "Başvuru için bazı şartları tamamlamanız gerekiyor.",
  };
}

// 4A (SSK) EYT Kademeli Prim Gün Sayısı Hesaplama Tablosu (506 Geçici 81)
function getEyt4APremiumDays(gender, startDateStr) {
  const date = new Date(`${startDateStr}T00:00:00.000Z`);
  
  if (gender === "Kadin") {
    if (date <= new Date("1984-05-23T00:00:00.000Z")) return 5000;
    if (date <= new Date("1985-05-23T00:00:00.000Z")) return 5075;
    if (date <= new Date("1986-05-23T00:00:00.000Z")) return 5150;
    if (date <= new Date("1987-05-23T00:00:00.000Z")) return 5225;
    if (date <= new Date("1988-05-23T00:00:00.000Z")) return 5300;
    if (date <= new Date("1989-05-23T00:00:00.000Z")) return 5375;
    if (date <= new Date("1990-05-23T00:00:00.000Z")) return 5450;
    if (date <= new Date("1991-05-23T00:00:00.000Z")) return 5525;
    if (date <= new Date("1992-05-23T00:00:00.000Z")) return 5600;
    if (date <= new Date("1993-05-23T00:00:00.000Z")) return 5675;
    if (date <= new Date("1994-05-23T00:00:00.000Z")) return 5750;
    if (date <= new Date("1995-05-23T00:00:00.000Z")) return 5825;
    if (date <= new Date("1997-05-23T00:00:00.000Z")) return 5900;
    return 5975; // 24.05.1997 - 08.09.1999
  } else { // Erkek
    if (date <= new Date("1980-11-23T00:00:00.000Z")) return 5000;
    if (date <= new Date("1982-05-23T00:00:00.000Z")) return 5075;
    if (date <= new Date("1983-11-23T00:00:00.000Z")) return 5150;
    if (date <= new Date("1985-05-23T00:00:00.000Z")) return 5225;
    if (date <= new Date("1986-11-23T00:00:00.000Z")) return 5300;
    if (date <= new Date("1988-05-23T00:00:00.000Z")) return 5375;
    if (date <= new Date("1989-11-23T00:00:00.000Z")) return 5450;
    if (date <= new Date("1991-05-23T00:00:00.000Z")) return 5525;
    if (date <= new Date("1992-11-23T00:00:00.000Z")) return 5600;
    if (date <= new Date("1994-05-23T00:00:00.000Z")) return 5675;
    if (date <= new Date("1995-11-23T00:00:00.000Z")) return 5750;
    if (date <= new Date("1997-05-23T00:00:00.000Z")) return 5825;
    if (date <= new Date("1998-11-23T00:00:00.000Z")) return 5900;
    return 5975; // 24.11.1998 - 08.09.1999
  }
}

// 5510 Sayılı Kanun Kademeli Yaş Sınırı Hesaplama (Doldurulan Yıla Göre)
function getPost2008AgeLimit(gender, completionYear) {
  if (completionYear <= 2035) return { Kadin: 58, Erkek: 60 }[gender];
  if (completionYear <= 2037) return { Kadin: 59, Erkek: 61 }[gender];
  if (completionYear <= 2039) return { Kadin: 60, Erkek: 62 }[gender];
  if (completionYear <= 2041) return { Kadin: 61, Erkek: 63 }[gender];
  if (completionYear <= 2043) return { Kadin: 62, Erkek: 64 }[gender];
  if (completionYear <= 2045) return { Kadin: 63, Erkek: 65 }[gender];
  if (completionYear <= 2047) return { Kadin: 64, Erkek: 65 }[gender];
  return 65; // 2048 ve sonrası
}

export function calculateNormalRetirement({
  gender, // "Kadin" | "Erkek"
  birthDate, // YYYY-MM-DD
  insuranceStartDate, // YYYY-MM-DD
  premiumDays, // number
  insuranceType, // "4A" | "4B" | "4C"
  armyDays = 0, // askerlik borçlanması (gün)
  priorArmy = false, // askerlik başlangıçtan önce mi
  birthDays = 0, // doğum borçlanması (gün)
  today = new Date().toISOString().slice(0, 10),
}) {
  // 1. Borçlanmaları Uygula
  let adjustedStartDateStr = insuranceStartDate;
  let totalPremium = Number(premiumDays || 0) + Number(birthDays || 0) + Number(armyDays || 0);

  if (priorArmy && Number(armyDays) > 0) {
    const originalStart = new Date(`${insuranceStartDate}T00:00:00.000Z`);
    originalStart.setUTCDate(originalStart.getUTCDate() - Number(armyDays));
    adjustedStartDateStr = originalStart.toISOString().slice(0, 10);
  }

  const start = new Date(`${adjustedStartDateStr}T00:00:00.000Z`);
  const birth = new Date(`${birthDate}T00:00:00.000Z`);
  const todayDate = new Date(`${today}T00:00:00.000Z`);

  // 18 Yaş Kuralı: Sigortalılık süresi 18 yaşın dolduğu gün başlar
  const eighteenthBirthday = new Date(birth);
  eighteenthBirthday.setUTCFullYear(eighteenthBirthday.getUTCFullYear() + 18);
  const sigortalilikStart = start < eighteenthBirthday ? eighteenthBirthday : start;

  const currentInsuranceYears = getFullInsuranceYears(sigortalilikStart.toISOString().slice(0, 10), today);
  const currentAge = getFullInsuranceYears(birthDate, today);

  // Kriter Limitleri Tanımlama
  let requiredPremium = 0;
  let requiredInsuranceYears = gender === "Kadin" ? 20 : 25;
  let requiredAge = 0;
  let eytEligible = false;

  const eytThreshold = new Date("1999-09-08T00:00:00.000Z");
  const reformThreshold = new Date("2008-04-30T00:00:00.000Z");

  // Yasal Şartların Belirlenmesi
  if (start <= eytThreshold) {
    // --- 1. GRUP: 8 Eylül 1999 ve Öncesi (EYT Kapsamı) ---
    eytEligible = true;
    requiredAge = 0; // EYT ile yaş sınırı kalktı

    if (insuranceType === "4A") {
      requiredPremium = getEyt4APremiumDays(gender, adjustedStartDateStr);
    } else { // 4B veya 4C
      requiredPremium = gender === "Kadin" ? 7200 : 9000;
    }
  } else if (start <= reformThreshold) {
    // --- 2. GRUP: 9 Eylül 1999 - 30 Nisan 2008 Arası ---
    requiredAge = gender === "Kadin" ? 58 : 60;

    if (insuranceType === "4A") {
      requiredPremium = 7000;
      requiredInsuranceYears = 0; // Bu dönemde 4A için sadece yaş ve prim yeterlidir
    } else { // 4B veya 4C
      requiredPremium = 9000;
    }
  } else {
    // --- 3. GRUP: 1 Mayıs 2008 Sonrası ---
    const baseRequiredPremium = insuranceType === "4A" ? 7200 : 9000;
    requiredPremium = baseRequiredPremium;
    requiredInsuranceYears = 0;

    // Yaş 7200/9000 prim gününün tamamlanacağı tarihe göre kademeli hesaplanır.
    const missingDaysForBase = Math.max(0, baseRequiredPremium - totalPremium);
    const estimatedCompletionDate = new Date(todayDate);
    estimatedCompletionDate.setUTCDate(estimatedCompletionDate.getUTCDate() + missingDaysForBase);
    
    requiredAge = getPost2008AgeLimit(gender, estimatedCompletionDate.getUTCFullYear());
  }

  // Kısmi Emeklilik Alternatifi
  let kismiRequiredPremium = 3600;
  let kismiRequiredAge = 0;
  let kismiRequiredYears = 15;

  if (start <= eytThreshold) {
    kismiRequiredPremium = 3600;
    kismiRequiredYears = 15;
    kismiRequiredAge = gender === "Kadin" ? 58 : 60;
  } else if (start <= reformThreshold) {
    kismiRequiredPremium = 4500;
    kismiRequiredYears = 25;
    kismiRequiredAge = gender === "Kadin" ? 58 : 60;
  } else { // 2008 sonrası
    kismiRequiredPremium = 5400;
    kismiRequiredYears = 15;
    kismiRequiredAge = gender === "Kadin" ? 61 : 63;
  }

  // Eksiklerin Hesaplanması (Normal Emeklilik)
  const missingPremium = Math.max(0, requiredPremium - totalPremium);
  const missingYears = requiredInsuranceYears > 0 ? Math.max(0, requiredInsuranceYears - currentInsuranceYears) : 0;
  const missingAge = Math.max(0, requiredAge - currentAge);

  const canApplyNormal = missingPremium === 0 && missingYears === 0 && missingAge === 0;

  // Emeklilik Tarihi Tahmini (Normal)
  let normalRetirementDate = new Date(todayDate);
  let delayDays = 0;

  // Sigortalılık Süresi için Kalan Gün
  let yearsDelayDays = 0;
  if (requiredInsuranceYears > 0 && currentInsuranceYears < requiredInsuranceYears) {
    const targetSigStart = new Date(sigortalilikStart);
    targetSigStart.setUTCFullYear(targetSigStart.getUTCFullYear() + requiredInsuranceYears);
    yearsDelayDays = Math.ceil((targetSigStart - todayDate) / (24 * 60 * 60 * 1000));
  }

  // Yaş Şartı için Kalan Gün
  let ageDelayDays = 0;
  if (requiredAge > 0 && currentAge < requiredAge) {
    const targetBirth = new Date(birth);
    targetBirth.setUTCFullYear(targetBirth.getUTCFullYear() + requiredAge);
    ageDelayDays = Math.ceil((targetBirth - todayDate) / (24 * 60 * 60 * 1000));
  }

  // Prim için Kalan Gün
  const premiumDelayDays = missingPremium;

  delayDays = Math.max(0, yearsDelayDays, ageDelayDays, premiumDelayDays);
  normalRetirementDate.setUTCDate(normalRetirementDate.getUTCDate() + delayDays);

  const normalDateStr = normalRetirementDate.toISOString().slice(0, 10);

  // Kısmi Emeklilik Hesabı
  const kismiMissingPremium = Math.max(0, kismiRequiredPremium - totalPremium);
  const kismiMissingYears = Math.max(0, kismiRequiredYears - currentInsuranceYears);
  const kismiMissingAge = Math.max(0, kismiRequiredAge - currentAge);
  
  const canApplyKismi = kismiMissingPremium === 0 && kismiMissingYears === 0 && kismiMissingAge === 0;

  let kismiRetirementDate = new Date(todayDate);
  let kismiYearsDelay = 0;
  if (currentInsuranceYears < kismiRequiredYears) {
    const targetSig = new Date(sigortalilikStart);
    targetSig.setUTCFullYear(targetSig.getUTCFullYear() + kismiRequiredYears);
    kismiYearsDelay = Math.ceil((targetSig - todayDate) / (24 * 60 * 60 * 1000));
  }

  let kismiAgeDelay = 0;
  if (currentAge < kismiRequiredAge) {
    const targetBirth = new Date(birth);
    targetBirth.setUTCFullYear(targetBirth.getUTCFullYear() + kismiRequiredAge);
    kismiAgeDelay = Math.ceil((targetBirth - todayDate) / (24 * 60 * 60 * 1000));
  }

  const kismiDelay = Math.max(0, kismiYearsDelay, kismiAgeDelay, kismiMissingPremium);
  kismiRetirementDate.setUTCDate(kismiRetirementDate.getUTCDate() + kismiDelay);
  const kismiDateStr = kismiRetirementDate.toISOString().slice(0, 10);

  // Genel Özet Metni
  let summary = "";
  if (canApplyNormal) {
    summary = `Normal emeklilik şartlarını (Yaş: ${requiredAge > 0 ? requiredAge : "Aranmıyor"}, Prim: ${requiredPremium} gün, Süre: ${requiredInsuranceYears > 0 ? requiredInsuranceYears : "Aranmıyor"} yıl) tamamladınız. Hemen başvuru yapabilirsiniz!`;
  } else {
    summary = `Normal emeklilik için kalan prim: ${missingPremium} gün, kalan süre: ${missingYears} yıl${requiredAge > 0 ? `, kalan yaş: ${missingAge}` : ""}. Tahmini emeklilik tarihiniz: ${normalDateStr.split("-").reverse().join(".")}`;
  }

  return {
    eytEligible,
    adjustedStartDate: adjustedStartDateStr,
    totalPremium,
    currentAge,
    currentInsuranceYears,
    // Normal Şartlar
    requiredPremium,
    requiredInsuranceYears,
    requiredAge,
    missingPremium,
    missingYears,
    missingAge,
    canApplyNormal,
    retirementDate: normalDateStr,
    // Kısmi Şartlar
    kismiRequiredPremium,
    kismiRequiredYears,
    kismiRequiredAge,
    kismiMissingPremium,
    kismiMissingYears,
    kismiMissingAge,
    canApplyKismi,
    kismiRetirementDate: kismiDateStr,
    
    summary,
  };
}

