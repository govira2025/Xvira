/**
 * digitalStamp.ts
 *
 * Enterprise Peer-Review & Digital Verification Stamp Engine.
 * Generates cryptographic tamper-evident verification hashes, QR codes,
 * and dual-line official structural engineering stamps.
 *
 * Rules:
 * 1. Replaces FNV-1a with cryptographic SHA-256 digests.
 * 2. 'APPROVED & SAFE' is NEVER granted without an explicit backend APPROVED workflow state and passing calculation.
 * 3. Removes all hardcoded designer/checker names and license numbers.
 * 4. Missing result or missing credentials immediately marks status as 'REVIEW REQUIRED'.
 * 5. Supports 6 distinct lifecycle workflow states:
 *    DRAFT, CALCULATED, QA_REVIEW, PEER_REVIEW, APPROVED, REJECTED.
 * 6. QR code points to an official verifiable record URL that can be revoked.
 */

import { ProjectMetadata, CalcResult, EngineeringWorkflowState } from '../../types';
import { computeSha256 } from '../../utils/cryptoHash';

export type DigitalStampStatus = 'APPROVED & SAFE' | 'REVIEW REQUIRED';

export interface DigitalStampData {
  verificationHash: string; // e.g. "XVIRA-VERIFIED-2024-8F3A29B1"
  shortHash: string; // e.g. "8F3A29B1"
  fullDigest: string; // 64-char SHA-256
  timestamp: string;
  verificationUrl: string;
  workflowState: EngineeringWorkflowState;
  status: DigitalStampStatus;
  isSafe: boolean;
  maxDCR: number;
  isRevoked: boolean;
  designer: {
    titleFa: string;
    titleEn: string;
    name: string;
    license: string;
    isSpecified: boolean;
  };
  checker: {
    titleFa: string;
    titleEn: string;
    name: string;
    license: string;
    isSpecified: boolean;
  };
  manager: {
    titleFa: string;
    titleEn: string;
    name: string;
    firm: string;
    isSpecified: boolean;
  };
}

export interface VerificationRecord {
  verificationHash: string;
  fullDigest: string;
  projectId?: number | string;
  workflowState: EngineeringWorkflowState;
  isSafe: boolean;
  maxDCR: number;
  issuedAt: string;
  isRevoked: boolean;
  revocationReason?: string;
  designerName: string;
  designerLicense?: string;
  checkerName?: string;
  checkerLicense?: string;
  approvalConditionNote?: string;
}

/**
 * In-memory / server verification registry for revocable verification tokens.
 */
const activeVerificationRecords = new Map<string, VerificationRecord>();

export function registerVerificationRecord(record: VerificationRecord): void {
  activeVerificationRecords.set(record.verificationHash, record);
}

export function revokeVerificationRecord(verificationHash: string, reason: string): boolean {
  const existing = activeVerificationRecords.get(verificationHash);
  if (existing) {
    existing.isRevoked = true;
    existing.revocationReason = reason;
    existing.workflowState = 'REJECTED';
    return true;
  }
  return false;
}

export function lookupVerificationRecord(verificationHash: string): VerificationRecord | null {
  return activeVerificationRecords.get(verificationHash) || null;
}

/**
 * Generates complete digital verification stamp packet.
 * Enforces strict SHA-256 hashing, real metadata checks, and non-bypassable safety audits.
 */
export function generateDigitalVerificationStamp(
  metadata: ProjectMetadata,
  result?: CalcResult | null,
  dateOverride?: string,
  workflowState: EngineeringWorkflowState = 'CALCULATED',
  baseUrl: string = 'https://xvira.pro'
): DigitalStampData {
  const date = dateOverride || metadata.date || new Date().toISOString().slice(0, 10);
  const year = date.includes('-') ? date.split('-')[0] : '2024';

  // 1. Audit Result and Safety (CALC-CRIT-01: Decisions MUST be based on raw, finite DCR)
  const rawDcr = result?.utilization;
  const calculationPassed =
    result !== null &&
    result !== undefined &&
    typeof rawDcr === 'number' &&
    Number.isFinite(rawDcr) &&
    result.isPass === true &&
    rawDcr <= 1.0;

  const displayDcr =
    typeof rawDcr === 'number' && Number.isFinite(rawDcr)
      ? Number(rawDcr.toFixed(4))
      : null;

  const maxDcr = typeof rawDcr === 'number' && Number.isFinite(rawDcr) ? rawDcr : 0;

  // 2. Audit Designer & Checker Credentials (NO hardcoded fake defaults!)
  const designerName = (metadata.engineerName || '').trim();
  // C-06 Audit Fix: dossierNumber is a project/folder ID, NOT an engineer's professional license number!
  const designerLicense = (metadata.licenseNumber || (metadata as any).designerLicense || '').trim();
  const checkerName = (metadata.checkerName || '').trim();
  const checkerLicense = ((metadata as any).checkerLicense || (metadata as any).reviewerLicense || '').trim();
  const managerName = (metadata.managerName || metadata.clientName || '').trim();
  const firmName = (metadata.projectName || '').trim();

  const isDesignerSpecified = designerName.length > 0;
  const hasDesignerLicense = designerLicense.length > 0;
  const isCheckerSpecified = checkerName.length > 0;
  const hasCheckerLicense = checkerLicense.length > 0;
  const isManagerSpecified = managerName.length > 0;

  // 3. Strict Dual-Signoff Rule (Audit Finding C-06 & AUTH-02 - 4-Eyes Principle):
  // Official 'APPROVED & SAFE' CANNOT be granted without independent peer review.
  // Requires:
  // - Calculation passed (DCR <= 1.0)
  // - Explicit 'APPROVED' workflow state
  // - Structural Designer name and valid license
  // - Independent Peer Reviewer / Checker name and valid license
  // AUTH-02: Mandatory User ID enforcement for 4-Eyes Principle.
  // Anonymous approvals, missing user IDs, or self-approvals (designerUserId === checkerUserId) are strictly rejected.
  const designerUserId = (metadata as any).designerUserId || (metadata as any).engineerUserId || null;
  const checkerUserId = (metadata as any).checkerUserId || null;
  const hasValidUserIds = Boolean(
    designerUserId && String(designerUserId).trim().length > 0 &&
    checkerUserId && String(checkerUserId).trim().length > 0
  );
  const isDistinctUserIds = hasValidUserIds && (String(designerUserId).trim() !== String(checkerUserId).trim());

  const normalizePersonName = (name: string): string =>
    name
      .toLowerCase()
      .replace(/^(مهندس|دکتر|مهندسین|مهندس\s+|دکتر\s+|eng\.?|dr\.?)\s*/i, '')
      .replace(/[\s\u200c]+/g, ' ')
      .trim();

  const normDesigner = normalizePersonName(designerName);
  const normChecker = normalizePersonName(checkerName);
  const isDistinctNames = normDesigner.length > 0 && normChecker.length > 0 && normDesigner !== normChecker;
  const isDistinctLicenses = hasDesignerLicense && hasCheckerLicense &&
    designerLicense.toLowerCase() !== checkerLicense.toLowerCase();

  const isDistinctPeerReviewer = isCheckerSpecified && isDesignerSpecified &&
    isDistinctUserIds &&
    isDistinctNames &&
    isDistinctLicenses;

  const isPeerReviewComplete = isCheckerSpecified && hasCheckerLicense && isDistinctPeerReviewer;
  const isLegitimateApproval = calculationPassed &&
    workflowState === 'APPROVED' &&
    isDesignerSpecified &&
    hasDesignerLicense &&
    isPeerReviewComplete;

  const status: DigitalStampStatus = isLegitimateApproval ? 'APPROVED & SAFE' : 'REVIEW REQUIRED';
  const isSafe = isLegitimateApproval;

  // 4. Cryptographic SHA-256 Digest of inputs, metadata, and results
  const digestPayload = {
    standard: result?.provenance?.standardEdition || 'AISC 360-16 / INBC 10 (1401)',
    engineVersion: result?.provenance?.engineVersion || 'XVIRA-Core-v4.3.0',
    inputHash: result?.provenance?.inputHash || 'NO_INPUT_HASH',
    outputHash: result?.provenance?.outputHash || 'NO_OUTPUT_HASH',
    projectName: metadata.projectName || 'UNNAMED_PROJECT',
    dossier: metadata.dossierNumber || 'NO_DOSSIER',
    engineer: designerName || 'UNSPECIFIED_ENGINEER',
    checker: checkerName || 'UNSPECIFIED_CHECKER',
    maxDcr,
    calculationPassed,
    workflowState,
    date
  };

  const fullDigest = computeSha256(digestPayload);
  const shortHash = fullDigest.substring(0, 8).toUpperCase();
  const verificationHash = `XVIRA-VERIFIED-${year}-${shortHash}`;

  // Check revocation status
  const registeredRecord = activeVerificationRecords.get(verificationHash);
  const isRevoked = registeredRecord ? registeredRecord.isRevoked : false;

  const effectiveStatus: DigitalStampStatus = isRevoked ? 'REVIEW REQUIRED' : status;
  const effectiveSafe = isRevoked ? false : isSafe;

  const verificationUrl = `${baseUrl}/api/verify?hash=${verificationHash}&dcr=${maxDcr.toFixed(2)}&state=${workflowState}`;

  return {
    verificationHash,
    shortHash,
    fullDigest,
    timestamp: date,
    verificationUrl,
    workflowState,
    status: effectiveStatus,
    isSafe: effectiveSafe,
    maxDCR: maxDcr,
    isRevoked,
    designer: {
      titleFa: 'مهندس طراح و محاسب سازه',
      titleEn: 'Structural Designer (EOR)',
      name: isDesignerSpecified ? designerName : 'ثبت‌نشده (نیاز به تکمیل)',
      license: designerLicense.length > 0 ? designerLicense : 'فاقد شماره پروانه ثبت‌شده',
      isSpecified: isDesignerSpecified
    },
    checker: {
      titleFa: 'مهندس بازبین و کنترل‌کننده مضاعف',
      titleEn: 'Peer Reviewer / QC Checker',
      name: isCheckerSpecified ? checkerName : 'ثبت‌نشده (در انتظار کنترل)',
      license: checkerLicense.length > 0 ? checkerLicense : 'فاقد شماره پروانه ثبت‌شده',
      isSpecified: isCheckerSpecified
    },
    manager: {
      titleFa: 'ناظر عالیه / مدیر پروژه مهندسی',
      titleEn: 'Engineering Project Director',
      name: isManagerSpecified ? managerName : 'دفتر مهندسی / پروژه ثبت‌نشده',
      firm: firmName.length > 0 ? firmName : 'پروژه اتصالات فولادی',
      isSpecified: isManagerSpecified
    }
  };
}

export default generateDigitalVerificationStamp;
