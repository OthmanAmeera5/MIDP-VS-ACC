
import * as XLSX from 'xlsx';
import { ExcelData } from '../types';

export const parseExcelFile = async (file: File): Promise<ExcelData> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

        if (jsonData.length === 0) {
          throw new Error('File is empty');
        }

        // Get headers from first row, or use Column A, B, C... if empty
        const rawHeaders = jsonData[0];
        const headers = rawHeaders.map((h, index) => {
          const val = String(h || '').trim();
          if (!val) return `Column ${String.fromCharCode(65 + index)}`; // A, B, C...
          return val;
        });

        const rows = jsonData.slice(1).map(row => {
          const rowObj: any = {};
          headers.forEach((header, index) => {
            rowObj[header] = row[index];
          });
          return rowObj;
        });

        resolve({
          fileName: file.name,
          headers,
          rows
        });
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};

export const compareData = (
  midp: ExcelData,
  acc: ExcelData,
  keyColumns: string[]
): any => {
  const rowsMIDP = midp.rows;
  const rowsACC = acc.rows;

  const createKey = (row: any) => keyColumns.map(col => String(row[col] || '').trim().toLowerCase()).join('|');

  const mapMIDP = new Map(rowsMIDP.map(row => [createKey(row), row]));
  const mapACC = new Map(rowsACC.map(row => [createKey(row), row]));

  const matches: any[] = [];
  const missingInACC: any[] = [];
  const extraInACC: any[] = [];

  // Check MIDP rows
  rowsMIDP.forEach(row => {
    const key = createKey(row);
    if (mapACC.has(key)) {
      matches.push({ ...row, _status: 'Compliant', _statusColor: 'text-green-600 bg-green-50' });
    } else {
      missingInACC.push({ ...row, _status: 'Missing in ACC', _statusColor: 'text-red-600 bg-red-50' });
    }
  });

  // Check ACC rows for extras
  rowsACC.forEach(row => {
    const key = createKey(row);
    if (!mapMIDP.has(key)) {
      extraInACC.push({ ...row, _status: 'Not in MIDP', _statusColor: 'text-amber-600 bg-amber-50' });
    }
  });

  return {
    matches,
    missingInB: missingInACC,
    missingInA: extraInACC,
    summary: {
      matchCount: matches.length,
      missingInACount: extraInACC.length, // Missing in MIDP (Extra in ACC)
      missingInBCount: missingInACC.length, // Missing in ACC
      totalA: rowsMIDP.length,
      totalB: rowsACC.length,
    }
  };
};
