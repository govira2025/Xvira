import React, { useState, useMemo } from 'react';
import { BuiltUpProfileData, Language, Profile } from '../types';
import { useAppStore } from '../store';
import { Box, Layers, BookmarkPlus, Trash2, Check, Sparkles, Sliders, Info, Ruler, Scale, CircleDot } from 'lucide-react';
import { t } from '../locales';
import { FormInput } from './FormInput';
import { GEOMETRY_CONSTRAINTS } from '../utils/validationRules';

interface CustomProfileEditorProps {
  target: 'column' | 'beam' | 'angle' | 'plate';
  value: BuiltUpProfileData | { h: number; b: number; t: number; name?: string };
  onChange: (val: any) => void;
  lang: Language;
}

export const CustomProfileEditor: React.FC<CustomProfileEditorProps> = ({
  target,
  value,
  onChange,
  lang
}) => {
  const { savedCustomProfiles, saveCustomProfile, deleteCustomProfile } = useAppStore();
  const [saveName, setSaveName] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);
  const [uniformThickness, setUniformThickness] = useState(
    target === 'column' ? (value as BuiltUpProfileData).tw === (value as BuiltUpProfileData).tf : false
  );
  const [isAsymmetric, setIsAsymmetric] = useState(
    Boolean((value as BuiltUpProfileData).b_bottom && (value as BuiltUpProfileData).b_bottom !== (value as BuiltUpProfileData).b)
  );

  const isAngle = target === 'angle';
  const isPlate = target === 'plate';
  const isMember = target === 'column' || target === 'beam';

  const memberValue = value as BuiltUpProfileData;
  const currentShape = isAngle ? 'Angle' : isPlate ? 'Plate' : (memberValue.shape || (target === 'column' ? 'Box' : 'PlateGirder'));

  // Calculate geometric and engineering section properties
  const properties = useMemo(() => {
    if (isAngle) {
      const v = value as { h: number; b: number; t: number };
      const h = Number(v.h) || 100;
      const b = Number(v.b) || 100;
      const tVal = Number(v.t) || 10;
      const areaMm2 = (h + b - tVal) * tVal;
      const areaCm2 = areaMm2 / 100;
      const weightKgM = areaCm2 * 0.785;
      return { areaCm2, weightKgM, IxCm4: 0, ZxCm3: 0 };
    }

    if (isPlate) {
      const v = value as { h: number; b: number; t: number };
      const h = Number(v.h) || 200;
      const tVal = Number(v.t) || 12;
      const areaMm2 = h * tVal;
      const areaCm2 = areaMm2 / 100;
      const weightKgM = areaCm2 * 0.785;
      const Ix = (tVal * Math.pow(h, 3)) / 12 / 10000;
      const Zx = (tVal * Math.pow(h, 2)) / 4 / 1000;
      return { areaCm2, weightKgM, IxCm4: Math.round(Ix), ZxCm3: Math.round(Zx) };
    }

    const h = Number(memberValue.h) || 300;
    const b = Number(memberValue.b) || 300;
    const tw = Number(memberValue.tw) || 12;
    const tf = Number(memberValue.tf) || 12;

    if (currentShape === 'Box') {
      // 4 plates: 2 flanges (b x tf) + 2 webs ((h - 2*tf) x tw)
      const clearH = Math.max(0, h - 2 * tf);
      const areaMm2 = 2 * (b * tf) + 2 * (clearH * tw);
      const areaCm2 = areaMm2 / 100;
      const weightKgM = areaCm2 * 0.785;
      // Moment of inertia: outer box minus inner box
      const innerB = Math.max(0, b - 2 * tw);
      const Ix = (b * Math.pow(h, 3) - innerB * Math.pow(clearH, 3)) / 12 / 10000;
      const Zx = (b * Math.pow(h, 2) - innerB * Math.pow(clearH, 2)) / 4 / 1000;
      return { areaCm2: Math.round(areaCm2 * 10) / 10, weightKgM: Math.round(weightKgM * 10) / 10, IxCm4: Math.round(Ix), ZxCm3: Math.round(Zx) };
    }

    if (currentShape === 'PlateGirder') {
      // 3 plates: 2 flanges (b x tf) + 1 web ((h - 2*tf) x tw)
      const clearH = Math.max(0, h - 2 * tf);
      const bBot = isAsymmetric ? (Number(memberValue.b_bottom) || b) : b;
      const tfBot = isAsymmetric ? (Number(memberValue.tf_bottom) || tf) : tf;
      const areaMm2 = (b * tf) + (bBot * tfBot) + (clearH * tw);
      const areaCm2 = areaMm2 / 100;
      const weightKgM = areaCm2 * 0.785;
      const Ix = (tw * Math.pow(clearH, 3) / 12 + 2 * (b * tf * Math.pow((h - tf) / 2, 2))) / 10000;
      const Zx = (b * tf * (h - tf) + 0.25 * tw * Math.pow(clearH, 2)) / 1000;
      return { areaCm2: Math.round(areaCm2 * 10) / 10, weightKgM: Math.round(weightKgM * 10) / 10, IxCm4: Math.round(Ix), ZxCm3: Math.round(Zx) };
    }

    if (currentShape === '2UNP') {
      // 2 standard channel approximations
      const areaMm2 = 2 * (2 * b * tf + (h - 2 * tf) * tw);
      const areaCm2 = areaMm2 / 100;
      const weightKgM = areaCm2 * 0.785;
      const Ix = 2 * ((tw * Math.pow(h - 2 * tf, 3) / 12) + 2 * (b * tf * Math.pow((h - tf) / 2, 2))) / 10000;
      const Zx = 2 * (b * tf * (h - tf) + 0.25 * tw * Math.pow(h - 2 * tf, 2)) / 1000;
      return { areaCm2: Math.round(areaCm2 * 10) / 10, weightKgM: Math.round(weightKgM * 10) / 10, IxCm4: Math.round(Ix), ZxCm3: Math.round(Zx) };
    }

    if (currentShape === 'Pipe') {
      const d = h;
      const tVal = tw;
      const areaMm2 = Math.PI * (Math.pow(d / 2, 2) - Math.pow((d - 2 * tVal) / 2, 2));
      const areaCm2 = areaMm2 / 100;
      const weightKgM = areaCm2 * 0.785;
      const Ix = (Math.PI / 64) * (Math.pow(d, 4) - Math.pow(d - 2 * tVal, 4)) / 10000;
      const Zx = (Math.PI / 32) * (Math.pow(d, 4) - Math.pow(d - 2 * tVal, 4)) / d / 1000;
      return { areaCm2: Math.round(areaCm2 * 10) / 10, weightKgM: Math.round(weightKgM * 10) / 10, IxCm4: Math.round(Ix), ZxCm3: Math.round(Zx) };
    }

    // Default fallback
    const areaCm2 = (2 * b * tf + (h - 2 * tf) * tw) / 100;
    return { areaCm2: Math.round(areaCm2 * 10) / 10, weightKgM: Math.round(areaCm2 * 0.785 * 10) / 10, IxCm4: 0, ZxCm3: 0 };
  }, [value, isAngle, isPlate, currentShape, memberValue, isAsymmetric]);

  // Handler for member dimension updates
  const handleUpdate = (field: string, val: any) => {
    const num = typeof val === 'number' ? val : Number(val);
    if (isNaN(num) || num <= 0) return; // Guard against 0, NaN or negative values

    if (isAngle || isPlate) {
      onChange({
        ...value,
        [field]: num,
        name: isAngle ? `L ${field === 'h' ? num : (value as any).h}x${field === 'b' ? num : (value as any).b}x${field === 't' ? num : (value as any).t}`
                      : `PL ${field === 'h' ? num : (value as any).h}x${field === 't' ? num : (value as any).t}`
      });
      return;
    }

    const updated = { ...memberValue, [field]: num };
    if (uniformThickness && (field === 'tw' || field === 'tf')) {
      updated.tw = num;
      updated.tf = num;
    }
    if (field === 'b' && !isAsymmetric) {
      updated.b_bottom = num;
    }
    if (field === 'tf' && !isAsymmetric) {
      updated.tf_bottom = num;
    }

    // Auto generate tag name
    if (updated.shape === 'Box') {
      updated.name = updated.tw === updated.tf 
        ? `BOX ${updated.h}x${updated.b}x${updated.tw}`
        : `BOX ${updated.h}x${updated.b}x${updated.tw}x${updated.tf}`;
    } else if (updated.shape === 'PlateGirder') {
      updated.name = `PG ${updated.h}x${updated.b}x${updated.tw}x${updated.tf}`;
    } else if (updated.shape === '2UNP') {
      updated.name = `2UNP ${updated.h} (${updated.b}w)`;
    } else if (updated.shape === 'Pipe') {
      updated.name = `PIPE D${updated.h}x${updated.tw}`;
    } else {
      updated.name = `CUSTOM ${updated.h}x${updated.b}`;
    }

    onChange(updated);
  };

  const handleShapeChange = (shape: BuiltUpProfileData['shape']) => {
    let defaults = { ...memberValue, shape };
    if (shape === 'Box') {
      defaults = { ...defaults, h: 300, b: 300, tw: 12, tf: 12, name: 'BOX 300x300x12' };
    } else if (shape === 'PlateGirder') {
      defaults = { ...defaults, h: 400, b: 200, tw: 8, tf: 12, name: 'PG 400x200x8x12' };
    } else if (shape === '2UNP') {
      defaults = { ...defaults, h: 200, b: 150, tw: 8.5, tf: 11.5, name: '2UNP 200 (Boxed)' };
    } else if (shape === 'Pipe') {
      defaults = { ...defaults, h: 250, b: 250, tw: 10, tf: 10, name: 'PIPE D250x10' };
    }
    onChange(defaults);
  };

  const handleSaveToLibrary = () => {
    const defaultTag = isAngle 
      ? `L ${(value as any).h}x${(value as any).b}x${(value as any).t}`
      : isPlate 
        ? `PL ${(value as any).h}x${(value as any).t}`
        : memberValue.name || `${currentShape} ${memberValue.h}x${memberValue.b}`;
    
    const finalName = saveName.trim() || defaultTag;
    const newProfile: Profile = {
      id: `saved-${Date.now()}`,
      name: finalName,
      category: 'built-up',
      type: (isAngle ? 'Angle' : isPlate ? 'Plate' : currentShape) as any,
      h: Number((value as any).h) || 300,
      b: Number((value as any).b) || 300,
      tw: Number((value as any).tw ?? (value as any).t) || 10,
      tf: Number((value as any).tf ?? (value as any).t) || 10,
      b_bottom: (value as any).b_bottom,
      tf_bottom: (value as any).tf_bottom
    };
    saveCustomProfile(newProfile);
    setShowSaveInput(false);
    setSaveName('');
  };

  // Quick preset templates
  const presets = useMemo(() => {
    if (target === 'column') {
      return [
        { label: 'BOX 250x250x10', data: { shape: 'Box', h: 250, b: 250, tw: 10, tf: 10, name: 'BOX 250x250x10' } },
        { label: 'BOX 300x300x12', data: { shape: 'Box', h: 300, b: 300, tw: 12, tf: 12, name: 'BOX 300x300x12' } },
        { label: 'BOX 350x350x10x15', data: { shape: 'Box', h: 350, b: 350, tw: 10, tf: 15, name: 'BOX 350x350x10x15' } },
        { label: 'BOX 400x400x15', data: { shape: 'Box', h: 400, b: 400, tw: 15, tf: 15, name: 'BOX 400x400x15' } },
        { label: '2UNP 200 Boxed', data: { shape: '2UNP', h: 200, b: 160, tw: 8.5, tf: 11.5, name: '2UNP 200 (Boxed)' } },
      ];
    }
    if (target === 'beam') {
      return [
        { label: 'PG 350x160x8x12', data: { shape: 'PlateGirder', h: 350, b: 160, tw: 8, tf: 12, name: 'PG 350x160x8x12' } },
        { label: 'PG 400x200x8x15', data: { shape: 'PlateGirder', h: 400, b: 200, tw: 8, tf: 15, name: 'PG 400x200x8x15' } },
        { label: 'PG 500x200x10x20', data: { shape: 'PlateGirder', h: 500, b: 200, tw: 10, tf: 20, name: 'PG 500x200x10x20' } },
        { label: 'BOX 300x200x10', data: { shape: 'Box', h: 300, b: 200, tw: 10, tf: 10, name: 'BOX 300x200x10' } },
      ];
    }
    if (target === 'angle') {
      return [
        { label: 'L 90x90x9', data: { h: 90, b: 90, t: 9, name: 'L 90x90x9' } },
        { label: 'L 100x100x10', data: { h: 100, b: 100, t: 10, name: 'L 100x100x10' } },
        { label: 'L 120x120x12', data: { h: 120, b: 120, t: 12, name: 'L 120x120x12' } },
        { label: 'L 150x100x10', data: { h: 150, b: 100, t: 10, name: 'L 150x100x10' } },
      ];
    }
    return [
      { label: 'PL 180x12', data: { h: 180, b: 150, t: 12, name: 'PL 180x12' } },
      { label: 'PL 220x14', data: { h: 220, b: 150, t: 14, name: 'PL 220x14' } },
      { label: 'PL 250x16', data: { h: 250, b: 150, t: 16, name: 'PL 250x16' } },
    ];
  }, [target]);

  // Section shape options for columns / beams
  const shapeOptions = [
    { id: 'Box', label: t('boxShapeDesc', lang), icon: Box },
    { id: 'PlateGirder', label: t('plateGirderDesc', lang), icon: Layers },
    { id: '2UNP', label: t('doubleChannelDesc', lang), icon: Sliders },
    { id: 'Pipe', label: t('customPipeDesc', lang), icon: CircleDot }
  ];

  return (
    <div className="w-full space-y-4 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 p-4 border border-slate-200 dark:border-slate-800">
      {/* Header with Shape Selection */}
      {isMember && (
        <div>
          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
            {t('customSectionType', lang)}
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {shapeOptions.map((opt) => {
              const Icon = opt.icon;
              const isSelected = currentShape === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleShapeChange(opt.id as any)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-lg border text-center transition-all ${
                    isSelected
                      ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/50 dark:border-blue-500 dark:text-blue-300 shadow-xs'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  <Icon className={`w-5 h-5 mb-1 ${isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`} />
                  <span className="text-[11px] font-bold leading-tight">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Grid: Inputs + Interactive Visual Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Left Column: Dimension Inputs */}
        <div className="lg:col-span-7 space-y-3">
          {isAngle ? (
            <div className="grid grid-cols-3 gap-2">
              <FormInput
                label={t('leg1H', lang)}
                unit="mm"
                min={30}
                max={300}
                value={(value as any).h || 100}
                onChange={(val) => handleUpdate('h', val)}
                lang={lang}
              />
              <FormInput
                label={t('leg2B', lang)}
                unit="mm"
                min={30}
                max={300}
                value={(value as any).b || 100}
                onChange={(val) => handleUpdate('b', val)}
                lang={lang}
              />
              <FormInput
                label={t('thickT', lang)}
                unit="mm"
                min={3}
                max={40}
                value={(value as any).t || 10}
                onChange={(val) => handleUpdate('t', val)}
                lang={lang}
              />
            </div>
          ) : isPlate ? (
            <div className="grid grid-cols-3 gap-2">
              <FormInput
                label={t('lengthHPlate', lang)}
                unit="mm"
                min={50}
                max={800}
                value={(value as any).h || 200}
                onChange={(val) => handleUpdate('h', val)}
                lang={lang}
              />
              <FormInput
                label={t('widthBPlate', lang)}
                unit="mm"
                min={40}
                max={600}
                value={(value as any).b || 150}
                onChange={(val) => handleUpdate('b', val)}
                lang={lang}
              />
              <FormInput
                label={t('thickT', lang)}
                unit="mm"
                min={3}
                max={60}
                value={(value as any).t || 12}
                onChange={(val) => handleUpdate('t', val)}
                lang={lang}
              />
            </div>
          ) : (
            <>
              {/* Member Dimension Inputs with Strict Constraint Validation */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <FormInput
                  label={currentShape === 'Pipe' ? t('outerDiaD', lang) : t('depthHLabel', lang)}
                  unit="mm"
                  min={GEOMETRY_CONSTRAINTS.depth.min}
                  max={GEOMETRY_CONSTRAINTS.depth.max}
                  value={memberValue.h || 300}
                  onChange={(val) => handleUpdate('h', val)}
                  lang={lang}
                />

                {currentShape !== 'Pipe' && (
                  <FormInput
                    label={t('widthBLabel', lang)}
                    unit="mm"
                    min={GEOMETRY_CONSTRAINTS.width.min}
                    max={GEOMETRY_CONSTRAINTS.width.max}
                    value={memberValue.b || 300}
                    onChange={(val) => handleUpdate('b', val)}
                    lang={lang}
                  />
                )}

                <FormInput
                  label={currentShape === 'Box' 
                    ? t('webWallTw', lang)
                    : currentShape === 'Pipe'
                      ? t('pipeWallThick', lang)
                      : t('webTw', lang)}
                  unit="mm"
                  min={GEOMETRY_CONSTRAINTS.webThickness.min}
                  max={GEOMETRY_CONSTRAINTS.webThickness.max}
                  value={memberValue.tw || 12}
                  onChange={(val) => handleUpdate('tw', val)}
                  lang={lang}
                />

                {currentShape !== 'Pipe' && (
                  <FormInput
                    label={t('flangeTfLabel', lang)}
                    unit="mm"
                    min={GEOMETRY_CONSTRAINTS.flangeThickness.min}
                    max={GEOMETRY_CONSTRAINTS.flangeThickness.max}
                    disabled={uniformThickness && currentShape === 'Box'}
                    value={memberValue.tf || 12}
                    onChange={(val) => handleUpdate('tf', val)}
                    lang={lang}
                  />
                )}
              </div>

              {/* Box Uniform Thickness Toggle */}
              {currentShape === 'Box' && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id={`uniform-thk-${target}`}
                    checked={uniformThickness}
                    onChange={(e) => {
                      setUniformThickness(e.target.checked);
                      if (e.target.checked) {
                        handleUpdate('tf', memberValue.tw);
                      }
                    }}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor={`uniform-thk-${target}`} className="text-xs text-slate-600 dark:text-slate-400 select-none cursor-pointer">
                    {t('uniformThicknessLabel', lang)}
                  </label>
                </div>
              )}

              {/* Asymmetric Flange Option for Plate Girders */}
              {currentShape === 'PlateGirder' && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id={`asymm-${target}`}
                      checked={isAsymmetric}
                      onChange={(e) => {
                        setIsAsymmetric(e.target.checked);
                        if (!e.target.checked) {
                          handleUpdate('b_bottom', memberValue.b);
                          handleUpdate('tf_bottom', memberValue.tf);
                        }
                      }}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor={`asymm-${target}`} className="text-xs text-slate-600 dark:text-slate-400 select-none cursor-pointer">
                      {t('asymmetricFlangeLabel', lang)}
                    </label>
                  </div>

                  {isAsymmetric && (
                    <div className="grid grid-cols-2 gap-2 bg-blue-50/50 dark:bg-blue-950/20 p-2 rounded-lg border border-blue-200 dark:border-blue-900">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">
                          {t('bottomFlangeWidthB', lang)}
                        </label>
                        <input
                          type="number"
                          value={memberValue.b_bottom || memberValue.b}
                          onChange={(e) => handleUpdate('b_bottom', e.target.value)}
                          className="w-full px-2 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">
                          {t('bottomFlangeThickT', lang)}
                        </label>
                        <input
                          type="number"
                          value={memberValue.tf_bottom || memberValue.tf}
                          onChange={(e) => handleUpdate('tf_bottom', e.target.value)}
                          className="w-full px-2 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-xs font-mono"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Quick Presets Bar */}
          <div className="pt-2">
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              {t('commonPresets', lang)}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onChange({ ...p.data, id: `preset-${idx}` })}
                  className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-[10px] font-mono text-slate-700 dark:text-slate-300 hover:text-blue-600 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Schematic Canvas Preview */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="w-full flex items-center justify-between text-[11px] font-bold text-slate-500 mb-2 border-b border-slate-100 dark:border-slate-800 pb-1.5">
            <span className="flex items-center gap-1">
              <Ruler className="w-3.5 h-3.5 text-blue-600" />
              {t('crossSectionGeometry', lang)}
            </span>
            <span className="font-mono text-blue-600 dark:text-blue-400">
              {(value as any).name || (isMember ? `${currentShape} ${memberValue.h}x${memberValue.b}` : 'Custom Section')}
            </span>
          </div>

          {/* SVG Canvas */}
          <div className="w-full h-36 flex items-center justify-center relative">
            <svg viewBox="0 0 200 160" className="w-full h-full max-h-36">
              {/* Background grid */}
              <defs>
                <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" className="text-slate-100 dark:text-slate-900" strokeWidth="0.5" />
                </pattern>
              </defs>
              <rect width="200" height="160" fill="url(#grid)" />

              {/* Dynamic SVG Shapes */}
              {currentShape === 'Box' && (
                <g transform="translate(100, 80)">
                  {/* Outer Box */}
                  <rect x="-45" y="-55" width="90" height="110" fill="#3b82f6" fillOpacity="0.15" stroke="#2563eb" strokeWidth="3" rx="2" />
                  {/* Inner Hollow */}
                  <rect x="-35" y="-43" width="70" height="86" fill="#ffffff" className="dark:fill-slate-950" stroke="#2563eb" strokeWidth="1.5" strokeDasharray="3 2" rx="1" />
                  {/* Dimension markers */}
                  <text x="52" y="5" textAnchor="start" className="text-[9px] font-mono fill-slate-500 font-bold">H={memberValue.h}</text>
                  <text x="0" y="-62" textAnchor="middle" className="text-[9px] font-mono fill-slate-500 font-bold">B={memberValue.b}</text>
                  <text x="0" y="4" textAnchor="middle" className="text-[8px] font-mono fill-blue-600 font-bold">tw={memberValue.tw} | tf={memberValue.tf}</text>
                </g>
              )}

              {currentShape === 'PlateGirder' && (
                <g transform="translate(100, 80)">
                  {/* Top Flange */}
                  <rect x="-40" y="-55" width="80" height="12" fill="#3b82f6" stroke="#2563eb" strokeWidth="1.5" rx="1" />
                  {/* Web */}
                  <rect x="-4" y="-43" width="8" height="86" fill="#60a5fa" stroke="#2563eb" strokeWidth="1.5" />
                  {/* Bottom Flange */}
                  <rect x="-40" y="43" width="80" height="12" fill="#3b82f6" stroke="#2563eb" strokeWidth="1.5" rx="1" />
                  {/* Dimension markers */}
                  <text x="48" y="5" textAnchor="start" className="text-[9px] font-mono fill-slate-500 font-bold">H={memberValue.h}</text>
                  <text x="0" y="-62" textAnchor="middle" className="text-[9px] font-mono fill-slate-500 font-bold">B={memberValue.b}</text>
                  <text x="-12" y="5" textAnchor="end" className="text-[8px] font-mono fill-blue-600 font-bold">tw={memberValue.tw}</text>
                </g>
              )}

              {currentShape === '2UNP' && (
                <g transform="translate(100, 80)">
                  {/* Left Channel */}
                  <path d="M -35 -50 L -45 -50 L -45 50 L -35 50 L -35 40 L -40 40 L -40 -40 L -35 -40 Z" fill="#3b82f6" stroke="#2563eb" strokeWidth="1.5" />
                  {/* Right Channel */}
                  <path d="M 35 -50 L 45 -50 L 45 50 L 35 50 L 35 40 L 40 40 L 40 -40 L 35 -40 Z" fill="#3b82f6" stroke="#2563eb" strokeWidth="1.5" />
                  {/* Batten / Lacing line */}
                  <line x1="-35" y1="-20" x2="35" y2="-20" stroke="#94a3b8" strokeWidth="2" strokeDasharray="2 2" />
                  <line x1="-35" y1="20" x2="35" y2="20" stroke="#94a3b8" strokeWidth="2" strokeDasharray="2 2" />
                  <text x="52" y="5" textAnchor="start" className="text-[9px] font-mono fill-slate-500 font-bold">H={memberValue.h}</text>
                  <text x="0" y="-58" textAnchor="middle" className="text-[9px] font-mono fill-slate-500 font-bold">B={memberValue.b}</text>
                </g>
              )}

              {currentShape === 'Pipe' && (
                <g transform="translate(100, 80)">
                  <circle cx="0" cy="0" r="48" fill="#3b82f6" fillOpacity="0.15" stroke="#2563eb" strokeWidth="2" />
                  <circle cx="0" cy="0" r="40" fill="#ffffff" className="dark:fill-slate-950" stroke="#2563eb" strokeWidth="1.5" />
                  <text x="0" y="-5" textAnchor="middle" className="text-[9px] font-mono fill-blue-600 font-bold">D={memberValue.h}</text>
                  <text x="0" y="10" textAnchor="middle" className="text-[8px] font-mono fill-slate-500">t={memberValue.tw}mm</text>
                </g>
              )}

              {isAngle && (
                <g transform="translate(100, 80)">
                  <path d="M -35 -45 L -25 -45 L -25 35 L 45 35 L 45 45 L -35 45 Z" fill="#3b82f6" stroke="#2563eb" strokeWidth="2" />
                  <text x="-40" y="0" textAnchor="end" className="text-[9px] font-mono fill-slate-500 font-bold">H={(value as any).h}</text>
                  <text x="5" y="58" textAnchor="middle" className="text-[9px] font-mono fill-slate-500 font-bold">B={(value as any).b}</text>
                  <text x="-10" y="-10" textAnchor="middle" className="text-[8px] font-mono fill-blue-600 font-bold">t={(value as any).t}</text>
                </g>
              )}

              {isPlate && (
                <g transform="translate(100, 80)">
                  <rect x="-15" y="-55" width="30" height="110" fill="#3b82f6" stroke="#2563eb" strokeWidth="2" rx="2" />
                  <text x="25" y="5" textAnchor="start" className="text-[9px] font-mono fill-slate-500 font-bold">H={(value as any).h}</text>
                  <text x="0" y="-62" textAnchor="middle" className="text-[9px] font-mono fill-blue-600 font-bold">t={(value as any).t}mm</text>
                </g>
              )}
            </svg>
          </div>

          {/* Real-time Engineering Section Properties Bar */}
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <div className="bg-slate-50 dark:bg-slate-900 p-1.5 rounded">
              <span className="block text-[8px] font-bold text-slate-400 uppercase">{t('areaA', lang)}</span>
              <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">{properties.areaCm2} cm²</span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900 p-1.5 rounded">
              <span className="block text-[8px] font-bold text-slate-400 uppercase">{t('linearWeightW', lang)}</span>
              <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">{properties.weightKgM} kg/m</span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900 p-1.5 rounded">
              <span className="block text-[8px] font-bold text-slate-400 uppercase">Ix (cm⁴)</span>
              <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">{properties.IxCm4 || '—'}</span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900 p-1.5 rounded">
              <span className="block text-[8px] font-bold text-slate-400 uppercase">Zx (cm³)</span>
              <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">{properties.ZxCm3 || '—'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Save to Custom Profile Library Action */}
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        {!showSaveInput ? (
          <button
            type="button"
            onClick={() => setShowSaveInput(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 transition-colors"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-blue-600" />
            <span>{t('saveToLibrary', lang)}</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              placeholder={t('customSectionNamePlaceholder', lang)}
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              className="px-2.5 py-1 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            />
            <button
              type="button"
              onClick={handleSaveToLibrary}
              className="flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t('confirmSave', lang)}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSaveInput(false)}
              className="px-2 py-1 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            >
              {t('cancel', lang)}
            </button>
          </div>
        )}

        {/* Saved Library Quick Picker */}
        {savedCustomProfiles && savedCustomProfiles.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase">
              {t('mySections', lang)}
            </span>
            <select
              className="px-2 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs font-mono text-slate-700 dark:text-slate-300"
              onChange={(e) => {
                const found = savedCustomProfiles.find(p => p.id === e.target.value);
                if (found) {
                  onChange({
                    shape: found.type,
                    h: found.h,
                    b: found.b,
                    tw: found.tw,
                    tf: found.tf || found.tw,
                    name: found.name,
                    b_bottom: found.b_bottom,
                    tf_bottom: found.tf_bottom
                  });
                }
              }}
              defaultValue=""
            >
              <option value="" disabled>{t('loadSaved', lang)}</option>
              {savedCustomProfiles.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name} ({sp.h}x{sp.b})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
};
