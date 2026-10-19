import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calculator, ArrowLeftRight, Shapes, X, Copy, Check, RotateCcw, 
  Trash2, CornerDownLeft, Sparkles, Scale, Info, Layers, ChevronDown
} from 'lucide-react';
import { Language } from '../../types';
import { SectionHelpButton } from '../common/SectionHelpButton';

interface EngineeringCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

// -------------------------------------------------------------
// TAB 1: SCIENTIFIC CALCULATOR CONSTANTS & HELPERS
// -------------------------------------------------------------
interface CalcHistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: Date;
}

// -------------------------------------------------------------
// TAB 2: UNIT CONVERTER DEFINITIONS
// -------------------------------------------------------------
type UnitCategory = 'force' | 'moment' | 'stress' | 'length' | 'inertia' | 'mass';

interface UnitDefinition {
  id: string;
  label: string;
  symbol: string;
  toBase: (val: number) => number;
  fromBase: (baseVal: number) => number;
}

// Base units:
// Force: N
// Moment: N·m
// Stress: MPa (N/mm²)
// Length: mm
// Inertia: mm⁴
// Mass/Weight: kg (or kg/m for linear weight)
const UNIT_CATEGORIES: Record<UnitCategory, {
  name: { fa: string; en: string };
  icon: string;
  baseUnit: string;
  units: UnitDefinition[];
  standardEquivalences: { fa: string; en: string }[];
}> = {
  force: {
    name: { fa: 'نیرو (Force)', en: 'Force' },
    icon: '⚡',
    baseUnit: 'N',
    units: [
      { id: 'kN', label: 'کیلونیوتن (kN)', symbol: 'kN', toBase: v => v * 1000, fromBase: v => v / 1000 },
      { id: 'ton', label: 'تن‌نیرو (tonf / Metric Ton)', symbol: 'tonf', toBase: v => v * 9806.65, fromBase: v => v / 9806.65 },
      { id: 'kgf', label: 'کیلوگرم‌نیرو (kgf)', symbol: 'kgf', toBase: v => v * 9.80665, fromBase: v => v / 9.80665 },
      { id: 'kip', label: 'کیپ آمریکایی (kip)', symbol: 'kip', toBase: v => v * 4448.2216, fromBase: v => v / 4448.2216 },
      { id: 'N', label: 'نیوتن (N)', symbol: 'N', toBase: v => v, fromBase: v => v },
      { id: 'lbf', label: 'پوند‌نیرو (lbf)', symbol: 'lbf', toBase: v => v * 4.44822, fromBase: v => v / 4.44822 }
    ],
    standardEquivalences: [
      { fa: '1 kN ≈ 101.97 kgf ≈ 0.10197 tonf ≈ 0.2248 kip', en: '1 kN ≈ 101.97 kgf ≈ 0.10197 tonf ≈ 0.2248 kip' },
      { fa: '1 tonf = 1000 kgf = 9.80665 kN ≈ 2.2046 kip', en: '1 tonf = 1000 kgf = 9.80665 kN ≈ 2.2046 kip' },
      { fa: '1 kip = 1000 lbf ≈ 4.4482 kN ≈ 453.59 kgf', en: '1 kip = 1000 lbf ≈ 4.4482 kN ≈ 453.59 kgf' }
    ]
  },
  moment: {
    name: { fa: 'لنگر خمش (Moment)', en: 'Moment' },
    icon: '🔄',
    baseUnit: 'N·m',
    units: [
      { id: 'kN.m', label: 'کیلونیوتن متر (kN·m)', symbol: 'kN·m', toBase: v => v * 1000, fromBase: v => v / 1000 },
      { id: 'ton.m', label: 'تن‌متر (tonf·m)', symbol: 'tonf·m', toBase: v => v * 9806.65, fromBase: v => v / 9806.65 },
      { id: 'kgf.m', label: 'کیلوگرم‌متر (kgf·m)', symbol: 'kgf·m', toBase: v => v * 9.80665, fromBase: v => v / 9.80665 },
      { id: 'kip.ft', label: 'کیپ‌فوت (kip·ft)', symbol: 'kip·ft', toBase: v => v * 1355.8179, fromBase: v => v / 1355.8179 },
      { id: 'kip.in', label: 'کیپ‌اینچ (kip·in)', symbol: 'kip·in', toBase: v => v * 112.9848, fromBase: v => v / 112.9848 },
      { id: 'N.m', label: 'نیوتن متر (N·m)', symbol: 'N·m', toBase: v => v, fromBase: v => v }
    ],
    standardEquivalences: [
      { fa: '1 tonf·m = 1000 kgf·m ≈ 9.80665 kN·m ≈ 7.233 kip·ft', en: '1 tonf·m = 1000 kgf·m ≈ 9.80665 kN·m ≈ 7.233 kip·ft' },
      { fa: '1 kN·m ≈ 0.10197 tonf·m ≈ 101.97 kgf·m ≈ 0.73756 kip·ft', en: '1 kN·m ≈ 0.10197 tonf·m ≈ 101.97 kgf·m ≈ 0.73756 kip·ft' },
      { fa: '1 kip·ft = 12 kip·in ≈ 1.3558 kN·m ≈ 0.13825 tonf·m', en: '1 kip·ft = 12 kip·in ≈ 1.3558 kN·m ≈ 0.13825 tonf·m' }
    ]
  },
  stress: {
    name: { fa: 'تنش و فشار (Stress)', en: 'Stress & Pressure' },
    icon: '📊',
    baseUnit: 'MPa',
    units: [
      { id: 'MPa', label: 'مگاپاسکال (MPa = N/mm²)', symbol: 'MPa', toBase: v => v, fromBase: v => v },
      { id: 'kg_cm2', label: 'کیلوگرم بر سانتی‌متر مربع (kgf/cm²)', symbol: 'kg/cm²', toBase: v => v * 0.0980665, fromBase: v => v / 0.0980665 },
      { id: 'ksi', label: 'کیلوپوند بر اینچ مربع (ksi)', symbol: 'ksi', toBase: v => v * 6.894757, fromBase: v => v / 6.894757 },
      { id: 'psi', label: 'پوند بر اینچ مربع (psi)', symbol: 'psi', toBase: v => v * 0.006894757, fromBase: v => v / 0.006894757 },
      { id: 'GPa', label: 'گیگاپاسکال (GPa = kN/mm²)', symbol: 'GPa', toBase: v => v * 1000, fromBase: v => v / 1000 },
      { id: 'bar', label: 'بار (bar)', symbol: 'bar', toBase: v => v * 0.1, fromBase: v => v / 0.1 }
    ],
    standardEquivalences: [
      { fa: '1 MPa = 10.197 kgf/cm² ≈ 0.14504 ksi = 145.04 psi = 10 bar', en: '1 MPa = 10.197 kgf/cm² ≈ 0.14504 ksi = 145.04 psi = 10 bar' },
      { fa: '1 ksi = 1000 psi ≈ 6.8948 MPa ≈ 70.307 kgf/cm²', en: '1 ksi = 1000 psi ≈ 6.8948 MPa ≈ 70.307 kgf/cm²' },
      { fa: '1 kgf/cm² ≈ 0.09807 MPa ≈ 14.223 psi ≈ 0.01422 ksi', en: '1 kgf/cm² ≈ 0.09807 MPa ≈ 14.223 psi ≈ 0.01422 ksi' }
    ]
  },
  length: {
    name: { fa: 'طول و ابعاد (Length)', en: 'Length' },
    icon: '📏',
    baseUnit: 'mm',
    units: [
      { id: 'mm', label: 'میلی‌متر (mm)', symbol: 'mm', toBase: v => v, fromBase: v => v },
      { id: 'cm', label: 'سانتی‌متر (cm)', symbol: 'cm', toBase: v => v * 10, fromBase: v => v / 10 },
      { id: 'm', label: 'متر (m)', symbol: 'm', toBase: v => v * 1000, fromBase: v => v / 1000 },
      { id: 'in', label: 'اینچ (inch)', symbol: 'in', toBase: v => v * 25.4, fromBase: v => v / 25.4 },
      { id: 'ft', label: 'فوت (feet)', symbol: 'ft', toBase: v => v * 304.8, fromBase: v => v / 304.8 }
    ],
    standardEquivalences: [
      { fa: '1 in = 25.4 mm = 2.54 cm', en: '1 in = 25.4 mm = 2.54 cm' },
      { fa: '1 ft = 12 in = 304.8 mm = 30.48 cm ≈ 0.3048 m', en: '1 ft = 12 in = 304.8 mm = 30.48 cm ≈ 0.3048 m' },
      { fa: '1 m = 100 cm = 1000 mm ≈ 39.37 in ≈ 3.2808 ft', en: '1 m = 100 cm = 1000 mm ≈ 39.37 in ≈ 3.2808 ft' }
    ]
  },
  inertia: {
    name: { fa: 'ممان اینرسی (Inertia)', en: 'Moment of Inertia' },
    icon: '📐',
    baseUnit: 'mm4',
    units: [
      { id: 'cm4', label: 'سانتی‌متر به توان چهار (cm⁴)', symbol: 'cm⁴', toBase: v => v * 10000, fromBase: v => v / 10000 },
      { id: 'mm4', label: 'میلی‌متر به توان چهار (mm⁴)', symbol: 'mm⁴', toBase: v => v, fromBase: v => v },
      { id: 'in4', label: 'اینچ به توان چهار (in⁴)', symbol: 'in⁴', toBase: v => v * 416231.4256, fromBase: v => v / 416231.4256 },
      { id: 'm4', label: 'متر به توان چهار (m⁴)', symbol: 'm⁴', toBase: v => v * 1e12, fromBase: v => v / 1e12 }
    ],
    standardEquivalences: [
      { fa: '1 cm⁴ = 10,000 mm⁴ ≈ 0.024025 in⁴ = 10⁻⁸ m⁴', en: '1 cm⁴ = 10,000 mm⁴ ≈ 0.024025 in⁴ = 10⁻⁸ m⁴' },
      { fa: '1 in⁴ ≈ 41.623 cm⁴ = 416,231 mm⁴', en: '1 in⁴ ≈ 41.623 cm⁴ = 416,231 mm⁴' },
      { fa: '1 m⁴ = 10⁸ cm⁴ = 10¹² mm⁴ ≈ 2,402,510 in⁴', en: '1 m⁴ = 10⁸ cm⁴ = 10¹² mm⁴ ≈ 2,402,510 in⁴' }
    ]
  },
  mass: {
    name: { fa: 'وزن و جرم (Mass & Weight)', en: 'Mass & Weight' },
    icon: '⚖️',
    baseUnit: 'kg',
    units: [
      { id: 'kg', label: 'کیلوگرم (kg)', symbol: 'kg', toBase: v => v, fromBase: v => v },
      { id: 'ton_mass', label: 'تن متریک (ton)', symbol: 't', toBase: v => v * 1000, fromBase: v => v / 1000 },
      { id: 'lb', label: 'پوند جرم (lb)', symbol: 'lb', toBase: v => v * 0.45359237, fromBase: v => v / 0.45359237 },
      { id: 'kg_m', label: 'کیلوگرم بر متر (kg/m)', symbol: 'kg/m', toBase: v => v, fromBase: v => v },
      { id: 'lb_ft', label: 'پوند بر فوت (lb/ft)', symbol: 'lb/ft', toBase: v => v * 1.48816, fromBase: v => v / 1.48816 }
    ],
    standardEquivalences: [
      { fa: '1 kg ≈ 2.20462 lb | 1 ton = 1000 kg', en: '1 kg ≈ 2.20462 lb | 1 ton = 1000 kg' },
      { fa: '1 lb/ft ≈ 1.4882 kg/m | 1 kg/m ≈ 0.67197 lb/ft', en: '1 lb/ft ≈ 1.4882 kg/m | 1 kg/m ≈ 0.67197 lb/ft' }
    ]
  }
};

// -------------------------------------------------------------
// TAB 3: SECTION PROPERTIES CALCULATION ENGINES
// -------------------------------------------------------------
type SectionType = 'i_beam' | 'box' | 'double_unp';

interface SectionPropertiesResult {
  areaCm2: number;
  weightKgM: number;
  IxCm4: number;
  IyCm4: number;
  SxCm3: number;
  SyCm3: number;
  rxCm: number;
  ryCm: number;
  // Raw geometry for rendering
  h: number;
  b: number;
  tw: number;
  tf: number;
  gap?: number;
}

// UNP Standard Catalog presets (European standard UPN / DIN 1026)
const UNP_PRESETS: Record<string, { h: number; b: number; tw: number; tf: number }> = {
  'UNP 80': { h: 80, b: 45, tw: 6.0, tf: 8.0 },
  'UNP 100': { h: 100, b: 50, tw: 6.0, tf: 8.5 },
  'UNP 120': { h: 120, b: 55, tw: 7.0, tf: 9.0 },
  'UNP 140': { h: 140, b: 60, tw: 7.0, tf: 10.0 },
  'UNP 160': { h: 160, b: 65, tw: 7.5, tf: 10.5 },
  'UNP 180': { h: 180, b: 70, tw: 8.0, tf: 11.0 },
  'UNP 200': { h: 200, b: 75, tw: 8.5, tf: 11.5 },
  'UNP 220': { h: 220, b: 80, tw: 9.0, tf: 12.5 },
  'UNP 240': { h: 240, b: 85, tw: 9.5, tf: 13.0 },
  'UNP 260': { h: 260, b: 90, tw: 10.0, tf: 14.0 },
  'UNP 280': { h: 280, b: 95, tw: 10.0, tf: 15.0 },
  'UNP 300': { h: 300, b: 100, tw: 10.0, tf: 16.0 }
};

export function EngineeringCalculatorModal({
  isOpen,
  onClose,
  lang
}: EngineeringCalculatorModalProps) {
  const isRTL = lang === 'fa' || lang === 'ar';
  const [activeTab, setActiveTab] = useState<'calc' | 'units' | 'sections'>('calc');
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Close on ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Helper for copy to clipboard
  const copyToClipboard = (text: string, label: string = 'copied') => {
    navigator.clipboard.writeText(text);
    setCopyFeedback(label);
    setTimeout(() => setCopyFeedback(null), 2000);
  };

  // -------------------------------------------------------------
  // TAB 1: SCIENTIFIC CALCULATOR STATE & LOGIC
  // -------------------------------------------------------------
  const [expression, setExpression] = useState<string>('');
  const [displayValue, setDisplayValue] = useState<string>('0');
  const [isDegree, setIsDegree] = useState<boolean>(true);
  const [history, setHistory] = useState<CalcHistoryItem[]>([
    { id: '1', expression: '250 * 1.5 + 45', result: '420', timestamp: new Date() },
    { id: '2', expression: 'sqrt(345^2 - 150^2)', result: '310.48', timestamp: new Date() },
    { id: '3', expression: 'pi * 20^2 / 4', result: '314.16', timestamp: new Date() }
  ]);

  // Scientific evaluation safely
  const evaluateMath = (expr: string): string => {
    if (!expr.trim()) return '0';
    try {
      // Clean and sanitize string
      let sanitized = expr
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/π/g, 'Math.PI')
        .replace(/\be\b/g, 'Math.E');

      // Handle trigonometric functions with DEG/RAD awareness
      const degFactor = isDegree ? '(Math.PI/180)*' : '';
      const invDegFactor = isDegree ? '*(180/Math.PI)' : '';

      sanitized = sanitized
        .replace(/sin\(([^)]+)\)/g, `Math.sin(${degFactor}($1))`)
        .replace(/cos\(([^)]+)\)/g, `Math.cos(${degFactor}($1))`)
        .replace(/tan\(([^)]+)\)/g, `Math.tan(${degFactor}($1))`)
        .replace(/asin\(([^)]+)\)/g, `(Math.asin($1)${invDegFactor})`)
        .replace(/acos\(([^)]+)\)/g, `(Math.acos($1)${invDegFactor})`)
        .replace(/atan\(([^)]+)\)/g, `(Math.atan($1)${invDegFactor})`)
        .replace(/sqrt\(([^)]+)\)/g, 'Math.sqrt($1)')
        .replace(/ln\(([^)]+)\)/g, 'Math.log($1)')
        .replace(/log\(([^)]+)\)/g, 'Math.log10($1)')
        .replace(/abs\(([^)]+)\)/g, 'Math.abs($1)')
        .replace(/\^/g, '**');

      // Basic security check: allow only mathematical characters
      if (/[^0-9+\-*/().\s,MathPIEasincoqrtlgbs*]/.test(sanitized)) {
        return 'Syntax Error';
      }

      // eslint-disable-next-line no-new-func
      const calcResult = Function(`'use strict'; return (${sanitized})`)();
      if (typeof calcResult !== 'number' || isNaN(calcResult)) {
        return 'Error';
      }
      if (!isFinite(calcResult)) {
        return 'Infinity';
      }
      // Format nicely: limit floating point inaccuracies
      const formatted = Number(calcResult.toPrecision(10)).toString();
      return formatted;
    } catch {
      return 'Error';
    }
  };

  const handleInputChar = (char: string) => {
    if (displayValue === '0' && !['+', '-', '*', '/', '×', '÷', '^', '.'].includes(char)) {
      setExpression(char);
      setDisplayValue(char);
    } else {
      setExpression(prev => prev + char);
      setDisplayValue(prev => (prev === '0' ? char : prev + char));
    }
  };

  const handleFunctionWrap = (fnName: string) => {
    setExpression(prev => `${fnName}(${prev || '0'})`);
    setDisplayValue(prev => `${fnName}(${prev || '0'})`);
  };

  const handleClear = () => {
    setExpression('');
    setDisplayValue('0');
  };

  const handleBackspace = () => {
    if (expression.length <= 1) {
      handleClear();
    } else {
      const next = expression.slice(0, -1);
      setExpression(next);
      setDisplayValue(next);
    }
  };

  const handleCalculate = () => {
    const res = evaluateMath(expression || displayValue);
    if (res !== 'Error' && res !== 'Syntax Error' && res !== 'Infinity') {
      const newItem: CalcHistoryItem = {
        id: Date.now().toString(),
        expression: expression || displayValue,
        result: res,
        timestamp: new Date()
      };
      setHistory(prev => [newItem, ...prev.slice(0, 4)]);
      setDisplayValue(res);
      setExpression(res);
    } else {
      setDisplayValue(res);
    }
  };

  const handleToggleSign = () => {
    if (displayValue.startsWith('-')) {
      const newVal = displayValue.slice(1);
      setDisplayValue(newVal);
      setExpression(newVal);
    } else if (displayValue !== '0') {
      const newVal = '-' + displayValue;
      setDisplayValue(newVal);
      setExpression(newVal);
    }
  };

  // Keyboard shortcut support when Calc tab is open
  useEffect(() => {
    if (!isOpen || activeTab !== 'calc') return;

    const handleKey = (e: KeyboardEvent) => {
      // Don't intercept if an input is focused
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;

      if (e.key >= '0' && e.key <= '9') {
        handleInputChar(e.key);
      } else if (e.key === '.') {
        handleInputChar('.');
      } else if (e.key === '+' || e.key === '-') {
        handleInputChar(e.key);
      } else if (e.key === '*') {
        handleInputChar('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleInputChar('÷');
      } else if (e.key === '(' || e.key === ')') {
        handleInputChar(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleCalculate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'c' || e.key === 'C') {
        handleClear();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, activeTab, expression, displayValue, isDegree]);

  // -------------------------------------------------------------
  // TAB 2: UNIT CONVERTER STATE & LOGIC
  // -------------------------------------------------------------
  const [unitCategory, setUnitCategory] = useState<UnitCategory>('force');
  const [fromUnitId, setFromUnitId] = useState<string>('kN');
  const [toUnitId, setToUnitId] = useState<string>('ton');
  const [convertInputValue, setConvertInputValue] = useState<string>('100');
  const [convertPrecision, setConvertPrecision] = useState<number>(4);

  // When category changes, update default from/to units
  useEffect(() => {
    const cat = UNIT_CATEGORIES[unitCategory];
    if (cat.units.length >= 2) {
      setFromUnitId(cat.units[0].id);
      setToUnitId(cat.units[1].id);
    }
  }, [unitCategory]);

  const convertedResult = useMemo(() => {
    const num = parseFloat(convertInputValue);
    if (isNaN(num)) return '---';

    const cat = UNIT_CATEGORIES[unitCategory];
    const fromDef = cat.units.find(u => u.id === fromUnitId);
    const toDef = cat.units.find(u => u.id === toUnitId);

    if (!fromDef || !toDef) return '---';

    const baseVal = fromDef.toBase(num);
    const resultVal = toDef.fromBase(baseVal);

    // Format depending on magnitude
    if (Math.abs(resultVal) > 0 && Math.abs(resultVal) < 0.0001) {
      return resultVal.toExponential(convertPrecision);
    }
    return Number(resultVal.toFixed(convertPrecision)).toLocaleString('en-US', {
      maximumFractionDigits: convertPrecision
    });
  }, [unitCategory, fromUnitId, toUnitId, convertInputValue, convertPrecision]);

  const handleSwapUnits = () => {
    setFromUnitId(toUnitId);
    setToUnitId(fromUnitId);
  };

  // -------------------------------------------------------------
  // TAB 3: SECTION PROPERTIES STATE & LOGIC
  // -------------------------------------------------------------
  const [sectionType, setSectionType] = useState<SectionType>('i_beam');
  // I-Beam Dimensions (Built-up)
  const [iDepth, setIDepth] = useState<number>(400); // H mm
  const [iWidth, setIWidth] = useState<number>(200); // B mm
  const [iTw, setITw] = useState<number>(10); // tw mm
  const [iTf, setITf] = useState<number>(15); // tf mm

  // Box Dimensions (4-Plate Built-up)
  const [boxH, setBoxH] = useState<number>(300); // H mm
  const [boxB, setBoxB] = useState<number>(300); // B mm
  const [boxTw, setBoxTw] = useState<number>(12); // tw mm (webs)
  const [boxTf, setBoxTf] = useState<number>(16); // tf mm (flanges)

  // 2UNP Dimensions & Preset
  const [unpPreset, setUnpPreset] = useState<string>('UNP 160');
  const [unpArrangement, setUnpArrangement] = useState<'back_to_back' | 'face_to_face'>('back_to_back');
  const [unpGap, setUnpGap] = useState<number>(10); // gap mm between webs
  const [unpH, setUnpH] = useState<number>(160);
  const [unpB, setUnpB] = useState<number>(65);
  const [unpTw, setUnpTw] = useState<number>(7.5);
  const [unpTf, setUnpTf] = useState<number>(10.5);

  const handleSelectUnpPreset = (presetKey: string) => {
    setUnpPreset(presetKey);
    const p = UNP_PRESETS[presetKey];
    if (p) {
      setUnpH(p.h);
      setUnpB(p.b);
      setUnpTw(p.tw);
      setUnpTf(p.tf);
    }
  };

  // Calculate Section Properties in real-time
  const calculatedSection = useMemo<SectionPropertiesResult>(() => {
    if (sectionType === 'i_beam') {
      const H = Math.max(10, iDepth);
      const B = Math.max(10, iWidth);
      const tw = Math.max(1, iTw);
      const tf = Math.max(1, iTf);
      const hw = Math.max(1, H - 2 * tf);

      // Area in mm²
      const A_mm2 = 2 * (B * tf) + hw * tw;
      const areaCm2 = A_mm2 / 100;
      // Weight kg/m with steel density 7850 kg/m³
      const weightKgM = (A_mm2 / 1e6) * 7850;

      // Ix in mm⁴ (major strong axis)
      const Ix_mm4 = (B * Math.pow(H, 3) - (B - tw) * Math.pow(hw, 3)) / 12;
      const IxCm4 = Ix_mm4 / 10000;

      // Iy in mm⁴ (minor weak axis)
      const Iy_mm4 = (2 * tf * Math.pow(B, 3) + hw * Math.pow(tw, 3)) / 12;
      const IyCm4 = Iy_mm4 / 10000;

      // Elastic Moduli
      const SxCm3 = (Ix_mm4 / (H / 2)) / 1000;
      const SyCm3 = (Iy_mm4 / (B / 2)) / 1000;

      // Radii of gyration
      const rxCm = Math.sqrt(Ix_mm4 / A_mm2) / 10;
      const ryCm = Math.sqrt(Iy_mm4 / A_mm2) / 10;

      return {
        areaCm2,
        weightKgM,
        IxCm4,
        IyCm4,
        SxCm3,
        SyCm3,
        rxCm,
        ryCm,
        h: H,
        b: B,
        tw,
        tf
      };
    } else if (sectionType === 'box') {
      const H = Math.max(10, boxH);
      const B = Math.max(10, boxB);
      const tw = Math.max(1, boxTw);
      const tf = Math.max(1, boxTf);

      const Hin = Math.max(1, H - 2 * tf);
      const Bin = Math.max(1, B - 2 * tw);

      const A_mm2 = B * H - Bin * Hin;
      const areaCm2 = A_mm2 / 100;
      const weightKgM = (A_mm2 / 1e6) * 7850;

      const Ix_mm4 = (B * Math.pow(H, 3) - Bin * Math.pow(Hin, 3)) / 12;
      const IxCm4 = Ix_mm4 / 10000;

      const Iy_mm4 = (H * Math.pow(B, 3) - Hin * Math.pow(Bin, 3)) / 12;
      const IyCm4 = Iy_mm4 / 10000;

      const SxCm3 = (Ix_mm4 / (H / 2)) / 1000;
      const SyCm3 = (Iy_mm4 / (B / 2)) / 1000;

      const rxCm = Math.sqrt(Ix_mm4 / A_mm2) / 10;
      const ryCm = Math.sqrt(Iy_mm4 / A_mm2) / 10;

      return {
        areaCm2,
        weightKgM,
        IxCm4,
        IyCm4,
        SxCm3,
        SyCm3,
        rxCm,
        ryCm,
        h: H,
        b: B,
        tw,
        tf
      };
    } else {
      // 2UNP Double Channel
      const h = Math.max(10, unpH);
      const b = Math.max(10, unpB);
      const tw = Math.max(1, unpTw);
      const tf = Math.max(1, unpTf);
      const s = Math.max(0, unpGap);

      // Single UNP area & centroid
      const hw = Math.max(1, h - 2 * tf);
      const A1 = 2 * (b * tf) + hw * tw;
      // Centroid e from web back:
      const e = (2 * (b * tf * (b / 2)) + hw * tw * (tw / 2)) / A1;

      // Single channel Ix1 (major axis)
      const Ix1 = (b * Math.pow(h, 3) - (b - tw) * Math.pow(hw, 3)) / 12;

      // Single channel Iy1 (about its own centroid)
      const Iy1 = 2 * ((tf * Math.pow(b, 3)) / 12 + tf * b * Math.pow(b / 2 - e, 2)) +
                  ((hw * Math.pow(tw, 3)) / 12 + hw * tw * Math.pow(e - tw / 2, 2));

      // Combined 2UNP
      const A_total = 2 * A1;
      const areaCm2 = A_total / 100;
      const weightKgM = (A_total / 1e6) * 7850;

      const Ix_mm4 = 2 * Ix1;
      const IxCm4 = Ix_mm4 / 10000;

      // Parallel axis theorem for Iy
      // If Back-to-Back: distance from center = s/2 + e
      // If Face-to-Face: distance from center = s/2 + (b - e)
      const distFromCenter = unpArrangement === 'back_to_back' ? s / 2 + e : s / 2 + (b - e);
      const Iy_mm4 = 2 * (Iy1 + A1 * Math.pow(distFromCenter, 2));
      const IyCm4 = Iy_mm4 / 10000;

      const SxCm3 = (Ix_mm4 / (h / 2)) / 1000;
      const overallB = 2 * b + s;
      const SyCm3 = (Iy_mm4 / (overallB / 2)) / 1000;

      const rxCm = Math.sqrt(Ix_mm4 / A_total) / 10;
      const ryCm = Math.sqrt(Iy_mm4 / A_total) / 10;

      return {
        areaCm2,
        weightKgM,
        IxCm4,
        IyCm4,
        SxCm3,
        SyCm3,
        rxCm,
        ryCm,
        h,
        b,
        tw,
        tf,
        gap: s
      };
    }
  }, [sectionType, iDepth, iWidth, iTw, iTf, boxH, boxB, boxTw, boxTf, unpH, unpB, unpTw, unpTf, unpGap, unpArrangement]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-slate-100"
      >
        {/* ========================================================= */}
        {/* MODAL HEADER */}
        {/* ========================================================= */}
        <div className="px-5 py-3.5 bg-slate-800/90 border-b border-slate-700/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 shadow-md">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black tracking-tight text-white flex items-center gap-2">
                <span>{lang === 'fa' ? 'ماشین حساب جامع مهندسی سازه و مبدل واحدها' : 'Engineering Calculator & Unit Converter'}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  Xvira Toolset
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                {lang === 'fa' ? 'ابزار علمی تخصصی محاسبات، تبدیل واحدهای مهندسی و آنالیز مشخصات مقاطع' : 'Scientific computations, structural unit conversions & section properties engine'}
              </p>
            </div>
          </div>

          {/* Actions & Close */}
          <div className="flex items-center gap-2">
            <SectionHelpButton 
              sectionKey={activeTab === 'calc' ? 'step3_loads' : activeTab === 'units' ? 'step1_connection_type' : 'step2_profiles'} 
              lang={lang} 
              variant="pill" 
            />
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700/80 transition-colors cursor-pointer"
              title={lang === 'fa' ? 'بستن (ESC)' : 'Close (ESC)'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* TABS NAVIGATION BAR */}
        {/* ========================================================= */}
        <div className="px-5 pt-3 bg-slate-900 border-b border-slate-800 flex items-center gap-2 shrink-0 overflow-x-auto">
          <button
            onClick={() => setActiveTab('calc')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 cursor-pointer ${
              activeTab === 'calc'
                ? 'bg-slate-800/80 text-amber-400 border-amber-400 shadow-xs'
                : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-800/40'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>{lang === 'fa' ? 'ماشین حساب علمی مهندسی' : 'Scientific Calculator'}</span>
          </button>

          <button
            onClick={() => setActiveTab('units')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 cursor-pointer ${
              activeTab === 'units'
                ? 'bg-slate-800/80 text-amber-400 border-amber-400 shadow-xs'
                : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-800/40'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>{lang === 'fa' ? 'مبدل تخصصی واحدهای سازه' : 'Structural Unit Converter'}</span>
          </button>

          <button
            onClick={() => setActiveTab('sections')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 cursor-pointer ${
              activeTab === 'sections'
                ? 'bg-slate-800/80 text-amber-400 border-amber-400 shadow-xs'
                : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-800/40'
            }`}
          >
            <Shapes className="w-4 h-4" />
            <span>{lang === 'fa' ? 'تحلیل‌گر هندسی مقاطع دست‌ساز' : 'Section Properties'}</span>
          </button>
        </div>

        {/* ========================================================= */}
        {/* TAB CONTENTS (SCROLLABLE) */}
        {/* ========================================================= */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {/* ------------------------------------------------------------- */}
          {/* TAB 1: SCIENTIFIC CALCULATOR */}
          {/* ------------------------------------------------------------- */}
          {activeTab === 'calc' && (
            <div className="max-w-2xl mx-auto space-y-4">
              {/* Dual-Line Display */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 shadow-inner flex flex-col justify-between min-h-[105px] relative">
                {/* Top Line: Formula / Active Expression */}
                <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-1 overflow-x-auto">
                  <span className="truncate" dir="ltr">{expression || '0'}</span>
                  <div className="flex items-center gap-2 shrink-0 ms-2">
                    <button
                      onClick={() => setIsDegree(!isDegree)}
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                        isDegree 
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' 
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                      title={lang === 'fa' ? 'تغییر بین زاویه درجه و رادیان' : 'Toggle Degrees / Radians'}
                    >
                      {isDegree ? 'DEG' : 'RAD'}
                    </button>
                  </div>
                </div>

                {/* Bottom Line: Large Answer */}
                <div className="flex items-baseline justify-between gap-3">
                  <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-amber-400 select-all overflow-x-auto" dir="ltr">
                    {displayValue}
                  </div>

                  {/* Copy Button */}
                  <button
                    onClick={() => copyToClipboard(displayValue, 'result')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
                    title={lang === 'fa' ? 'کپی نتیجه در کلیپ‌بورد' : 'Copy result to clipboard'}
                  >
                    {copyFeedback === 'result' ? (
                      <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-bold">
                        <Check className="w-3.5 h-3.5" />
                        <span>{lang === 'fa' ? 'کپی شد!' : 'Copied!'}</span>
                      </span>
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* History Strip (Last 5 items) */}
              {history.length > 0 && (
                <div className="bg-slate-800/40 p-2 rounded-xl border border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[11px] font-bold text-slate-400 shrink-0">
                    {lang === 'fa' ? 'محاسبات اخیر:' : 'Recent:'}
                  </span>
                  <div className="flex items-center gap-1.5 overflow-x-auto py-0.5" dir="ltr">
                    {history.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          setExpression(item.result);
                          setDisplayValue(item.result);
                        }}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-amber-500/20 text-slate-300 hover:text-amber-300 border border-slate-700 font-mono text-[11px] whitespace-nowrap transition-colors cursor-pointer"
                        title={`${item.expression} = ${item.result}`}
                      >
                        {item.result}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setHistory([])}
                    className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                    title={lang === 'fa' ? 'پاک‌کردن تاریخچه' : 'Clear History'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Keypad Grid */}
              <div className="grid grid-cols-6 sm:grid-cols-7 gap-1.5 sm:gap-2 text-xs font-mono font-bold select-none" dir="ltr">
                {/* Row 1: Scientific Top Row */}
                <button
                  onClick={() => handleFunctionWrap('sin')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-sky-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  sin
                </button>
                <button
                  onClick={() => handleFunctionWrap('cos')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-sky-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  cos
                </button>
                <button
                  onClick={() => handleFunctionWrap('tan')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-sky-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  tan
                </button>
                <button
                  onClick={() => handleInputChar('(')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-amber-300 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  (
                </button>
                <button
                  onClick={() => handleInputChar(')')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-amber-300 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  )
                </button>
                <button
                  onClick={handleClear}
                  className="p-2 sm:p-2.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border border-rose-800/50 transition-all active:scale-95 cursor-pointer"
                >
                  C
                </button>
                <button
                  onClick={handleBackspace}
                  className="hidden sm:block p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  ⌫
                </button>

                {/* Row 2: Powers, Roots & Numbers */}
                <button
                  onClick={() => handleFunctionWrap('asin')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-sky-400/90 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  sin⁻¹
                </button>
                <button
                  onClick={() => handleFunctionWrap('acos')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-sky-400/90 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  cos⁻¹
                </button>
                <button
                  onClick={() => handleFunctionWrap('atan')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-sky-400/90 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  tan⁻¹
                </button>
                <button
                  onClick={() => handleInputChar('^2')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-purple-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  x²
                </button>
                <button
                  onClick={() => handleInputChar('^')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-purple-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  xʸ
                </button>
                <button
                  onClick={() => handleFunctionWrap('sqrt')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-purple-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  √x
                </button>
                <button
                  onClick={() => handleInputChar('÷')}
                  className="hidden sm:block p-2 sm:p-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/40 transition-all active:scale-95 cursor-pointer text-sm"
                >
                  ÷
                </button>

                {/* Row 3: 7, 8, 9 & Ops */}
                <button
                  onClick={() => handleInputChar('π')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-emerald-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  π
                </button>
                <button
                  onClick={() => handleInputChar('e')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-emerald-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  e
                </button>
                <button
                  onClick={() => handleInputChar('7')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  7
                </button>
                <button
                  onClick={() => handleInputChar('8')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  8
                </button>
                <button
                  onClick={() => handleInputChar('9')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  9
                </button>
                <button
                  onClick={() => handleInputChar('×')}
                  className="p-2 sm:p-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/40 transition-all active:scale-95 cursor-pointer text-sm"
                >
                  ×
                </button>
                <button
                  onClick={() => handleInputChar('-')}
                  className="hidden sm:block p-2 sm:p-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/40 transition-all active:scale-95 cursor-pointer text-sm"
                >
                  -
                </button>

                {/* Row 4: 4, 5, 6 & Ops */}
                <button
                  onClick={() => handleFunctionWrap('ln')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-emerald-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  ln
                </button>
                <button
                  onClick={() => handleFunctionWrap('log')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-emerald-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  log
                </button>
                <button
                  onClick={() => handleInputChar('4')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  4
                </button>
                <button
                  onClick={() => handleInputChar('5')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  5
                </button>
                <button
                  onClick={() => handleInputChar('6')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  6
                </button>
                <button
                  onClick={() => handleInputChar('+')}
                  className="p-2 sm:p-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/40 transition-all active:scale-95 cursor-pointer text-sm"
                >
                  +
                </button>
                <button
                  onClick={handleToggleSign}
                  className="hidden sm:block p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  ±
                </button>

                {/* Row 5: 1, 2, 3, 0, ., = */}
                <button
                  onClick={() => handleFunctionWrap('abs')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-emerald-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  |x|
                </button>
                <button
                  onClick={() => handleInputChar('1/(')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-purple-400 border border-slate-700/60 transition-all active:scale-95 cursor-pointer"
                >
                  1/x
                </button>
                <button
                  onClick={() => handleInputChar('1')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  1
                </button>
                <button
                  onClick={() => handleInputChar('2')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  2
                </button>
                <button
                  onClick={() => handleInputChar('3')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  3
                </button>
                <button
                  onClick={() => handleInputChar('0')}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  0
                </button>
                <button
                  onClick={() => handleInputChar('.')}
                  className="hidden sm:block p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  .
                </button>
              </div>

              {/* Bottom Big Action Equals Button */}
              <div className="grid grid-cols-4 gap-2 pt-1" dir="ltr">
                <button
                  onClick={handleToggleSign}
                  className="sm:hidden p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold transition-all active:scale-95 cursor-pointer"
                >
                  ±
                </button>
                <button
                  onClick={() => handleInputChar('.')}
                  className="sm:hidden p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-bold transition-all active:scale-95 cursor-pointer"
                >
                  .
                </button>
                <button
                  onClick={handleCalculate}
                  className="col-span-2 sm:col-span-4 p-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:brightness-110 active:scale-95 text-slate-950 font-black text-base shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>=</span>
                  <span className="text-xs">{lang === 'fa' ? 'محاسبه پاسخ (Enter)' : 'Calculate (Enter)'}</span>
                </button>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------- */}
          {/* TAB 2: STRUCTURAL UNIT CONVERTER */}
          {/* ------------------------------------------------------------- */}
          {activeTab === 'units' && (
            <div className="max-w-2xl mx-auto space-y-5">
              {/* Category Selection Tabs - 3 columns x 2 rows symmetrical grid */}
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(UNIT_CATEGORIES) as UnitCategory[]).map(catKey => {
                  const cat = UNIT_CATEGORIES[catKey];
                  const isSelected = unitCategory === catKey;
                  return (
                    <button
                      key={catKey}
                      onClick={() => setUnitCategory(catKey)}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500/15 border-amber-500 text-amber-300 shadow-xs'
                          : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span className="text-base shrink-0">{cat.icon}</span>
                      <span className="truncate">{cat.name[lang === 'fa' ? 'fa' : 'en']}</span>
                    </button>
                  );
                })}
              </div>

              {/* Conversion Controls Box */}
              <div className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 shadow-inner space-y-4">
                <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                  {/* کارت مبدأ */}
                  <div className="flex-1 w-full space-y-1.5">
                    <span className="text-xs text-slate-400 font-medium">
                      {lang === 'fa' ? 'مقدار و واحد مبدأ (From):' : 'From Value & Unit:'}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={convertInputValue}
                        onChange={(e) => setConvertInputValue(e.target.value)}
                        className="w-1/2 h-10 px-3 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono text-base focus:border-amber-500 outline-none"
                        dir="ltr"
                        placeholder="0"
                      />
                      <select
                        value={fromUnitId}
                        onChange={(e) => setFromUnitId(e.target.value)}
                        className="w-1/2 h-10 px-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium focus:border-amber-500 outline-none cursor-pointer"
                      >
                        {UNIT_CATEGORIES[unitCategory].units.map(u => (
                          <option key={u.id} value={u.id}>
                            {u.symbol} - {u.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* دکمه سوئیچ معکوس */}
                  <button
                    onClick={handleSwapUnits}
                    className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-amber-400 transition-all self-center mt-4 md:mt-5 cursor-pointer hover:border-amber-500/50"
                    title={lang === 'fa' ? 'جابجایی مبدأ و مقصد' : 'Swap Units'}
                  >
                    ⇄
                  </button>

                  {/* کارت مقصد */}
                  <div className="flex-1 w-full space-y-1.5">
                    <span className="text-xs text-slate-400 font-medium">
                      {lang === 'fa' ? 'نتیجه و واحد مقصد (To):' : 'To Value & Unit:'}
                    </span>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-1/2 h-10 px-3 rounded-lg bg-slate-950 border border-amber-500/40 text-amber-400 font-mono text-base flex items-center justify-between overflow-x-auto" 
                        dir="ltr"
                      >
                        <span className="truncate">{convertedResult}</span>
                        <button
                          onClick={() => copyToClipboard(convertedResult, 'converted')}
                          className="p-1 text-slate-400 hover:text-white transition-colors shrink-0 cursor-pointer"
                          title={lang === 'fa' ? 'کپی مقدار' : 'Copy'}
                        >
                          {copyFeedback === 'converted' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <select
                        value={toUnitId}
                        onChange={(e) => setToUnitId(e.target.value)}
                        className="w-1/2 h-10 px-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium focus:border-amber-500 outline-none cursor-pointer"
                      >
                        {UNIT_CATEGORIES[unitCategory].units.map(u => (
                          <option key={u.id} value={u.id}>
                            {u.symbol} - {u.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Precision selector */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                  <span>{lang === 'fa' ? 'دقت ارقام اعشار:' : 'Decimal Precision:'}</span>
                  <div className="flex items-center gap-1">
                    {[2, 3, 4, 6].map(p => (
                      <button
                        key={p}
                        onClick={() => setConvertPrecision(p)}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                          convertPrecision === p
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Standard Engineering Reference Equivalences */}
              <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                  <Info className="w-4 h-4 text-amber-400" />
                  <span>{lang === 'fa' ? 'معادلات و ضرایب تبدیل متداول سازه‌ای:' : 'Standard Structural Conversion Equivalences:'}</span>
                </div>
                <div className="space-y-1.5 text-xs font-mono text-slate-400" dir="ltr">
                  {UNIT_CATEGORIES[unitCategory].standardEquivalences.map((eq, i) => (
                    <div key={i} className="p-2 bg-slate-900/60 rounded-lg border border-slate-800/60 text-slate-300">
                      {eq[lang === 'fa' ? 'fa' : 'en']}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------- */}
          {/* TAB 3: SECTION PROPERTIES ANALYZER */}
          {/* ------------------------------------------------------------- */}
          {activeTab === 'sections' && (
            <div className="space-y-6">
              {/* Section Type Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  onClick={() => setSectionType('i_beam')}
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    sectionType === 'i_beam'
                      ? 'bg-amber-500/15 border-amber-500 text-amber-300 shadow-md'
                      : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Shapes className="w-4 h-4" />
                  <span>{lang === 'fa' ? 'تیرورق I شکل (I-Girder)' : 'Built-up I-Girder'}</span>
                </button>

                <button
                  onClick={() => setSectionType('box')}
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    sectionType === 'box'
                      ? 'bg-amber-500/15 border-amber-500 text-amber-300 shadow-md'
                      : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>{lang === 'fa' ? 'باکس ۴ ورق (Box Section)' : 'Built-up Box 4-Plate'}</span>
                </button>

                <button
                  onClick={() => setSectionType('double_unp')}
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    sectionType === 'double_unp'
                      ? 'bg-amber-500/15 border-amber-500 text-amber-300 shadow-md'
                      : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Shapes className="w-4 h-4" />
                  <span>{lang === 'fa' ? 'دوبل ناودانی 2UNP' : 'Double UNP Channels'}</span>
                </button>
              </div>

              {/* Main 2-Column Grid: Inputs & Graphic on Left, Calculation Cards on Right */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Column 1: Geometry Inputs & Interactive SVG (5 cols) */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                    <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
                      <span>{lang === 'fa' ? 'ابعاد هندسی مقطع (mm)' : 'Section Geometry (mm)'}</span>
                    </h3>

                    {/* I-BEAM INPUTS */}
                    {sectionType === 'i_beam' && (
                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <label className="text-slate-400 block mb-1">
                            {lang === 'fa' ? 'ارتفاع کل H (mm):' : 'Depth H (mm):'}
                          </label>
                          <input
                            type="number"
                            value={iDepth}
                            onChange={e => setIDepth(Number(e.target.value) || 0)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-white focus:outline-none focus:border-amber-400"
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">
                            {lang === 'fa' ? 'عرض بال B (mm):' : 'Flange B (mm):'}
                          </label>
                          <input
                            type="number"
                            value={iWidth}
                            onChange={e => setIWidth(Number(e.target.value) || 0)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-white focus:outline-none focus:border-amber-400"
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">
                            {lang === 'fa' ? 'ضخامت جان tw (mm):' : 'Web tw (mm):'}
                          </label>
                          <input
                            type="number"
                            value={iTw}
                            onChange={e => setITw(Number(e.target.value) || 0)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-white focus:outline-none focus:border-amber-400"
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">
                            {lang === 'fa' ? 'ضخامت بال tf (mm):' : 'Flange tf (mm):'}
                          </label>
                          <input
                            type="number"
                            value={iTf}
                            onChange={e => setITf(Number(e.target.value) || 0)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-white focus:outline-none focus:border-amber-400"
                            dir="ltr"
                          />
                        </div>
                      </div>
                    )}

                    {/* BOX INPUTS */}
                    {sectionType === 'box' && (
                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <label className="text-slate-400 block mb-1">
                            {lang === 'fa' ? 'ارتفاع بیرونی H (mm):' : 'Height H (mm):'}
                          </label>
                          <input
                            type="number"
                            value={boxH}
                            onChange={e => setBoxH(Number(e.target.value) || 0)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-white focus:outline-none focus:border-amber-400"
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">
                            {lang === 'fa' ? 'عرض بیرونی B (mm):' : 'Width B (mm):'}
                          </label>
                          <input
                            type="number"
                            value={boxB}
                            onChange={e => setBoxB(Number(e.target.value) || 0)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-white focus:outline-none focus:border-amber-400"
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">
                            {lang === 'fa' ? 'ضخامت جان tw (mm):' : 'Web tw (mm):'}
                          </label>
                          <input
                            type="number"
                            value={boxTw}
                            onChange={e => setBoxTw(Number(e.target.value) || 0)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-white focus:outline-none focus:border-amber-400"
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">
                            {lang === 'fa' ? 'ضخامت بال tf (mm):' : 'Flange tf (mm):'}
                          </label>
                          <input
                            type="number"
                            value={boxTf}
                            onChange={e => setBoxTf(Number(e.target.value) || 0)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-white focus:outline-none focus:border-amber-400"
                            dir="ltr"
                          />
                        </div>
                      </div>
                    )}

                    {/* 2UNP INPUTS */}
                    {sectionType === 'double_unp' && (
                      <div className="space-y-2.5 text-xs">
                        <div>
                          <label className="text-slate-400 block mb-1">
                            {lang === 'fa' ? 'انتخاب سایز استاندارد UNP:' : 'Select Standard UNP:'}
                          </label>
                          <select
                            value={unpPreset}
                            onChange={e => handleSelectUnpPreset(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-amber-300 focus:outline-none focus:border-amber-400 cursor-pointer"
                          >
                            {Object.keys(UNP_PRESETS).map(key => (
                              <option key={key} value={key}>
                                {key} ({UNP_PRESETS[key].h}×{UNP_PRESETS[key].b})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-slate-400 block mb-1">
                              {lang === 'fa' ? 'آرایش دو ناودانی:' : 'Arrangement:'}
                            </label>
                            <select
                              value={unpArrangement}
                              onChange={e => setUnpArrangement(e.target.value as any)}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] font-bold text-slate-200 focus:outline-none focus:border-amber-400 cursor-pointer"
                            >
                              <option value="back_to_back">{lang === 'fa' ? 'پشت به پشت (][)' : 'Back to Back (]['}</option>
                              <option value="face_to_face">{lang === 'fa' ? 'رو در رو ([])' : 'Face to Face ([])'}</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-slate-400 block mb-1">
                              {lang === 'fa' ? 'فاصله بین دو ناودانی s (mm):' : 'Gap s (mm):'}
                            </label>
                            <input
                              type="number"
                              value={unpGap}
                              onChange={e => setUnpGap(Number(e.target.value) || 0)}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-white focus:outline-none focus:border-amber-400"
                              dir="ltr"
                            />
                          </div>
                        </div>

                        <div 
                          className="pt-2 text-xs font-mono font-bold text-center text-slate-300 bg-slate-900/80 rounded-lg py-2 px-3 border border-slate-800 tracking-wide"
                          dir="ltr"
                        >
                          <span className="text-amber-400">h:</span> {unpH} mm <span className="text-slate-600">|</span> <span className="text-amber-400">b:</span> {unpB} mm <span className="text-slate-600">|</span> <span className="text-amber-400">tw:</span> {unpTw} mm <span className="text-slate-600">|</span> <span className="text-amber-400">tf:</span> {unpTf} mm
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SVG Cross-Section Preview */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col items-center justify-center min-h-[170px] relative">
                    <span className="absolute top-2 start-2 text-[10px] text-slate-500 font-mono">
                      {lang === 'fa' ? 'شماتیک مقطع و محورها' : 'Cross-Section & Centroid Axes'}
                    </span>
                    <svg className="w-48 h-36" viewBox="-120 -90 240 180">
                      {/* Grid / Axis Lines */}
                      <line x1="-110" y1="0" x2="110" y2="0" stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
                      <line x1="0" y1="-80" x2="0" y2="80" stroke="#06b6d4" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
                      <text x="95" y="-4" fill="#f59e0b" fontSize="8" fontFamily="monospace">X</text>
                      <text x="4" y="-70" fill="#06b6d4" fontSize="8" fontFamily="monospace">Y</text>

                      {/* SECTION SHAPES */}
                      {sectionType === 'i_beam' && (
                        <g>
                          {/* Top Flange */}
                          <rect x="-45" y="-55" width="90" height="12" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1.5" />
                          {/* Web */}
                          <rect x="-6" y="-43" width="12" height="86" fill="#3b82f6" fillOpacity="0.5" stroke="#60a5fa" strokeWidth="1.5" />
                          {/* Bottom Flange */}
                          <rect x="-45" y="43" width="90" height="12" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1.5" />
                        </g>
                      )}

                      {sectionType === 'box' && (
                        <g>
                          {/* Outer Box */}
                          <rect x="-45" y="-45" width="90" height="90" fill="#3b82f6" fillOpacity="0.6" stroke="#60a5fa" strokeWidth="1.5" />
                          {/* Inner Void */}
                          <rect x="-33" y="-33" width="66" height="66" fill="#020617" stroke="#60a5fa" strokeWidth="1" />
                        </g>
                      )}

                      {sectionType === 'double_unp' && (() => {
                        const halfGap = Math.max(5, Math.min(24, (unpGap || 10) * 0.4 + 4));
                        return (
                          <g>
                            {unpArrangement === 'back_to_back' ? (
                              <>
                                {/* Left UNP (Back-to-Back: Web on inner right near Y axis, flanges open LEFT: ]) */}
                                <rect x={-halfGap - 8} y="-45" width="8" height="90" fill="#3b82f6" fillOpacity="0.6" stroke="#60a5fa" strokeWidth="1.5" />
                                <rect x={-halfGap - 32} y="-45" width="32" height="10" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1.5" />
                                <rect x={-halfGap - 32} y="35" width="32" height="10" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1.5" />

                                {/* Right UNP (Back-to-Back: Web on inner left near Y axis, flanges open RIGHT: [) */}
                                <rect x={halfGap} y="-45" width="8" height="90" fill="#3b82f6" fillOpacity="0.6" stroke="#60a5fa" strokeWidth="1.5" />
                                <rect x={halfGap} y="-45" width="32" height="10" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1.5" />
                                <rect x={halfGap} y="35" width="32" height="10" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1.5" />

                                {/* Dimension indicator for clearance s between backs of webs: ] <--- s ---> [ */}
                                <line x1={-halfGap} y1="56" x2={halfGap} y2="56" stroke="#f59e0b" strokeWidth="1.2" />
                                <line x1={-halfGap} y1="51" x2={-halfGap} y2="61" stroke="#f59e0b" strokeWidth="1.2" />
                                <line x1={halfGap} y1="51" x2={halfGap} y2="61" stroke="#f59e0b" strokeWidth="1.2" />
                                <text x="0" y="70" fill="#f59e0b" fontSize="8" fontFamily="monospace" textAnchor="middle">
                                  s = {unpGap} mm
                                </text>
                              </>
                            ) : (
                              <>
                                {/* Left UNP (Face-to-Face: Web on outer left, flanges open RIGHT towards center: [) */}
                                <rect x={-halfGap - 32} y="-45" width="8" height="90" fill="#3b82f6" fillOpacity="0.6" stroke="#60a5fa" strokeWidth="1.5" />
                                <rect x={-halfGap - 32} y="-45" width="32" height="10" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1.5" />
                                <rect x={-halfGap - 32} y="35" width="32" height="10" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1.5" />

                                {/* Right UNP (Face-to-Face: Web on outer right, flanges open LEFT towards center: ]) */}
                                <rect x={halfGap + 24} y="-45" width="8" height="90" fill="#3b82f6" fillOpacity="0.6" stroke="#60a5fa" strokeWidth="1.5" />
                                <rect x={halfGap} y="-45" width="32" height="10" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1.5" />
                                <rect x={halfGap} y="35" width="32" height="10" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1.5" />

                                {/* Dimension indicator for clearance s between flange tips: [ <--- s ---> ] */}
                                <line x1={-halfGap} y1="56" x2={halfGap} y2="56" stroke="#f59e0b" strokeWidth="1.2" />
                                <line x1={-halfGap} y1="51" x2={-halfGap} y2="61" stroke="#f59e0b" strokeWidth="1.2" />
                                <line x1={halfGap} y1="51" x2={halfGap} y2="61" stroke="#f59e0b" strokeWidth="1.2" />
                                <text x="0" y="70" fill="#f59e0b" fontSize="8" fontFamily="monospace" textAnchor="middle">
                                  s = {unpGap} mm
                                </text>
                              </>
                            )}
                          </g>
                        );
                      })()}
                    </svg>
                  </div>
                </div>

                {/* Column 2: Calculated Engineering Output Cards (7 cols) */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>{lang === 'fa' ? 'مشخصات محاسبه‌شده مقطع سازه‌ای:' : 'Calculated Section Properties:'}</span>
                    </h3>
                    <button
                      onClick={() => {
                        const summary = `Section: ${sectionType}\nArea A: ${calculatedSection.areaCm2.toFixed(2)} cm²\nWeight: ${calculatedSection.weightKgM.toFixed(2)} kg/m\nIx: ${calculatedSection.IxCm4.toFixed(1)} cm⁴\nIy: ${calculatedSection.IyCm4.toFixed(1)} cm⁴\nSx: ${calculatedSection.SxCm3.toFixed(1)} cm³\nSy: ${calculatedSection.SyCm3.toFixed(1)} cm³\nrx: ${calculatedSection.rxCm.toFixed(2)} cm\nry: ${calculatedSection.ryCm.toFixed(2)} cm`;
                        copyToClipboard(summary, 'all_props');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300 border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copyFeedback === 'all_props' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{lang === 'fa' ? 'کپی شد!' : 'Copied!'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{lang === 'fa' ? 'کپی کل مشخصات' : 'Copy All'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* 2x3 Grid of Property Cards */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Card 1: Area */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <span className="text-[11px] text-slate-400 block font-sans">
                        {lang === 'fa' ? 'مساحت کل مقطع (A)' : 'Total Area (A)'}
                      </span>
                      <div className="text-lg font-black font-mono text-emerald-400 mt-0.5" dir="ltr">
                        {calculatedSection.areaCm2.toFixed(2)}{' '}
                        <span className="text-xs text-slate-400 font-normal">cm²</span>
                      </div>
                    </div>

                    {/* Card 2: Linear Weight */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <span className="text-[11px] text-slate-400 block font-sans">
                        {lang === 'fa' ? 'وزن واحد طول (W)' : 'Linear Weight (w)'}
                      </span>
                      <div className="text-lg font-black font-mono text-amber-400 mt-0.5" dir="ltr">
                        {calculatedSection.weightKgM.toFixed(2)}{' '}
                        <span className="text-xs text-slate-400 font-normal">kg/m</span>
                      </div>
                    </div>

                    {/* Card 3: Ix (Strong Axis) */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <span className="text-[11px] text-slate-400 block font-sans">
                        {lang === 'fa' ? 'ممان اینرسی قوی (Ix)' : 'Moment of Inertia (Ix)'}
                      </span>
                      <div className="text-lg font-black font-mono text-sky-400 mt-0.5" dir="ltr">
                        {calculatedSection.IxCm4.toLocaleString('en-US', { maximumFractionDigits: 1 })}{' '}
                        <span className="text-xs text-slate-400 font-normal">cm⁴</span>
                      </div>
                    </div>

                    {/* Card 4: Iy (Weak Axis) */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <span className="text-[11px] text-slate-400 block font-sans">
                        {lang === 'fa' ? 'ممان اینرسی ضعیف (Iy)' : 'Moment of Inertia (Iy)'}
                      </span>
                      <div className="text-lg font-black font-mono text-sky-400 mt-0.5" dir="ltr">
                        {calculatedSection.IyCm4.toLocaleString('en-US', { maximumFractionDigits: 1 })}{' '}
                        <span className="text-xs text-slate-400 font-normal">cm⁴</span>
                      </div>
                    </div>

                    {/* Card 5: Sx (Elastic Modulus) */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <span className="text-[11px] text-slate-400 block font-sans">
                        {lang === 'fa' ? 'اساس مقطع الاستیک (Sx)' : 'Elastic Modulus (Sx)'}
                      </span>
                      <div className="text-lg font-black font-mono text-purple-400 mt-0.5" dir="ltr">
                        {calculatedSection.SxCm3.toLocaleString('en-US', { maximumFractionDigits: 1 })}{' '}
                        <span className="text-xs text-slate-400 font-normal">cm³</span>
                      </div>
                    </div>

                    {/* Card 6: Sy (Elastic Modulus) */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <span className="text-[11px] text-slate-400 block font-sans">
                        {lang === 'fa' ? 'اساس مقطع الاستیک (Sy)' : 'Elastic Modulus (Sy)'}
                      </span>
                      <div className="text-lg font-black font-mono text-purple-400 mt-0.5" dir="ltr">
                        {calculatedSection.SyCm3.toLocaleString('en-US', { maximumFractionDigits: 1 })}{' '}
                        <span className="text-xs text-slate-400 font-normal">cm³</span>
                      </div>
                    </div>

                    {/* Card 7: rx (Radius of Gyration) */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <span className="text-[11px] text-slate-400 block font-sans">
                        {lang === 'fa' ? 'شعاع ژیراسیون (rx = √Ix/A)' : 'Radius of Gyration (rx)'}
                      </span>
                      <div className="text-lg font-black font-mono text-teal-400 mt-0.5" dir="ltr">
                        {calculatedSection.rxCm.toFixed(2)}{' '}
                        <span className="text-xs text-slate-400 font-normal">cm</span>
                      </div>
                    </div>

                    {/* Card 8: ry (Radius of Gyration) */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <span className="text-[11px] text-slate-400 block font-sans">
                        {lang === 'fa' ? 'شعاع ژیراسیون (ry = √Iy/A)' : 'Radius of Gyration (ry)'}
                      </span>
                      <div className="text-lg font-black font-mono text-teal-400 mt-0.5" dir="ltr">
                        {calculatedSection.ryCm.toFixed(2)}{' '}
                        <span className="text-xs text-slate-400 font-normal">cm</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* MODAL FOOTER */}
        {/* ========================================================= */}
        <div className="px-5 py-3 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between shrink-0 text-xs">
          <div className="text-slate-500 flex items-center gap-1.5 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Xvira PRO v4.3 Structural Engineering Engine</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition-all cursor-pointer"
          >
            {lang === 'fa' ? 'بستن' : 'Close'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
