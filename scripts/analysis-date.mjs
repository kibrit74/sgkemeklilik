import { getCurrentAnalysisDate } from "../server/services/analysisDate.js";

const analysisDate = getCurrentAnalysisDate();

console.log(JSON.stringify(analysisDate, null, 2));
