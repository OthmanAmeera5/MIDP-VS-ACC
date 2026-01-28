
export interface ExcelData {
  fileName: string;
  headers: string[];
  rows: any[];
}

export enum ComparisonStatus {
  MATCH = 'MATCH',
  MISSING_IN_A = 'MISSING_IN_A',
  MISSING_IN_B = 'MISSING_IN_B',
  MISMATCH = 'MISMATCH'
}

export interface ComparisonResult {
  matches: any[];
  missingInB: any[];
  missingInA: any[];
  summary: {
    matchCount: number;
    missingInACount: number;
    missingInBCount: number;
    totalA: number;
    totalB: number;
  };
}

export interface AIAnalysis {
  observation: string;
  recommendations: string[];
  potentialCauses: string[];
}
