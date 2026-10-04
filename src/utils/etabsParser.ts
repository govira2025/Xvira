import * as XLSX from 'xlsx';
import { EtabsLoadRow, CriticalLoadsSummary } from '../types';

/**
 * Converts Persian/Arabic numerals to standard ASCII numerals
 * and parses numerical string into a float safely.
 */
export function sanitizeNumber(val: any): number {
  if (typeof val === 'number') {
    return isNaN(val) ? 0 : val;
  }
  if (!val) return 0;

  let str = String(val).trim();

  // Convert Persian/Arabic digits
  str = str.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776));
  str = str.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));

  // Handle parentheses for negative numbers e.g. (150.2) -> -150.2
  if (str.startsWith('(') && str.endsWith(')')) {
    str = '-' + str.substring(1, str.length - 1);
  }

  // Replace unicode minus
  str = str.replace(/−/g, '-');

  // Remove commas used as thousand separators (e.g., 1,250.00 -> 1250.00)
  // But if it's european notation with comma as decimal like 12,50 and no period:
  if (str.includes(',') && !str.includes('.')) {
    const parts = str.split(',');
    if (parts.length === 2 && parts[1].length <= 3) {
      str = str.replace(',', '.');
    } else {
      str = str.replace(/,/g, '');
    }
  } else {
    str = str.replace(/,/g, '');
  }

  // Strip non-numeric characters except leading - and decimal .
  const cleaned = str.replace(/[^\d.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * Normalize header text to identify column types reliably
 */
function normalizeHeader(header: string): string {
  if (!header) return '';
  const h = header.trim().toLowerCase().replace(/[\s_()\[\]\/\.-]/g, '');
  return h;
}

/**
 * Identify column indices from raw header row
 */
export function identifyColumns(headers: string[]): {
  comboIdx: number;
  stationIdx: number;
  pIdx: number;
  v2Idx: number;
  m3Idx: number;
  storyIdx: number;
  beamIdx: number;
} {
  let comboIdx = -1;
  let stationIdx = -1;
  let pIdx = -1;
  let v2Idx = -1;
  let m3Idx = -1;
  let storyIdx = -1;
  let beamIdx = -1;

  headers.forEach((h, idx) => {
    const original = (h || '').trim();
    const raw = original.toLowerCase();
    const norm = normalizeHeader(original);

    // Load Combo / Case
    if (
      comboIdx === -1 &&
      (norm.includes('combo') ||
        norm.includes('loadcase') ||
        norm.includes('outputcase') ||
        norm.includes('loadcomb') ||
        norm.includes('case') ||
        raw.includes('ترکیب') ||
        raw.includes('بار') ||
        norm === 'name')
    ) {
      comboIdx = idx;
    }

    // Station / Distance
    if (
      stationIdx === -1 &&
      (norm.includes('station') ||
        norm.includes('dist') ||
        norm.includes('location') ||
        raw.includes('ایستگاه') ||
        raw.includes('موقعیت') ||
        norm === 'x')
    ) {
      stationIdx = idx;
    }

    // Axial Force (P)
    if (
      pIdx === -1 &&
      (norm === 'p' ||
        norm === 'pkn' ||
        norm === 'axial' ||
        norm === 'axialp' ||
        norm === 'axialforce' ||
        norm.startsWith('pkn') ||
        norm.startsWith('axial') ||
        raw.includes('محوری') ||
        raw.includes('نیروی محوری'))
    ) {
      pIdx = idx;
    }

    // Shear Force (V2 / V)
    if (
      v2Idx === -1 &&
      (norm === 'v2' ||
        norm === 'v2kn' ||
        norm === 'shear' ||
        norm === 'v' ||
        norm === 'vkn' ||
        norm.startsWith('v2') ||
        raw.includes('برش') ||
        raw.includes('نیروی برشی'))
    ) {
      v2Idx = idx;
    }

    // Major Moment (M3 / M)
    if (
      m3Idx === -1 &&
      (norm === 'm3' ||
        norm === 'm3knm' ||
        norm === 'moment' ||
        norm === 'm' ||
        norm === 'mknm' ||
        norm.startsWith('m3') ||
        raw.includes('لنگر') ||
        raw.includes('خمشی'))
    ) {
      m3Idx = idx;
    }

    // Story
    if (storyIdx === -1 && (norm.includes('story') || raw.includes('طبقه'))) {
      storyIdx = idx;
    }

    // Beam / Frame
    if (
      beamIdx === -1 &&
      (norm.includes('beam') || norm.includes('frame') || raw.includes('تیر') || raw.includes('المان'))
    ) {
      beamIdx = idx;
    }
  });

  // Fallbacks if not detected by header name (common standard order: Combo, Station, P, V2, M3)
  if (comboIdx === -1 && headers.length >= 1) comboIdx = 0;
  if (stationIdx === -1 && headers.length >= 2) stationIdx = 1;
  if (pIdx === -1 && headers.length >= 3) pIdx = 2;
  if (v2Idx === -1 && headers.length >= 4) v2Idx = 3;
  if (m3Idx === -1 && headers.length >= 5) m3Idx = 4;

  return { comboIdx, stationIdx, pIdx, v2Idx, m3Idx, storyIdx, beamIdx };
}

/**
 * Parse raw 2D array of rows (from clipboard or sheet) into EtabsLoadRow[]
 */
export function parseMatrixToLoadRows(matrix: any[][]): EtabsLoadRow[] {
  if (!matrix || matrix.length < 2) return [];

  // 1. Locate the header row (sometimes ETABS copy has title lines at the top)
  let headerRowIndex = 0;
  for (let i = 0; i < Math.min(matrix.length, 6); i++) {
    const row = matrix[i] || [];
    const joined = row.map((c) => String(c || '').toLowerCase()).join(' ');
    if (
      (joined.includes('combo') || joined.includes('case') || joined.includes('output')) &&
      (joined.includes('p') || joined.includes('v2') || joined.includes('m3') || joined.includes('shear'))
    ) {
      headerRowIndex = i;
      break;
    }
  }

  const headerRow = (matrix[headerRowIndex] || []).map((c) => String(c || '').trim());
  const colIndices = identifyColumns(headerRow);

  const parsedRows: EtabsLoadRow[] = [];

  for (let r = headerRowIndex + 1; r < matrix.length; r++) {
    const row = matrix[r];
    if (!row || row.length === 0) continue;

    // Check if row is purely blank or a repeated header
    const comboRaw = colIndices.comboIdx !== -1 ? String(row[colIndices.comboIdx] || '').trim() : '';
    if (!comboRaw || comboRaw.toLowerCase() === 'combo' || comboRaw.toLowerCase() === 'output case') {
      continue;
    }

    const stationVal = colIndices.stationIdx !== -1 ? sanitizeNumber(row[colIndices.stationIdx]) : 0;
    const pVal = colIndices.pIdx !== -1 ? sanitizeNumber(row[colIndices.pIdx]) : 0;
    const v2Val = colIndices.v2Idx !== -1 ? sanitizeNumber(row[colIndices.v2Idx]) : 0;
    const m3Val = colIndices.m3Idx !== -1 ? sanitizeNumber(row[colIndices.m3Idx]) : 0;

    const storyVal = colIndices.storyIdx !== -1 ? String(row[colIndices.storyIdx] || '').trim() : undefined;
    const beamVal = colIndices.beamIdx !== -1 ? String(row[colIndices.beamIdx] || '').trim() : undefined;

    // Filter out rows where all forces are 0 and combo is empty
    if (pVal === 0 && v2Val === 0 && m3Val === 0 && !comboRaw) {
      continue;
    }

    parsedRows.push({
      id: `etabs-row-${r}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      loadCombo: comboRaw,
      station: Math.round(stationVal * 1000) / 1000,
      p: Math.round(pVal * 100) / 100,
      v2: Math.round(v2Val * 100) / 100,
      m3: Math.round(m3Val * 100) / 100,
      story: storyVal,
      beam: beamVal,
    });
  }

  return parsedRows;
}

/**
 * Parse text pasted directly from clipboard (supports tabs, commas, semicolons)
 */
export function parseClipboardText(text: string): EtabsLoadRow[] {
  if (!text || !text.trim()) return [];

  const rawLines = text.trim().split(/\r?\n/);
  if (rawLines.length === 0) return [];

  // Determine separator (tabs from Excel, commas, or semicolons)
  const firstLine = rawLines[0];
  let delimiter = '\t';
  if (firstLine.includes('\t')) {
    delimiter = '\t';
  } else if (firstLine.includes(',')) {
    delimiter = ',';
  } else if (firstLine.includes(';')) {
    delimiter = ';';
  }

  const matrix = rawLines.map((line) => {
    // If CSV with commas, respect quoted fields
    if (delimiter === ',') {
      const parts: string[] = [];
      let inQuotes = false;
      let current = '';
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          parts.push(current);
          current = '';
        } else {
          current += char;
        }
      }
      parts.push(current);
      return parts.map((p) => p.trim().replace(/^"|"$/g, ''));
    }
    return line.split(delimiter).map((c) => c.trim());
  });

  return parseMatrixToLoadRows(matrix);
}

/**
 * Parse uploaded Excel or CSV file buffer using XLSX
 */
export async function parseExcelFile(file: File): Promise<EtabsLoadRow[]> {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: 'array' });

  // Get the first worksheet
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  if (!worksheet) return [];

  const matrix: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
  return parseMatrixToLoadRows(matrix);
}

/**
 * Critical Envelope Finder Algorithm
 * Analyzes parsed loads to find:
 * - Max |M3| (Absolute Maximum Bending Moment)
 * - Max |V2| (Absolute Maximum Shear)
 * - Max Tension (Max positive axial load)
 * - Max Compression (Max negative/compressive axial load)
 * - Identifies and flags the governing row
 */
export function findCriticalEnvelope(rows: EtabsLoadRow[]): CriticalLoadsSummary | null {
  if (!rows || rows.length === 0) return null;

  let maxAbsV2Row = rows[0];
  let maxAbsV2 = Math.abs(rows[0].v2);

  let maxAbsM3Row = rows[0];
  let maxAbsM3 = Math.abs(rows[0].m3);

  let maxTensionRow = rows[0];
  let maxTension = rows[0].p;

  let maxCompressionRow = rows[0];
  let maxCompression = rows[0].p; // lowest (most negative)

  rows.forEach((row) => {
    const absV = Math.abs(row.v2);
    if (absV > maxAbsV2) {
      maxAbsV2 = absV;
      maxAbsV2Row = row;
    }

    const absM = Math.abs(row.m3);
    if (absM > maxAbsM3) {
      maxAbsM3 = absM;
      maxAbsM3Row = row;
    }

    if (row.p > maxTension) {
      maxTension = row.p;
      maxTensionRow = row;
    }

    if (row.p < maxCompression) {
      maxCompression = row.p;
      maxCompressionRow = row;
    }
  });

  // Flag rows in place
  rows.forEach((row) => {
    row.isCriticalV2 = row.id === maxAbsV2Row.id || Math.abs(row.v2) === maxAbsV2;
    row.isCriticalM3 = row.id === maxAbsM3Row.id || Math.abs(row.m3) === maxAbsM3;
    row.isCriticalAxial = row.id === maxTensionRow.id || row.id === maxCompressionRow.id;
  });

  // Calculate governing combination based on combined structural interaction
  // Severity score = (|V2|/maxV) + (|M3|/maxM) + (|P|/maxP)
  const normV = maxAbsV2 || 1;
  const normM = maxAbsM3 || 1;
  const normP = Math.max(Math.abs(maxTension), Math.abs(maxCompression)) || 1;

  let governingRow = rows[0];
  let highestSeverity = -1;

  rows.forEach((row) => {
    // If moments are significant, moment usually dominates connection design (flanges/bolts)
    const severity =
      (Math.abs(row.v2) / normV) * 0.4 +
      (Math.abs(row.m3) / normM) * 0.5 +
      (Math.abs(row.p) / normP) * 0.1;

    if (severity > highestSeverity) {
      highestSeverity = severity;
      governingRow = row;
    }
  });

  return {
    maxAbsV2: {
      val: Math.round(maxAbsV2 * 100) / 100,
      combo: maxAbsV2Row.loadCombo,
      station: maxAbsV2Row.station,
      row: maxAbsV2Row,
    },
    maxAbsM3: {
      val: Math.round(maxAbsM3 * 100) / 100,
      combo: maxAbsM3Row.loadCombo,
      station: maxAbsM3Row.station,
      row: maxAbsM3Row,
    },
    maxTension: {
      val: Math.round(maxTension * 100) / 100,
      combo: maxTensionRow.loadCombo,
      station: maxTensionRow.station,
      row: maxTensionRow,
    },
    maxCompression: {
      val: Math.round(maxCompression * 100) / 100,
      combo: maxCompressionRow.loadCombo,
      station: maxCompressionRow.station,
      row: maxCompressionRow,
    },
    governingRow,
  };
}
