import { z } from 'zod';

export const LoadSchema = z.object({
  shearForce: z.number()
    .min(0, 'نیروی برشی نمی‌تواند منفی باشد')
    .max(5000, 'نیروی برشی فراتر از حد مجاز (حداکثر ۵۰۰۰ کیلونیوتن)'),
  momentForce: z.number()
    .min(0, 'لنگر خمشی نمی‌تواند منفی باشد')
    .max(10000, 'لنگر خمشی فراتر از حد مجاز (حداکثر ۱۰۰۰۰ کیلونیوتن-متر)'),
  axialForce: z.number()
    .min(-5000, 'نیروی فشاری بیش از حد مجاز')
    .max(5000, 'نیروی کششی بیش از حد مجاز'),
});

export const BoltGeometrySchema = z.object({
  boltDiameter: z.number().min(12, 'حداقل قطر مجاز پیچ ۱۲ میلی‌متر است').max(36, 'حداکثر قطر استاندارد پیچ ۳۶ میلی‌متر است'),
  boltRows: z.number().int().min(1, 'حداقل ۱ ردیف پیچ الزامی است').max(12, 'حداکثر ۱۲ ردیف پیچ مجاز است'),
  boltCols: z.number().int().min(1, 'حداقل ۱ ستون پیچ الزامی است').max(4, 'حداکثر ۴ ستون پیچ مجاز است'),
  boltSpacing: z.number().min(30, 'حداقل فاصله مرکز تا مرکز پیچ ۳۰ میلی‌متر است').max(200, 'حداکثر فاصله مجاز پیچ ۲۰۰ میلی‌متر است'),
  edgeDistance: z.number().min(20, 'حداقل فاصله تا لبه ۲۰ میلی‌متر است').max(150, 'حداکثر فاصله تا لبه ۱۵۰ میلی‌متر است'),
});

export const WeldSchema = z.object({
  weldSize: z.number().min(3, 'حداقل بعد جوش گوشه ۳ میلی‌متر است').max(25, 'حداکثر بعد جوش گوشه استاندارد ۲۵ میلی‌متر است'),
  weldLength: z.number().min(30, 'حداقل طول جوش ۳۰ میلی‌متر است').max(1500, 'طول جوش خارج از محدوده اجرایی'),
});

export const BuiltUpBoxSchema = z.object({
  h: z.number().min(150, 'ارتفاع ستون باکس حداقل ۱۵۰ میلی‌متر').max(1200, 'حداکثر ارتفاع ۱۲۰۰ میلی‌متر'),
  b: z.number().min(150, 'عرض ستون باکس حداقل ۱۵۰ میلی‌متر').max(1200, 'حداکثر عرض ۱۲۰۰ میلی‌متر'),
  tw: z.number().min(6, 'حداقل ضخامت جان ۶ میلی‌متر').max(60, 'حداکثر ضخامت جان ۶۰ میلی‌متر'),
  tf: z.number().min(6, 'حداقل ضخامت بال ۶ میلی‌متر').max(60, 'حداکثر ضخامت بال ۶۰ میلی‌متر'),
});

export const BuiltUpPlateGirderSchema = z.object({
  h: z.number().min(150, 'ارتفاع تیرورق حداقل ۱۵۰ میلی‌متر').max(2500, 'حداکثر ارتفاع ۲۵۰۰ میلی‌متر'),
  b: z.number().min(100, 'عرض بال تیرورق حداقل ۱۰۰ میلی‌متر').max(800, 'حداکثر عرض بال ۸۰۰ میلی‌متر'),
  tw: z.number().min(5, 'حداقل ضخامت جان ۵ میلی‌متر').max(50, 'حداکثر ضخامت جان ۵۰ میلی‌متر'),
  tf: z.number().min(6, 'حداقل ضخامت بال ۶ میلی‌متر').max(80, 'حداکثر ضخامت بال ۸۰ میلی‌متر'),
});

export const LoadCombinationItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'نام ترکیب بار الزامی است'),
  shear: z.number().min(0),
  moment: z.number().min(0),
  axial: z.number(),
  isSeismic: z.boolean().default(false),
});

export type LoadCombinationItem = z.infer<typeof LoadCombinationItemSchema>;

export interface ValidationIssue {
  field: string;
  message: string;
}

export const validateCalculationInputs = (data: {
  shearForce: number;
  momentForce?: number;
  axialForce?: number;
  boltDiameter?: number;
  boltRows?: number;
  boltCols?: number;
  boltSpacing?: number;
  edgeDistance?: number;
  weldSize?: number;
  weldLength?: number;
}): ValidationIssue[] => {
  const issues: ValidationIssue[] = [];

  const loadRes = LoadSchema.safeParse({
    shearForce: data.shearForce,
    momentForce: data.momentForce ?? 0,
    axialForce: data.axialForce ?? 0,
  });

  if (!loadRes.success) {
    loadRes.error.issues.forEach(err => {
      issues.push({ field: err.path.join('.'), message: err.message });
    });
  }

  if (data.boltDiameter !== undefined || data.boltRows !== undefined || data.boltCols !== undefined) {
    const boltRes = BoltGeometrySchema.safeParse({
      boltDiameter: data.boltDiameter ?? 0,
      boltRows: data.boltRows ?? 0,
      boltCols: data.boltCols ?? 0,
      boltSpacing: data.boltSpacing ?? 70,
      edgeDistance: data.edgeDistance ?? 40,
    });
    if (!boltRes.success) {
      boltRes.error.issues.forEach(err => {
        issues.push({ field: err.path.join('.'), message: err.message });
      });
    }
  }

  if (data.weldSize !== undefined) {
    const weldRes = WeldSchema.safeParse({
      weldSize: data.weldSize,
      weldLength: data.weldLength ?? 100,
    });
    if (!weldRes.success) {
      weldRes.error.issues.forEach(err => {
        issues.push({ field: err.path.join('.'), message: err.message });
      });
    }
  }

  return issues;
};
