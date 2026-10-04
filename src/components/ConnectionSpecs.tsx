import React, { useMemo } from 'react';
import { CalcInput, Language } from '../types';
import { t } from '../locales';
import { calculateConnectionSurfaceArea } from '../core/calculations/surfaceAreaCalculator';
import { Paintbrush, Scale } from 'lucide-react';

export default function ConnectionSpecs({ input, lang }: { input: CalcInput, lang: Language }) {
  const surfaceInfo = useMemo(() => calculateConnectionSurfaceArea(input), [input]);
  if (input.connectionCategory === 'base_plate') {
    return (
      <div className="mb-6 industrial-plate rounded-xl overflow-hidden shadow-sm">
        <div className="bg-[#e4e8ef]/80 dark:bg-slate-800/80 px-4 py-2.5 border-b border-[#b8bdc7] dark:border-slate-700 flex items-center justify-between">
          <h4 className="font-bold text-[#333333] dark:text-slate-100 text-xs uppercase tracking-wider">
            ⚙️ {lang === 'fa' ? 'مشخصات فنی کف‌ستون و فونداسیون' : 'Base Plate & Pedestal Specifications'}
          </h4>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/60 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 font-bold border border-slate-300 dark:border-slate-700">
            AISC DG 1 / {lang === 'fa' ? 'مبحث دهم' : 'INBC 10'}
          </span>
        </div>
        <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="industrial-inset p-2.5 rounded-lg">
            <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{t('columnLabel', lang)}</span>
            <span className="font-mono font-bold text-[#333333] dark:text-slate-100" dir="ltr">{input.columnProfile?.name}</span>
          </div>
          <div className="industrial-inset p-2.5 rounded-lg">
            <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{lang === 'fa' ? 'تکیه‌گاه بتنی / فونداسیون' : 'Pedestal Concrete'}</span>
            <span className="font-mono font-bold text-[#333333] dark:text-slate-100" dir="ltr">
              {input.basePlatePedestalB || 700}x{input.basePlatePedestalN || 700} mm (fc'={input.basePlateConcreteFc || 25} MPa)
            </span>
          </div>
          <div className="industrial-inset p-2.5 rounded-lg">
            <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{lang === 'fa' ? 'صفحه ستون (Base Plate)' : 'Base Plate'}</span>
            <span className="font-mono font-bold text-[#8C7326] dark:text-[#d6b659]" dir="ltr">
              PL {input.basePlateB || 500}x{input.basePlateN || 500}x{input.basePlateTp || 30} mm
            </span>
          </div>
          <div className="industrial-inset p-2.5 rounded-lg">
            <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{lang === 'fa' ? 'میل‌مهارها (Anchor Bolts)' : 'Anchor Bolts'}</span>
            <span className="font-mono font-bold text-[#333333] dark:text-slate-100" dir="ltr">
              {input.anchorBoltCount || 4}x M{input.anchorBoltDiameter || 24} ({input.anchorBoltGrade || 'A36'})
            </span>
          </div>
        </div>
        <div className="px-4 py-2 bg-cyan-950/20 dark:bg-cyan-950/40 border-t border-cyan-800/20 flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 text-cyan-800 dark:text-cyan-300 font-bold">
            <Paintbrush className="w-3.5 h-3.5" />
            <span>{lang === 'fa' ? 'مساحت رنگ‌آمیزی و سندبلاست قطعات:' : 'Painting & Sandblasting Area:'}</span>
            <strong className="font-mono font-black">{surfaceInfo.totalSurfaceAreaM2.toFixed(2)} m²</strong>
          </span>
          <span className="font-mono text-slate-600 dark:text-slate-400 text-[10px]">
            ≈ {surfaceInfo.estimatedTotalPaintLiters.toFixed(1)} {lang === 'fa' ? 'لیتر رنگ مصرفی کارخانه' : 'Liters paint'}
          </span>
        </div>
      </div>
    );
  }

  if (input.connectionCategory === 'bracing_gusset') {
    const isBolted = input.braceFasteningMethod === 'bolted' || input.fasteningMethod === 'bolted';
    return (
      <div className="mb-6 industrial-plate rounded-xl overflow-hidden shadow-sm">
        <div className="bg-[#e4e8ef]/80 dark:bg-slate-800/80 px-4 py-2.5 border-b border-[#b8bdc7] dark:border-slate-700 flex items-center justify-between">
          <h4 className="font-bold text-[#333333] dark:text-slate-100 text-xs uppercase tracking-wider">
            ⚙️ {lang === 'fa' ? 'مشخصات فنی اتصال لچکی مهاربندی (Gusset Plate Specs)' : 'Bracing Gusset Plate Specifications'}
          </h4>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/60 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 font-bold border border-slate-300 dark:border-slate-700">
            AISC DG 29 / {lang === 'fa' ? 'مبحث دهم' : 'INBC 10'} (UFM)
          </span>
        </div>
        <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="industrial-inset p-2.5 rounded-lg">
            <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{lang === 'fa' ? 'عضو مهاربند' : 'Brace Member'}</span>
            <span className="font-mono font-bold text-[#333333] dark:text-slate-100" dir="ltr">
              {input.braceProfileName || '2UNP 160'} ({input.braceAngle || 45}°)
            </span>
          </div>
          <div className="industrial-inset p-2.5 rounded-lg">
            <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{lang === 'fa' ? 'ورق لچکی (Gusset Plate)' : 'Gusset Plate'}</span>
            <span className="font-mono font-bold text-[#8C7326] dark:text-[#d6b659]" dir="ltr">
              PL {input.gussetBeamLength || 450}×{input.gussetColumnLength || 500}×{input.gussetThickness || 15} mm
            </span>
          </div>
          <div className="industrial-inset p-2.5 rounded-lg">
            <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{lang === 'fa' ? 'اتصال به گاست‌پلیت' : 'Brace to Gusset'}</span>
            <span className="font-mono font-bold text-[#333333] dark:text-slate-100" dir="ltr">
              {isBolted 
                ? `${(input.braceBoltRows || 4) * (input.braceBoltCols || 2) * 2}x M${input.braceBoltDiameter || 20} (Gr ${input.braceBoltGrade || '8.8'})`
                : `جوش ${input.braceWeldSize || 8}mm (L=${input.braceWeldLength || 250}mm)`}
            </span>
          </div>
          <div className="industrial-inset p-2.5 rounded-lg">
            <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{lang === 'fa' ? 'جوش‌های قاب' : 'Frame Welds'}</span>
            <span className="font-mono font-bold text-[#333333] dark:text-slate-100" dir="ltr">
              تیر: {input.gussetBeamWeldSize || 8}mm | ستون: {input.gussetColumnWeldSize || 8}mm
            </span>
          </div>
        </div>
        <div className="px-4 py-2 bg-cyan-950/20 dark:bg-cyan-950/40 border-t border-cyan-800/20 flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 text-cyan-800 dark:text-cyan-300 font-bold">
            <Paintbrush className="w-3.5 h-3.5" />
            <span>{lang === 'fa' ? 'مساحت رنگ‌آمیزی و سندبلاست ورق گاست:' : 'Gusset Painting & Sandblasting Area:'}</span>
            <strong className="font-mono font-black">{surfaceInfo.totalSurfaceAreaM2.toFixed(2)} m²</strong>
          </span>
          <span className="font-mono text-slate-600 dark:text-slate-400 text-[10px]">
            ≈ {surfaceInfo.estimatedTotalPaintLiters.toFixed(1)} {lang === 'fa' ? 'لیتر رنگ مصرفی کارخانه' : 'Liters paint'}
          </span>
        </div>
      </div>
    );
  }

  const isAngle = input.connectionFamily === 'double_angle' || input.connectionFamily === 'seated' || input.connectionFamily === 'top_seat_angle';
  
  const getElementLabel = () => {
    switch (input.connectionFamily) {
      case 'top_seat_angle':
        return lang === 'fa' ? 'نبشی نشیمن و روسری' : (lang === 'ar' ? 'نبشي جلوس ورأسي' : (lang === 'tr' ? 'Üst ve Alt Köşebent' : 'Top & Seat Angle'));
      case 'seated':
        return lang === 'fa' ? 'نبشی نشیمن' : (lang === 'ar' ? 'نبشي جلوس' : (lang === 'tr' ? 'Oturma Köşebenti' : 'Seat Angle'));
      case 'double_angle':
        return lang === 'fa' ? 'نبشی جان' : (lang === 'ar' ? 'نبشي الجذع' : (lang === 'tr' ? 'Gövde Köşebenti' : 'Web Angles'));
      case 'single_plate':
        return lang === 'fa' ? 'ورق برشی جان' : (lang === 'ar' ? 'صفيحة الجذع' : (lang === 'tr' ? 'Gövde Plakası' : 'Shear Tab'));
      case 'end_plate':
        return lang === 'fa' ? 'ورق سرتیر' : (lang === 'ar' ? 'صفيحة طرفية' : (lang === 'tr' ? 'Uç Plakası' : 'End Plate'));
      default:
        return t('angleLabel', lang);
    }
  };

  const getElementValue = () => {
    if (isAngle) {
      const prefix = input.connectionFamily === 'double_angle' || input.connectionFamily === 'top_seat_angle' ? '2x ' : '';
      return `${prefix}${input.angleProfile.name}`;
    }
    return input.plateProfile.name;
  };

  return (
    <div className="mb-6 industrial-plate rounded-xl overflow-hidden shadow-sm">
      <div className="bg-[#e4e8ef]/80 dark:bg-slate-800/80 px-4 py-2.5 border-b border-[#b8bdc7] dark:border-slate-700 flex items-center justify-between">
        <h4 className="font-bold text-[#333333] dark:text-slate-100 text-xs uppercase tracking-wider">
          ⚙️ {t('connectionSpecs', lang)}
        </h4>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/60 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 font-bold border border-slate-300 dark:border-slate-700">
          {input.designCode === 'INBC' ? (lang === 'fa' ? 'مبحث دهم مقررات ملی' : 'INBC Part 10') : 'AISC 360-16'}
        </span>
      </div>
      <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
        <div className="industrial-inset p-2.5 rounded-lg">
          <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{t('columnLabel', lang)}</span>
          <span className="font-mono font-bold text-[#333333] dark:text-slate-100" dir="ltr">{input.columnProfile.name}</span>
        </div>
        <div className="industrial-inset p-2.5 rounded-lg">
          <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{t('beamLabel', lang)}</span>
          <span className="font-mono font-bold text-[#333333] dark:text-slate-100" dir="ltr">{input.beamProfile.name}</span>
        </div>
        <div className="industrial-inset p-2.5 rounded-lg">
          <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{getElementLabel()}</span>
          <span className="font-mono font-bold text-[#8C7326] dark:text-[#d6b659]" dir="ltr">{getElementValue()}</span>
        </div>
        <div className="industrial-inset p-2.5 rounded-lg">
          <span className="block text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold mb-1">{t('fasteningLabel', lang)}</span>
          {input.fasteningMethod === 'bolted' && input.bolt ? (
            <span className="font-mono font-bold text-[#333333] dark:text-slate-100" dir="ltr">
              {input.boltRows}x{input.boltCols} M{input.bolt.diameter} (Gr {input.bolt.grade})
            </span>
          ) : (
            <span className="font-mono font-bold text-rose-600 dark:text-rose-400" dir="ltr">
              {lang === 'fa' ? 'جوشی: ' : (lang === 'ar' ? 'لحام: ' : 'Weld: ')}a = {input.weldSize}mm, L = {input.weldLength}mm
            </span>
          )}
        </div>
      </div>
      <div className="px-4 py-2 bg-cyan-950/20 dark:bg-cyan-950/40 border-t border-cyan-800/20 flex items-center justify-between text-[11px]">
        <span className="flex items-center gap-1.5 text-cyan-800 dark:text-cyan-300 font-bold">
          <Paintbrush className="w-3.5 h-3.5" />
          <span>{lang === 'fa' ? 'مساحت رنگ‌آمیزی و سندبلاست قطعات:' : 'Painting & Sandblasting Area:'}</span>
          <strong className="font-mono font-black">{surfaceInfo.totalSurfaceAreaM2.toFixed(2)} m²</strong>
        </span>
        <span className="font-mono text-slate-600 dark:text-slate-400 text-[10px]">
          ≈ {surfaceInfo.estimatedTotalPaintLiters.toFixed(1)} {lang === 'fa' ? 'لیتر رنگ مصرفی کارخانه' : 'Liters paint'}
        </span>
      </div>
    </div>
  );
}
