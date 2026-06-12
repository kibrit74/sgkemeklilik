const DISABILITY_ANALYSIS_TYPES = new Set([
  "Engelli emeklilik analizi",
  "Maluliyet değerlendirmesi",
  "SGK red itiraz ön analizi",
]);

const BORROWING_ANALYSIS_TYPES = new Set([
  "Normal emeklilik hesaplama",
  "Eksik prim tamamlama planı",
]);

export function shouldShowDisabilityLevel(serviceType) {
  return DISABILITY_ANALYSIS_TYPES.has(serviceType);
}

export function shouldShowBorrowingOptions(serviceType) {
  return BORROWING_ANALYSIS_TYPES.has(serviceType);
}

export function normalizeAnalysisFormForType(form) {
  const nextForm = { ...form };

  if (!shouldShowDisabilityLevel(nextForm.serviceType)) {
    nextForm.disabilityLevel = "";
  }

  if (!shouldShowBorrowingOptions(nextForm.serviceType)) {
    nextForm.armyDays = "";
    nextForm.priorArmy = false;
    nextForm.birthDays = "";
  }

  return nextForm;
}
