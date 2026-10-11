/**
 * calculationSchemas.ts
 *
 * Strict validation contracts using Zod for 3-tier validation (UI, API, Engine):
 * - Geometry bounds & inter-parameter cross validation
 * - Load demands validation
 * - Material properties
 * - Fastener geometry & spacing limits
 */

import { z } from 'zod';

export const MaterialSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  fy: z.number().positive('Yield stress (fy) must be positive').min(150).max(1200),
  fu: z.number().positive('Ultimate tensile stress (fu) must be positive').min(250).max(1500)
}).superRefine((data, ctx) => {
  if (data.fu <= data.fy) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['fu'],
      message: 'Ultimate tensile strength Fu must be strictly greater than yield stress Fy'
    });
  }
});

export const ProfileDimensionsSchema = z.object({
  h: z.number().positive('Profile depth h must be positive').min(40).max(3000),
  b: z.number().positive('Profile width b must be positive').min(40).max(1500),
  tw: z.number().positive('Web thickness tw must be positive').min(2).max(120),
  tf: z.number().positive('Flange thickness tf must be positive').min(2).max(150).optional()
}).superRefine((data, ctx) => {
  const tf = data.tf || (data.tw * 1.5);
  if (data.h <= 2 * tf) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['h'],
      message: 'Total profile depth (h) must be strictly greater than twice the flange thickness (2*tf)'
    });
  }
});

export const FastenerGeometrySchema = z.object({
  diameter: z.number().min(10).max(64),
  grade: z.string().min(1),
  rows: z.number().int().min(1).max(30),
  cols: z.number().int().min(1).max(10),
  spacing: z.number().positive().min(20).max(500),
  edgeDistance: z.number().positive().min(15).max(300)
}).superRefine((data, ctx) => {
  const minSpacing = 2.5 * data.diameter;
  if (data.spacing < minSpacing) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['spacing'],
      message: `Bolt pitch/spacing (${data.spacing}mm) cannot be less than 2.5 times bolt diameter (${minSpacing.toFixed(1)}mm)`
    });
  }
  const minEdge = 1.25 * data.diameter;
  if (data.edgeDistance < minEdge) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['edgeDistance'],
      message: `Bolt edge distance (${data.edgeDistance}mm) cannot be less than 1.25 times bolt diameter (${minEdge.toFixed(1)}mm)`
    });
  }
});

export const DemandsSchema = z.object({
  shear: z.number().min(0, 'Shear demand must be non-negative (kN)'),
  moment: z.number().min(0, 'Bending moment demand must be non-negative (kN.m)').optional(),
  axial: z.number().optional() // kN (positive = tension, negative = compression)
});

export const ProjectCalculationInputSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required').max(255),
  standard: z.enum(['AISC 360-16', 'AISC 360-22', 'INBC Part 10', 'EN 1993-1-8']).default('AISC 360-16'),
  designMethod: z.enum(['LRFD', 'ASD']).default('LRFD'),
  connectionCategory: z.enum(['shear', 'moment', 'base_plate', 'bracing_gusset', 'member_splice']),
  connectionType: z.string().min(1),
  connectionFamily: z.string().min(1),
  demands: DemandsSchema,
  material: MaterialSchema,
  beam: ProfileDimensionsSchema,
  column: ProfileDimensionsSchema.optional(),
  fasteners: FastenerGeometrySchema.optional()
});
