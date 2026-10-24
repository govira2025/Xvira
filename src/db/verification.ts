/**
 * src/db/verification.ts
 *
 * Database-Authoritative Digital Verification Service:
 * Sole Single Source of Truth (SSOT) backed strictly by PostgreSQL (schema.verificationRecords).
 * In-memory maps and ephemeral caches are completely eliminated.
 */

import { getDb, isDbConnected, schema } from './index';
import { eq, and } from 'drizzle-orm';
import { AuthContext, isValidVerificationHash } from '../utils/security';

export interface VerificationLookupResult {
  status: 'APPROVED & SAFE' | 'REVIEW REQUIRED' | 'REVOKED' | 'NOT_FOUND';
  isVerified: boolean;
  workflowState: string;
  maxDCR: number;
  issuedAt: string;
  designer: string;
  designerLicense?: string;
  checker?: string;
  checkerLicense?: string;
  verificationHash: string;
  fullDigest: string;
  isRevoked: boolean;
  revocationReason?: string;
  revokedAt?: string;
  projectId?: string | number;
  tenantId?: number | null;
}

/**
 * Authoritative DB-only lookup of verification record.
 * Queries PostgreSQL directly. Zero in-memory cache fallbacks.
 */
export async function lookupVerificationRecordDb(
  hash: string,
  dbUrl?: string
): Promise<{ found: boolean; record?: VerificationLookupResult; error?: string }> {
  if (!hash || !isValidVerificationHash(hash)) {
    return { found: false, error: 'Invalid verification hash format' };
  }

  const db = getDb(dbUrl);
  if (!db || !isDbConnected()) {
    return {
      found: false,
      error: 'Database connection unavailable. Verification requires database as Single Source of Truth.'
    };
  }

  try {
    const row = await db.query.verificationRecords.findFirst({
      where: eq(schema.verificationRecords.verificationHash, hash),
    });

    if (!row) {
      return { found: false };
    }

    const isRevoked = Boolean(row.isRevoked);
    const isSafe = Boolean(row.isSafe);
    const maxDcr = typeof row.maxDcr === 'string' ? parseFloat(row.maxDcr) : (row.maxDcr ?? 0);
    const workflowState = row.workflowState || 'CALCULATED';

    let status: 'APPROVED & SAFE' | 'REVIEW REQUIRED' | 'REVOKED' | 'NOT_FOUND';
    if (isRevoked) {
      status = 'REVOKED';
    } else if (workflowState === 'APPROVED' && isSafe && maxDcr <= 1.0) {
      status = 'APPROVED & SAFE';
    } else {
      status = 'REVIEW REQUIRED';
    }

    return {
      found: true,
      record: {
        status,
        isVerified: !isRevoked && workflowState === 'APPROVED' && isSafe && maxDcr <= 1.0,
        workflowState,
        maxDCR: maxDcr,
        issuedAt: row.issuedAt ? row.issuedAt.toISOString() : new Date().toISOString(),
        designer: row.designerName,
        designerLicense: row.designerLicense || undefined,
        checker: row.checkerName || undefined,
        checkerLicense: row.checkerLicense || undefined,
        verificationHash: row.verificationHash,
        fullDigest: row.fullDigest,
        isRevoked,
        revocationReason: row.revocationReason || undefined,
        revokedAt: row.revokedAt ? row.revokedAt.toISOString() : undefined,
        projectId: row.projectId || undefined,
        tenantId: row.tenantId || null
      }
    };
  } catch (err: any) {
    console.error('Error looking up verification record in DB:', err);
    return { found: false, error: 'Database query failure during verification lookup' };
  }
}

/**
 * Authoritative DB-only revocation of a verification record.
 * Enforces role authorization (owner, admin, reviewer) and tenant isolation.
 */
export async function revokeVerificationRecordDb(
  hash: string,
  reason: string,
  authData: AuthContext,
  dbUrl?: string
): Promise<{ success: boolean; status: number; message: string }> {
  if (!hash || !isValidVerificationHash(hash)) {
    return { success: false, status: 400, message: 'Valid verification hash required' };
  }

  if (!reason || typeof reason !== 'string' || reason.trim().length === 0) {
    return { success: false, status: 400, message: 'Revocation reason is required' };
  }

  // Only owner, admin, or reviewer can revoke calculations
  if (authData.role !== 'owner' && authData.role !== 'admin' && authData.role !== 'reviewer') {
    return { success: false, status: 403, message: 'Forbidden: Insufficient permissions to revoke calculations' };
  }

  const db = getDb(dbUrl);
  if (!db || !isDbConnected()) {
    return {
      success: false,
      status: 503,
      message: 'Database connection unavailable. Revocation requires database as Single Source of Truth.'
    };
  }

  try {
    const existing = await db.query.verificationRecords.findFirst({
      where: eq(schema.verificationRecords.verificationHash, hash),
    });

    if (!existing) {
      return { success: false, status: 404, message: 'Verification record not found in database' };
    }

    // Cross-Tenant Isolation: Cannot revoke a verification stamp belonging to another tenant
    if (authData.tenantId && existing.tenantId && existing.tenantId !== authData.tenantId) {
      return { success: false, status: 403, message: 'Forbidden: Cannot revoke verification record belonging to another organization/tenant' };
    }

    await db.update(schema.verificationRecords)
      .set({
        isRevoked: true,
        revocationReason: reason.trim(),
        revokedAt: new Date(),
        workflowState: 'REJECTED'
      })
      .where(eq(schema.verificationRecords.verificationHash, hash));

    return {
      success: true,
      status: 200,
      message: `Verification stamp ${hash} has been revoked successfully in PostgreSQL.`
    };
  } catch (err: any) {
    console.error('Error revoking verification record in DB:', err);
    return { success: false, status: 500, message: 'Database transaction error during revocation' };
  }
}
