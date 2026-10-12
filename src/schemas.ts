import { z } from 'zod';
import { Language } from './types';
import { t } from './locales';

export const getLoadSchema = (lang: Language = 'fa') => z.object({
  shearForce: z.number()
    .min(0, lang === 'fa' ? 'نیروی برشی نمی‌تواند منفی باشد' : 'Shear force cannot be negative')
    .max(5000, lang === 'fa' ? 'نیروی برشی فراتر از حد مجاز (حداکثر ۵۰۰۰ کیلونیوتن)' : 'Shear force exceeds maximum limit (5000 kN max)'),
  momentForce: z.number()
    .min(0, lang === 'fa' ? 'لنگر خمشی نمی‌تواند منفی باشد' : 'Bending moment cannot be negative')
    .max(10000, lang === 'fa' ? 'لنگر خمشی فراتر از حد مجاز (حداکثر ۱۰۰۰۰ کیلونیوتن-متر)' : 'Bending moment exceeds limit (10000 kN.m max)'),
  axialForce: z.number()
    .min(-5000, lang === 'fa' ? 'نیروی فشاری بیش از حد مجاز' : 'Axial compression exceeds limit (-5000 kN max)')
    .max(5000, lang === 'fa' ? 'نیروی کششی بیش از حد مجاز' : 'Axial tension exceeds limit (5000 kN max)'),
});

export const getBoltGeometrySchema = (lang: Language = 'fa') => z.object({
  boltDiameter: z.number().min(12, lang === 'fa' ? 'حداقل قطر مجاز پیچ ۱۲ میلی‌متر است' : 'Minimum bolt diameter is 12 mm').max(36, lang === 'fa' ? 'حداکثر قطر استاندارد پیچ ۳۶ میلی‌متر است' : 'Maximum bolt diameter is 36 mm'),
  boltRows: z.number().int().min(1, lang === 'fa' ? 'حداقل ۱ ردیف پیچ الزامی است' : 'Minimum 1 bolt row is required').max(12, lang === 'fa' ? 'حداکثر ۱۲ ردیف پیچ مجاز است' : 'Maximum 12 bolt rows allowed'),
  boltCols: z.number().int().min(1, lang === 'fa' ? 'حداقل ۱ ستون پیچ الزامی است' : 'Minimum 1 bolt column is required').max(4, lang === 'fa' ? 'حداکثر ۴ ستون پیچ مجاز است' : 'Maximum 4 bolt columns allowed'),
  boltSpacing: z.number().min(30, lang === 'fa' ? 'حداقل فاصله مرکز تا مرکز پیچ ۳۰ میلی‌متر است' : 'Minimum bolt pitch is 30 mm').max(200, lang === 'fa' ? 'حداکثر فاصله مجاز پیچ ۲۰۰ میلی‌متر است' : 'Maximum bolt pitch is 200 mm'),
  edgeDistance: z.number().min(20, lang === 'fa' ? 'حداقل فاصله تا لبه ۲۰ میلی‌متر است' : 'Minimum edge distance is 20 mm').max(150, lang === 'fa' ? 'حداکثر فاصله تا لبه ۱۵۰ میلی‌متر است' : 'Maximum edge distance is 150 mm'),
});

export const getWeldSchema = (lang: Language = 'fa') => z.object({
  weldSize: z.number().min(3, lang === 'fa' ? 'حداقل بعد جوش گوشه ۳ میلی‌متر است' : 'Minimum fillet weld leg size is 3 mm').max(25, lang === 'fa' ? 'حداکثر بعد جوش گوشه استاندارد ۲۵ میلی‌متر است' : 'Maximum fillet weld leg size is 25 mm'),
  weldLength: z.number().min(30, lang === 'fa' ? 'حداقل طول جوش ۳۰ میلی‌متر است' : 'Minimum weld length is 30 mm').max(1500, lang === 'fa' ? 'طول جوش خارج از محدوده اجرایی' : 'Weld length out of constructible range'),
});

export const LoadSchema = getLoadSchema('fa');
export const BoltGeometrySchema = getBoltGeometrySchema('fa');
export const WeldSchema = getWeldSchema('fa');

export const getBuiltUpBoxSchema = (lang: Language = 'fa') => z.object({
  h: z.number().min(150, lang === 'fa' ? 'ارتفاع ستون باکس حداقل ۱۵۰ میلی‌متر' : 'Box column depth must be at least 150 mm').max(1200, lang === 'fa' ? 'حداکثر ارتفاع ۱۲۰۰ میلی‌متر' : 'Box column depth max 1200 mm'),
  b: z.number().min(150, lang === 'fa' ? 'عرض ستون باکس حداقل ۱۵۰ میلی‌متر' : 'Box column width must be at least 150 mm').max(1200, lang === 'fa' ? 'حداکثر عرض ۱۲۰۰ میلی‌متر' : 'Box column width max 1200 mm'),
  tw: z.number().min(6, lang === 'fa' ? 'حداقل ضخامت جان ۶ میلی‌متر' : 'Web thickness must be at least 6 mm').max(60, lang === 'fa' ? 'حداکثر ضخامت جان ۶۰ میلی‌متر' : 'Web thickness max 60 mm'),
  tf: z.number().min(6, lang === 'fa' ? 'حداقل ضخامت بال ۶ میلی‌متر' : 'Flange thickness must be at least 6 mm').max(60, lang === 'fa' ? 'حداکثر ضخامت بال ۶۰ میلی‌متر' : 'Flange thickness max 60 mm'),
});

export const getBuiltUpPlateGirderSchema = (lang: Language = 'fa') => z.object({
  h: z.number().min(150, lang === 'fa' ? 'ارتفاع تیرورق حداقل ۱۵۰ میلی‌متر' : 'Plate girder depth must be at least 150 mm').max(2500, lang === 'fa' ? 'حداکثر ارتفاع ۲۵۰۰ میلی‌متر' : 'Plate girder depth max 2500 mm'),
  b: z.number().min(100, lang === 'fa' ? 'عرض بال تیرورق حداقل ۱۰۰ میلی‌متر' : 'Flange width must be at least 100 mm').max(800, lang === 'fa' ? 'حداکثر عرض بال ۸۰۰ میلی‌متر' : 'Flange width max 800 mm'),
  tw: z.number().min(5, lang === 'fa' ? 'حداقل ضخامت جان ۵ میلی‌متر' : 'Web thickness must be at least 5 mm').max(50, lang === 'fa' ? 'حداکثر ضخامت جان ۵۰ میلی‌متر' : 'Web thickness max 50 mm'),
  tf: z.number().min(6, lang === 'fa' ? 'حداقل ضخامت بال ۶ میلی‌متر' : 'Flange thickness must be at least 6 mm').max(80, lang === 'fa' ? 'حداکثر ضخامت بال ۸۰ میلی‌متر' : 'Flange thickness max 80 mm'),
});

export const getLoadCombinationItemSchema = (lang: Language = 'fa') => z.object({
  id: z.string(),
  name: z.string().min(1, lang === 'fa' ? 'نام ترکیب بار الزامی است' : 'Load combination name is required'),
  shear: z.number().min(0),
  moment: z.number().min(0),
  axial: z.number(),
  isSeismic: z.boolean().default(false),
});

export const BuiltUpBoxSchema = getBuiltUpBoxSchema('fa');
export const BuiltUpPlateGirderSchema = getBuiltUpPlateGirderSchema('fa');
export const LoadCombinationItemSchema = getLoadCombinationItemSchema('fa');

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
}, lang: Language = 'fa'): ValidationIssue[] => {
  const issues: ValidationIssue[] = [];

  const loadRes = getLoadSchema(lang).safeParse({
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
    const boltRes = getBoltGeometrySchema(lang).safeParse({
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
    const weldRes = getWeldSchema(lang).safeParse({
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
