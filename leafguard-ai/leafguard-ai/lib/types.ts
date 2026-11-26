export type LeafStatus = "healthy" | "infected" | "unknown";
export type Severity = "none" | "low" | "moderate" | "high" | "severe" | "unknown";

export interface AnalysisResult {
  isPlantLeaf: boolean;
  identifiable: boolean;
  plantName: string;
  diseaseName: string;
  status: LeafStatus;
  confidence: number; // 0-100
  severity: Severity;
  severityScore: number; // 0-100
  description: string;
  symptoms: string[];
  causes: string[];
  treatment: string[];
  prevention: string[];
  notes: string;
}

export interface HistoryRecord {
  id: string;
  createdAt: string;
  fileName: string;
  thumbnail: string; // small JPEG data URL
  result: AnalysisResult;
}

export type DiseaseCategory = "Fungal" | "Oomycete" | "Bacterial" | "Viral";

export interface DiseaseEntry {
  id: string;
  name: string;
  pathogen: string;
  category: DiseaseCategory;
  plants: string[];
  severity: Exclude<Severity, "none" | "unknown">;
  summary: string;
  symptoms: string[];
  causes: string[];
  treatment: string[];
  prevention: string[];
}
