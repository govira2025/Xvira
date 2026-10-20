import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, HelpCircle, BookOpen, CheckCircle2, AlertTriangle, ArrowRight, 
  ExternalLink, Layers, ShieldCheck, Cpu, ChevronRight
} from 'lucide-react';
import { Language } from '../../types';
import { isRtlLanguage } from '../../locales';

export type HelpSectionKey = 
  | 'step1_connection_type'
  | 'step2_profiles'
  | 'step3_loads'
  | 'step4_detailing'
  | 'results_dcr'
  | 'fea_stress'
  | 'tekla_cad'
  | 'calc_report'
  | 'digital_stamp'
  | 'erp_fabrication'
  | 'site_inspection'
  | 'team_rbac'
  | 'etabs_bridge';

export interface HelpSectionData {
  titleFa: string;
  titleEn: string;
  codeStandard: string;
  catalogPage: number;
  summaryFa: string;
  summaryEn: string;
  stepsFa: string[];
  stepsEn: string[];
  limitStatesFa: string[];
  limitStatesEn: string[];
  tipsFa: string[];
  tipsEn: string[];
}

export const HELP_SECTIONS: Record<HelpSectionKey, HelpSectionData> = {
  step1_connection_type: {
    titleFa: 'راهنمای انتخاب تیپ و هندسه اتصال سازه‌ای',
    titleEn: 'Connection Type & Structural Geometry Guide',
    codeStandard: 'AISC 360-16 / AISC 358-16 / مبحث ۱۰ مقررات ملی',
    catalogPage: 9,
    summaryFa: 'انتخاب خانواده اتصال (برشی، گیردار لنگری، صفحه ستون، وصله اعضا، یا بادبندهای همگرا/واگرا) بر اساس صلبیت تکیه‌گاهی و فرضیات مدل محاسباتی ETABS.',
    summaryEn: 'Selecting connection family (Shear, Moment, Base Plate, Splice, Bracing) based on support rotational stiffness and structural analysis assumptions.',
    stepsFa: [
      '۱. دسته اصلی اتصال را با توجه به انتقال لنگر یا برش محض مشخص کنید (Shear / Moment / Base Plate / Splice / Gusset).',
      '۲. تیپ اجرایی اتصال را برگزینید؛ به عنوان مثال برای لنگری: ورق روسری و زیرسری (BFP)، مقطع کاهش‌یافته (RBS)، یا ورق انتهایی فلنجی (Bolted End-Plate).',
      '۳. جهت اتصال را نسبت به ستون یا جان/بال عضو اصلی تنظیم نمایید.'
    ],
    stepsEn: [
      '1. Choose primary connection category based on moment transfer requirements (Shear, Moment, Base Plate, Splice, Gusset).',
      '2. Select detailed detailing type: e.g. BFP, RBS, WUF-B, or Bolted End-Plate (4E/4ES/8ES).',
      '3. Configure orientation relative to column major or minor axis.'
    ],
    limitStatesFa: [
      'تعیین رفتار صلب (Rigid)، نیمه‌صلب (Semi-Rigid) یا مفصلی (Pinned per AISC Manual Part 10)',
      'پیش‌شرط‌های شکل‌پذیری لرزه‌ای بر اساس ضوابط اتصالات پیش‌تأییدشده AISC 358'
    ],
    limitStatesEn: [
      'Classification of rotational stiffness (Pinned, PR, FR per AISC Specification)',
      'Seismic prequalification criteria per AISC 358 standards'
    ],
    tipsFa: [
      'برای تیرهای قاب خمشی متوسط یا ویژه (IMF/SMF)، اتصالات پیش‌تاییدشده نظیر BFP یا End-Plate توصیه اکید می‌شوند.',
      'در اتصالات مفصلی، ضخامت ورق اتصال نباید از نصف قطر پیچ بیشتر شود تا دوران مفصلی تامین گردد.'
    ],
    tipsEn: [
      'For IMF/SMF moment frames, use AISC 358 prequalified connections like BFP or Extended End-Plate.',
      'For simple shear connections, limit plate thickness to provide necessary rotational flexibility.'
    ]
  },
  step2_profiles: {
    titleFa: 'راهنمای تخصیص مقاطع و متریال فولادی',
    titleEn: 'Steel Profiles & Material Assignment Guide',
    codeStandard: 'AISC 360-16 Table B4.1b / ASTM A6 / DIN 1025',
    catalogPage: 8,
    summaryFa: 'انتخاب مقاطع استاندارد نورد گرم (IPE, HEA, HEB, W-Shape, UNP, L, HSS) یا مدل‌سازی تیرورق‌ها و ستون‌های باکسی دست‌ساز همراه با تعیین گرید فولادی.',
    summaryEn: 'Selection of standard hot-rolled sections or parametric built-up box and plate girder configurations with ASTM/DIN steel grades.',
    stepsFa: [
      '۱. مقطع ستون را از کاتالوگ استاندارد (IPE, Box, HEB, W) یا حالت تیرورق سفارشی (Built-up) تعریف کنید.',
      '۲. مقطع تیر، نبشی اتصال، یا ورق‌های لچکی را با ابعاد واقعی مهندسی تخصیص دهید.',
      '۳. گرید فولاد (ST37/S235, ST52/S355, A36, A992) را مشخص کنید تا تنش تسلیم (Fy) و گسیختگی (Fu) بارگذاری شود.'
    ],
    stepsEn: [
      '1. Select column section from standard library or define built-up plate girder / box profile.',
      '2. Select beam, clip angle, or gusset plate dimensions.',
      '3. Assign structural steel grade (ST37, ST52, A36, A992) to load precise Fy, Fu, and Ry properties.'
    ],
    limitStatesFa: [
      'کنترل فشردگی لرزه‌ای بال و جان مقاطع (AISC 341-16 Table D1.1)',
      'کنترل لاغری جان تیر در برابر کمانش موضعی در محدوده اتصال'
    ],
    limitStatesEn: [
      'Member slenderness and width-to-thickness ratios (AISC 360 Table B4.1b & AISC 341)',
      'Web local buckling and yielding limits'
    ],
    tipsFa: [
      'در صورت استفاده از مقطع باکس به عنوان ستون، ورق‌های پیوستگی داخلی (Continuity Diaphragm Plates) ضروری است.',
      'برای تیرهای عریض، هم‌پوشانی ضخامت بال تیر با ضخامت ورق روسری در کارایی جوش سرنوشت‌ساز است.'
    ],
    tipsEn: [
      'When using box columns with moment connections, internal continuity diaphragms are required.',
      'Ensure flange thickness compatibility when detailing flange connection plates.'
    ]
  },
  step3_loads: {
    titleFa: 'راهنمای بارگذاری، لنگر و ترکیبات بار LRFD',
    titleEn: 'Design Loads, Demands & Combinations Guide',
    codeStandard: 'AISC 360-16 Chapter B / ASCE 7-16 / مبحث ۶ و ۱۰',
    catalogPage: 9,
    summaryFa: 'تعیین نیروهای تقاضای طراحی شامل برش، لنگر خمشی، نیروی محوری کششی/فشاری، ترکیبات بارگذاری، یا ایمپورت گروهی نیروها از مدل ETABS.',
    summaryEn: 'Specifying factored design demands (Shear Vu, Moment Mu, Axial Pu) or batch importing enveloped combinations directly from ETABS analysis.',
    stepsFa: [
      '۱. نیروهای طراحی را به صورت LRFD (حالات حدی مقاومت نهایی) یا ASD وارد نمایید.',
      '۲. در اتصالات گیردار، علاوه بر لنگر الاستیک، کنترل لنگر تسلیم احتمالی در مفصل پلاستیک (Mpr) فعال می‌شود.',
      '۳. در صورت وجود خروجی اکسل یا MDB از ETABS، از دکمه «ایمپورت از ETABS» برای خواندن خودکار اتصالات استفاده کنید.'
    ],
    stepsEn: [
      '1. Enter factored design demands under LRFD or ASD methodologies.',
      '2. For moment frames, the engine automatically checks plastic hinge capacity Mpr = Cpr*Ry*Fy*Z.',
      '3. Use "Import from ETABS" button to parse envelop frame forces from Excel or Access MDB models.'
    ],
    limitStatesFa: [
      'ترکیبات بار ثقلی و لرزه‌ای (1.2D + 1.0E + 0.5L / 0.9D - 1.0E)',
      'برش ناشی از لنگر محتمل در بر اتصال (Vp = 2*Mpr / Lh + Vgravity)'
    ],
    limitStatesEn: [
      'Strength combinations per ASCE 7 / INBC Section 6',
      'Capacity-limited shear demand at column face (Vp = 2*Mpr / Lh + Vgravity)'
    ],
    tipsFa: [
      'همیشه مقادیر بارهای واردشده به عنوان بارهای نهایی ضریب‌دار (Factored) در نظر گرفته می‌شوند.',
      'برش طراحی در اتصالات گیردار لرزه‌ای بر اساس ظرفیت محتمل تیر محاسبه می‌شود نه برش الاستیک ETABS.'
    ],
    tipsEn: [
      'All demand inputs are factored design loads per LRFD standards.',
      'Seismic moment connection shear demand is governed by beam plastic flexural capacity rather than elastic frame analysis.'
    ]
  },
  step4_detailing: {
    titleFa: 'راهنمای پیچ‌ها، جوش‌ها و جزئیات ورق‌های اتصال',
    titleEn: 'Fasteners, Welds & Detailing Geometry Guide',
    codeStandard: 'AISC 360-16 Chapter J & AWS D1.1/D1.8',
    catalogPage: 10,
    summaryFa: 'پیکربندی گرید پیچ‌ها، قطر، فواصل گام و ردیف، نوع سوراخ‌ها، بعد و طول خط جوش‌ها و ضخامت ورق‌های اتصال.',
    summaryEn: 'Configuring bolt diameter and grade, pitch/gauge spacing, edge distances, weld leg sizes/processes, and plate thicknesses.',
    stepsFa: [
      '۱. گرید پیچ (A325, A490, Grade 8.8, Grade 10.9) و قطر استاندارد را انتخاب کنید.',
      '۲. آرایش پیچ‌ها (تعداد ردیف، ستون، فاصله گام s و فاصله ردیف g) را تنظیم کنید.',
      '۳. ضخامت ورق اتصال و بعد جوش‌های گوشه یا نفوذی (CJP/PJP) را با توجه به ضخامت قطعات مشخص نمایید.'
    ],
    stepsEn: [
      '1. Choose structural bolt grade (A325, A490, 8.8, 10.9) and nominal diameter.',
      '2. Set fastener pattern: rows, columns, longitudinal pitch, transverse gauge, and clear edge distances.',
      '3. Specify plate thickness and weld leg sizes (fillet / CJP groove) compliant with minimum AWS limits.'
    ],
    limitStatesFa: [
      'برش پیچ، کشش پیچ، و لهیدگی جداره سوراخ (AISC J3.6, J3.7, J3.10)',
      'گسیختگی برشی قالبی (Block Shear Rupture per AISC J4.3)',
      'مقاومت برشی فلز جوش و فلز پایه (AISC J2.4 & AWS D1.1)'
    ],
    limitStatesEn: [
      'Bolt shear, tension, and hole bearing / tearout (AISC J3.6, J3.7, J3.10)',
      'Block shear rupture of connection plates (AISC J4.3)',
      'Weld metal shear and base metal fusion zone limits (AISC J2.4)'
    ],
    tipsFa: [
      'فاصله لبه پیچ تا انتهای ورق نباید کمتر از ۱.۵ برابر قطر نامی پیچ باشد (AISC Table J3.4).',
      'حداکثر بعد جوش گوشه در لبه قطعات با ضخامت ۶ میلی‌متر و بیشتر برابر با t - 1.5mm است.'
    ],
    tipsEn: [
      'Maintain minimum edge distance of at least 1.5d to prevent premature tearout.',
      'Maximum fillet weld size along sheared plate edges is thickness minus 1.5 mm.'
    ]
  },
  results_dcr: {
    titleFa: 'راهنمای داشبورد نسبت تقاضا به ظرفیت (DCR) و بنچمارک‌ها',
    titleEn: 'DCR Heatmap Dashboard & Verification Suite Guide',
    codeStandard: 'AISC 360-16 / AISC Design Examples v15.1',
    catalogPage: 6,
    summaryFa: 'مشاهده تفکیکی نسبت‌های تنش DCR، شناخت بحرانی‌ترین کنترل حاکم (Governing Limit State) و مقایسه با بنچمارک‌های استاندارد طلایی AISC.',
    summaryEn: 'Real-time DCR heatmap diagnostics, identifying governing limit state, safety margins, and golden benchmark checks.',
    stepsFa: [
      '۱. نوار وضعیت کلی اتصال را بررسی کنید: سبز (DCR ≤ 1.0 Safe)، قرمز (DCR > 1.0 Overstressed).',
      '۲. کارت‌های حالات حدی (Limit States) را بررسی کنید تا دلیل دقیق اضافه تنش را بیابید.',
      '۳. از دکمه «اصلاح هوشمند (Smart-Fix)» برای بهینه‌سازی خودکار ابعاد یا پیچ‌ها استفاده کنید.'
    ],
    stepsEn: [
      '1. Check global status banner: Green (Safe, DCR ≤ 1.00) vs Red (Failure, DCR > 1.00).',
      '2. Inspect individual limit state cards to pinpoint the exact bottleneck (bearing, rupture, weld shear).',
      '3. Use "Smart-Fix" recommendation engine to automatically resolve governing overstress.'
    ],
    limitStatesFa: [
      'بررسی جامع ۱۸ حالت حدی مجزا به صورت بلادرنگ',
      'اعتبارسنجی ۱۰۰٪ انطباق با بنچمارک‌های تاییدشده AISC Examples'
    ],
    limitStatesEn: [
      'Up to 18 independent limit state checks evaluated simultaneously',
      'Verification against 13 certified AISC Design Examples'
    ],
    tipsFa: [
      'نسبت DCR بهینه اقتصادی بین ۰.۷۵ تا ۰.۹۵ است؛ مقادیر کمتر از ۰.۵ نشان‌دهنده طراحی غیراقتصادی است.',
      'در صورت شکست در برش قالبی، افزایش فاصله ردیف یا گام پیچ‌ها موثرترین راهکار است.'
    ],
    tipsEn: [
      'Optimal economic DCR lies between 0.75 and 0.95; values below 0.50 indicate over-design.',
      'If block shear governs, increasing fastener gauge or pitch is more effective than thickening the plate.'
    ]
  },
  fea_stress: {
    titleFa: 'راهنمای تحلیل تنش المان محدود (FEA Von Mises)',
    titleEn: 'FEA Stress Solver & Visual Heatmap Guide',
    codeStandard: 'CEN/TC 250 (Eurocode 3 part 1-5 / AISC Part 17)',
    catalogPage: 4,
    summaryFa: 'شبیه‌سازی عددی رفتار غیرخطی ورق‌ها، نمایش کانتور تنش فون مایزس و تشخیص تمرکز تنش در اطراف سوراخ‌های پیچ و خطوط جوش.',
    summaryEn: 'Finite element mesh analysis showing Von Mises stress distribution, stress concentrations around bolt holes, and yield progression.',
    stepsFa: [
      '۱. به تب «تحلیل FEA» بروید تا مش‌بندی خودکار المان‌ها و بارگذاری اجزا تولید شود.',
      '۲. کانتور تنش رنگی را بررسی کنید (آبی: الاستیک امن، زرد/قرمز: تسلیم پلاستیک).',
      '۳. توزیع بار بین ردیف‌های مختلف پیچ‌ها را مقایسه نمایید.'
    ],
    stepsEn: [
      '1. Switch to "FEA Analysis" tab to generate plate discretization and fastener boundary springs.',
      '2. Analyze colored contour plot (Blue: Elastic reserve, Yellow/Red: Plastic strain concentration).',
      '3. Observe non-uniform bolt load distribution along the connection depth.'
    ],
    limitStatesFa: [
      'تنش تسلیم فون مایزس ورق در برابر تنش تسلیم مجاز',
      'تمرکز تنش در لبه‌های آزاد و ناحیه سوراخ‌ها'
    ],
    limitStatesEn: [
      'Von Mises yield envelope vs material design strength',
      'Stress concentration factors around bolt hole boundaries'
    ],
    tipsFa: [
      'نقاط تمرکز تنش در نزدیکی ردیف‌های اول و آخر پیچ‌ها نشان‌دهنده رفتار انعطاف‌پذیر ورق اتصال است.',
      'در صورت مشاهده تنش بحرانی در گوشه‌های بازشو، افزودن پخ یا افزایش ضخامت ورق پیشنهاد می‌شود.'
    ],
    tipsEn: [
      'Higher stress concentrations on outer bolt rows reflect non-uniform shear deformation.',
      'Chamfer corners or increase plate thickness to mitigate high stress gradients.'
    ]
  },
  tekla_cad: {
    titleFa: 'راهنمای خروجی‌های ساخت کارگاهی، ماکرو Tekla و DXF',
    titleEn: 'Workshop Fabrication, Tekla Macro & CAD Export Guide',
    codeStandard: 'DSTV-NC / Tekla Open API / AutoCAD DXF Standard',
    catalogPage: 15,
    summaryFa: 'صدور خودکار نقشه‌های اجرایی ۲بعدی اتوکد با لایه‌بندی صنعتی، تولید ماکروی C# برای تکلا استراکچرز، و فایل‌های برش CNC استاندارد NC1.',
    summaryEn: 'Exporting production-ready layered AutoCAD DXF drawings, Tekla Structures Open API C# scripts, and DSTV NC1 files for CNC machines.',
    stepsFa: [
      '۱. برای مدل‌سازی در تکلا: دکمه «ماکرو Tekla Structures» را بزنید و کد C# را مستقیماً در فولدر تکلا کپی کنید.',
      '۲. برای نقشه‌های اتوکد: دکمه «خروجی شیت DXF» را بزنید تا نقشه با مقیاس ۱:۱ و جدول قطعات (BOM) دانلود شود.',
      '۳. برای دستگاه‌های برش CNC: فایل NC1 استاندارد DSTV را با مشخصات سوراخ‌کاری صادر نمایید.'
    ],
    stepsEn: [
      '1. For Tekla Structures: Click "Tekla Macro", copy the compiled C# Open API script into Tekla macro directory.',
      '2. For CAD drawings: Click "Export DXF Sheet" to download full fabrication layout with BOM tables.',
      '3. For CNC machines: Generate standardized DSTV NC1 files containing drilling hole matrices.'
    ],
    limitStatesFa: [
      'لایه‌بندی استاندارد بین‌المللی DXF با علائم جوشکاری AWS',
      'تطابق ۱۰۰٪ مختصات سوراخ‌ها با دستگاه‌های CNC'
    ],
    limitStatesEn: [
      'Strict AIA/ISO CAD layer standards with AWS A2.4 weld symbols',
      'Dimensional fidelity for automated CNC beam lines'
    ],
    tipsFa: [
      'نقشه‌های DXF صادرشده دارای مقیاس دقیق ۱:۱ مهندسی بوده و مستقیماً قابل پلات یا تبدیل به برش پلاسما هستند.',
      'ماکروی تکلا کلیه پارت‌ها، پیچ‌ها و جوش‌ها را با تیپ‌بندی و پارت نامبر یکتا در مدل ۳بعدی ایجاد می‌کند.'
    ],
    tipsEn: [
      'DXF files are exported at precise 1:1 true scale and can be imported directly into CNC nesting software.',
      'Tekla macro creates native model objects with unique part numbers and weld attributes.'
    ]
  },
  calc_report: {
    titleFa: 'راهنمای صدور دفترچه محاسبات فنی و PDF',
    titleEn: 'Engineering Calculation Report & PDF Export Guide',
    codeStandard: 'AISC 360-16 / AISC 358-16 / AISC 341-16 / مبحث ۱۰ مقررات ملی',
    catalogPage: 17,
    summaryFa: 'صدور دفترچه محاسبات فنی جامع مهندسی با شفافیت فرمولاسیون ریاضی و ارقام جایگذاری‌شده، جدول مشخصات Title Block، مهر تایید دیجیتال ۴-چشم و کیوآرکد استعلام آنلاین.',
    summaryEn: 'Exporting comprehensive engineering calculation reports with step-by-step mathematical LaTeX transparency, formal title block, 4-eye digital verification stamp, and scannable inspection QR code.',
    stepsFa: [
      '۱. انتخاب اتصال یا کل پروژه: با دکمه‌های «دفترچه این اتصال» یا «دفترچه کل پروژه» محدوده گزارش را تعیین کنید.',
      '۲. مشخصات سربرگ: با کلیک روی «مشخصات سربرگ» نام پروژه، کارفرما، شماره پرونده، نام مهندس طراح و محاسب کنترل مضاعف را تنظیم نمایید.',
      '۳. چاپ و دانلود PDF: با کلیک روی دکمه «دانلود PDF» دفترچه را در قطع استاندارد A4 با صفحه‌بندی بدون شکستگی المان‌ها ذخیره یا پرینت نمایید.'
    ],
    stepsEn: [
      '1. Select Scope: Toggle between "Single Joint" or "Full Project Dossier" to define the report range.',
      '2. Title Block Setup: Click "Header Info" to configure client, project name, license number, and 4-eyes reviewer credentials.',
      '3. Print / Save PDF: Click "Download Joint PDF" or "Download Full Project Dossier" to generate high-fidelity, page-break optimized A4 documentation.'
    ],
    limitStatesFa: [
      'شفافیت کامل فرمولاسیون: نمایش فرمول پایه، اعداد جایگذاری‌شده و نتیجه محاسباتی به همراه بند آیین‌نامه مربوطه',
      'جدول مشخصات و امضای ۴-چشم: مشخصات مهندس طراح، مهندس کنترل مضاعف و مهر اصالت SHA-256'
    ],
    limitStatesEn: [
      'Mathematical transparency: standard algebraic equation, numeric substitution, and evaluated capacity with code references',
      'Four-Eyes Principle: independent designer and checker credentials with cryptographic SHA-256 tamper-evident seal'
    ],
    tipsFa: [
      'کیوآرکد تعبیه‌شده در بالای دفترچه به مهندس ناظر در کارگاه اجازه می‌دهد با گوشی تلفن، زنده مشخصات قطعات و مدل سه‌بعدی را بررسی کند.',
      'در حالت «دفترچه کل پروژه»، تمامی اتصالات همراه با فهرست مطالب (TOC) و شیت تجمیعی متریال (MTO Schedule) در یک فایل یکپارچه خروجی گرفته می‌شوند.'
    ],
    tipsEn: [
      'Embedded QR code allows site inspectors to scan and verify live part dimensions and 3D geometry instantly.',
      'In Full Project Dossier mode, all building connections are sequentially assembled with Table of Contents and full MTO.'
    ]
  },
  digital_stamp: {
    titleFa: 'راهنمای مهر و امضای دیجیتال و اصل چهار چشم',
    titleEn: 'Digital Verification Stamp & 4-Eyes Principle Guide',
    codeStandard: 'Cryptographic SHA-256 / ISO 27001 Engineering Traceability',
    catalogPage: 7,
    summaryFa: 'صدور گواهی و مهر دیجیتال ضدجعل با اعتبارسنجی رمزنگاری‌شده، کیوآرکد استعلام آنلاین، و الزام قطعی تفکیک هویت طراح و بازبین ذی‌صلاح.',
    summaryEn: 'Cryptographic SHA-256 digital stamp issuance, online QR verification, and mandatory separation of designer and checker user identities.',
    stepsFa: [
      '۱. محاسبات اتصال باید به طور کامل همگرا و وضعیت DCR مجاز (DCR ≤ 1.0) باشد.',
      '۲. طراح محاسب فرم را امضا می‌کند؛ سپس بازبین مجزا (Checker) پروژه را بررسی و تایید می‌نماید.',
      '۳. مهر رسمی با هش ۲۵۶ بیتی و کیوآرکد یکتا صادر و در دفترچه محاسبات درج می‌شود.'
    ],
    stepsEn: [
      '1. Ensure connection design is fully resolved and safe (all DCRs ≤ 1.00).',
      '2. The primary structural designer signs off; a distinct licensed reviewer verifies and checks.',
      '3. A tamper-proof SHA-256 cryptographic stamp and QR verification code are embedded in the report.'
    ],
    limitStatesFa: [
      'منع قطعی خودتأییدی (Designer ID !== Checker ID)',
      'استعلام بلادرنگ در پایگاه داده ابری و ابطال‌پذیری در صورت تغییر پارامترها'
    ],
    limitStatesEn: [
      'Strict four-eyes enforcement: Designer ID must differ from Checker ID',
      'Real-time cloud database verification with automatic revocation if geometry changes'
    ],
    tipsFa: [
      'امضای دیجیتال در صورت هرگونه تغییر در بارهای طراحی یا مقاطع به صورت خودکار به وضعیت «نیازمند بازبینی مجدد» تغییر می‌کند.',
      'اسکن کیوآرکد روی دفترچه محاسبات، اصالت و تاریخچه تاییدیه را در سرور ابری نمایش می‌دهد.'
    ],
    tipsEn: [
      'Modifying any load or geometry parameter automatically invalidates the stamp until re-verified.',
      'Scanning the report QR code opens the cloud verification certificate showing full approval provenance.'
    ]
  },
  erp_fabrication: {
    titleFa: 'راهنمای ماژول انبارداری و ردیابی خط تولید کارخانه',
    titleEn: 'Workshop Inventory & Fabrication Tracking Guide',
    codeStandard: 'EN 1090-2 Execution of Steel Structures / ISO 9001',
    catalogPage: 18,
    summaryFa: 'مدیریت موجودی انبار مقاطع و ورق‌ها با شماره ذوب، دستور کارهای برش و مونتاژ کارگاهی، و ثبت تجمیعی اوزان متریال.',
    summaryEn: 'Managing raw structural inventory with mill certificates, tracking cutting/assembly work orders, and real-time tonnage reconciliation.',
    stepsFa: [
      '۱. مقاطع ورودی و ورق‌ها را با شماره ذوب (Heat No) و سرتیفیکیت در انبار ثبت کنید.',
      '۲. برای هر پارت اتصال، دستور کار برش و سوراخ‌کاری با وزن دقیق ایجاد نمایید.',
      '۳. مراحل پیشرفت ساخت از برش تا مونتاژ، جوشکاری و رنگ را در خط تولید ردیابی کنید.'
    ],
    stepsEn: [
      '1. Log raw steel beams, plates, and fasteners with mill certificate heat numbers.',
      '2. Issue automated fabrication work orders linked to connection geometry and exact weight.',
      '3. Track shop progress through cutting, fit-up assembly, welding, and painting stages.'
    ],
    limitStatesFa: [
      'کنترل اتمیک تراکنش‌های انبار و جلوگیری از کسری متریال',
      'ردیابی اصالت فولاد و تطابق با استاندارد ساخت سازه‌های فولادی'
    ],
    limitStatesEn: [
      'Atomic inventory transactions preventing negative balances and overdrafts',
      'Full mill test report traceability for structural compliance'
    ],
    tipsFa: [
      'ثبت شماره ذوب فولاد برای پروژه‌های با درجه اهمیت ویژه و بازرسی‌های نظام مهندسی ضروری است.',
      'با اتصال وزن اتصالات به ماژول فاکتور و صورت‌وضعیت، بهای تمام‌شده بر اساس وزن نهایی محاسبه می‌شود.'
    ],
    tipsEn: [
      'Mill certificate heat numbers are required for critical structural audits.',
      'Connection weights automatically feed project billing and cost estimation modules.'
    ]
  },
  site_inspection: {
    titleFa: 'راهنمای نظارت نصب، آچارکشی و بازرسی جوش QA/QC',
    titleEn: 'Site Erection, Bolt Torque & Weld QA/QC Guide',
    codeStandard: 'RCSC Specification for Structural Joints / AWS D1.1 NDT',
    catalogPage: 20,
    summaryFa: 'ثبت بازرسی‌های کارگاهی و میدانی، آزمون‌های غیرمخرب جوش (VT, UT, MT, RT)، و کالیبراسیون ترک‌متر آچارکشی پیچ‌های پرمقاومت.',
    summaryEn: 'Logging site inspection checklists, non-destructive weld examinations (VT, UT, MT), and calibrated torque wrench inspections.',
    stepsFa: [
      '۱. چک‌لیست بازرسی اتصال مورد نظر را در کارگاه یا محل پروژه باز کنید.',
      '۲. وضعیت سفت‌شدگی پیچ‌ها (روش چرخش مهره یا آچار ترک‌متر کالیبره‌شده) را ثبت نمایید.',
      '۳. گزارش آزمون‌های چشمی و التراسونیک جوش‌ها را با شماره گواهینامه بازرس ثبت کنید.'
    ],
    stepsEn: [
      '1. Open connection inspection checklist for shop or site erection.',
      '2. Verify high-strength bolt pre-tensioning (turn-of-nut method or calibrated torque wrench).',
      '3. Record visual and non-destructive weld testing results with inspector credentials.'
    ],
    limitStatesFa: [
      'حداقل پیش‌تنیدگی پیچ‌های اصطکاکی مطابق جدول RCSC',
      'معیارهای پذیرش عیوب جوشکاری مطابق استاندارد AWS D1.1'
    ],
    limitStatesEn: [
      'Minimum required bolt pretension per RCSC Table 5.1',
      'Weld visual and ultrasonic acceptance criteria per AWS D1.1'
    ],
    tipsFa: [
      'قبل از شروع جوشکاری، پیش‌گرمایش متریال با ضخامت‌های بالای ۲۵ میلی‌متر باید بررسی شود.',
      'تمام گزارش‌های بازرسی با امضای دیجیتال کارگاهی ثبت و ضمیمه شناسنامه نهایی پروژه می‌گردد.'
    ],
    tipsEn: [
      'Verify required preheat temperatures for plates thicker than 25 mm prior to welding.',
      'Digital inspection records are permanently archived with project fabrication dossier.'
    ]
  },
  team_rbac: {
    titleFa: 'راهنمای مدیریت اعضای دفتر فنی و سطوح دسترسی (RBAC)',
    titleEn: 'Technical Team Management & RBAC Permissions Guide',
    codeStandard: 'Role-Based Access Control / Four-Eyes Engineering Governance',
    catalogPage: 22,
    summaryFa: 'دعوت و مدیریت مهندسان دفتر فنی، تخصیص نقش‌ها (مالک، مدیر ارشد، محاسب، بازبین، مدل‌ساز تکلا، بازرس کیفی) و اعمال ماتریس دسترسی‌ها.',
    summaryEn: 'Inviting and administering technical office staff, assigning engineering roles, and enforcing role-based permissions matrix.',
    stepsFa: [
      '۱. روی دکمه «+ افزودن / دعوت عضو جدید» در پنجره مدیریت اعضا کلیک کنید.',
      '۲. مشخصات، ایمیل، شماره نظام مهندسی و نقش سازمانی عضو را وارد نمایید.',
      '۳. در تب «ماتریس نقش‌ها و دسترسی‌ها»، حدود اختیارات (طراحی، بازبینی، مهر، انبار، تکلا) را مشاهده و تنظیم کنید.'
    ],
    stepsEn: [
      '1. Click "+ Add / Invite New Member" in the Team Management workspace.',
      '2. Enter member name, email, engineering license number, and technical role.',
      '3. Review the "Roles & Permissions Matrix" to audit permissions for design, stamping, or ERP.'
    ],
    limitStatesFa: [
      'تفکیک نقش طراح از بازبین جهت انطباق با اصل چهار چشم',
      'حفظ امنیت اطلاعات و ایزولاسیون پروژه‌های دفاتر فنی مجزا'
    ],
    limitStatesEn: [
      'Separation of designer from reviewer to satisfy four-eyes verification mandate',
      'Tenant isolation ensuring strict confidential project data protection'
    ],
    tipsFa: [
      'برای صدور تاییدیه نهایی محاسبات، حضور حداقل یک کاربر با نقش بازبین (Reviewer) یا مدیر ارشد دارای شماره پروانه الزامی است.',
      'نقش‌های اجرایی کارگاه می‌توانند دسترسی محدود به ماژول‌های انبار و بازرسی بدون دسترسی به تغییر پارامترهای محاسباتی داشته باشند.'
    ],
    tipsEn: [
      'Final approved calculation status requires at least one distinct licensed Reviewer or Owner sign-off.',
      'Fabrication and site inspection staff can be granted ERP-only access without altering connection calculations.'
    ]
  },
  etabs_bridge: {
    titleFa: 'راهنمای لینک ارتباطی با نرم‌افزار ETABS و بارگذاری گروهی',
    titleEn: 'ETABS Integration & Batch Frame Demands Guide',
    codeStandard: 'CSI ETABS Open API / Excel Frame Forces Export',
    catalogPage: 14,
    summaryFa: 'استخراج مستقیم نیروهای طراحی اتصالات از فایل‌های تحلیلی ETABS، گروه‌بندی خودکار تیپ‌های سازه و طراحی انبوه اتصالات در چند ثانیه.',
    summaryEn: 'Direct extraction of enveloped beam and column forces from ETABS models, automated connection grouping, and batch design.',
    stepsFa: [
      '۱. جدول Frame Forces یا خروجی Excel / MDB مدل ETABS را ذخیره کنید.',
      '۲. از بخش «مدیریت پروژه و فایل‌ها -> اتصال به ETABS» فایل مربوطه را آپلود کنید.',
      '۳. ماژول به صورت خودکار بحرانی‌ترین ترکیب بارها را برای اتصالات تیر به ستون و پای‌ستون‌ها استخراج می‌کند.'
    ],
    stepsEn: [
      '1. Export Element Joint Forces or Frame Forces table from ETABS to Excel or Access MDB format.',
      '2. Navigate to "Project Management -> Link ETABS" and upload the data sheet.',
      '3. The batch processor extracts governing envelope load cases for all structural nodes.'
    ],
    limitStatesFa: [
      'پوش بحرانی لنگر خمشی، برش همزمان و نیروی محوری در بر تکیه‌گاه',
      'تطابق مشخصات مقاطع ETABS با بانک اطلاعاتی مقاطع استاندارد'
    ],
    limitStatesEn: [
      'Governing envelope of moment, simultaneous shear, and axial forces at support face',
      'Automated mapping of ETABS section labels to standardized database profiles'
    ],
    tipsFa: [
      'اطمینان حاصل کنید که نیروهای خروجی ETABS در انتهای تیر (موقعیت بر تکیه‌گاه) خوانده شوند.',
      'ترکیبات بارگذاری باید شامل اثرات لرزه‌ای متعامد (۱۰۰-۳۰) و بارهای تشدیدیافته باشند.'
    ],
    tipsEn: [
      'Ensure output station selected corresponds to beam end at column face.',
      'Envelope load cases should account for orthogonal seismic combinations and amplified seismic demands.'
    ]
  }
};

interface SectionHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  sectionKey: HelpSectionKey | null;
  lang: Language;
  onOpenCatalogPage?: (pageNumber: number) => void;
}

export const SectionHelpModal: React.FC<SectionHelpModalProps> = ({
  isOpen,
  onClose,
  sectionKey,
  lang,
  onOpenCatalogPage
}) => {
  const isFa = lang === 'fa' || lang === 'ar' || lang === 'ku' || lang === 'ur';

  if (!isOpen || !sectionKey) return null;

  const data = HELP_SECTIONS[sectionKey] || HELP_SECTIONS.step1_connection_type;

  const handleOpenCatalog = () => {
    onClose();
    if (onOpenCatalogPage) {
      onOpenCatalogPage(data.catalogPage);
    }
  };

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
        dir={isFa ? 'rtl' : 'ltr'}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-slate-800 dark:text-slate-100"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-850/70 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0 shadow-xs">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                    {data.codeStandard}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {isFa ? `کاتالوگ: صفحه ${data.catalogPage}` : `Catalog: Page ${data.catalogPage}`}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {isFa ? data.titleFa : data.titleEn}
                </h3>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm custom-scrollbar">
            {/* Overview Box */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 leading-relaxed text-slate-600 dark:text-slate-300">
              <p>{isFa ? data.summaryFa : data.summaryEn}</p>
            </div>

            {/* Step-by-Step User Instructions */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-xs uppercase tracking-wide">
                <Layers className="w-4 h-4 text-amber-500" />
                <span>{isFa ? 'مراحل گام‌به‌گام کاربری در این بخش' : 'Step-by-Step User Workflow'}</span>
              </h4>
              <div className="space-y-2">
                {(isFa ? data.stepsFa : data.stepsEn).map((step, idx) => (
                  <div 
                    key={idx} 
                    className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800/80"
                  >
                    <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-500 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <span className="text-slate-700 dark:text-slate-200 leading-normal text-xs sm:text-sm">
                      {step}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Criteria & Limit States */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-xs uppercase tracking-wide">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>{isFa ? 'معیارهای محاسباتی و حالات حدی آیین‌نامه' : 'Code Criteria & Governed Limit States'}</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(isFa ? data.limitStatesFa : data.limitStatesEn).map((ls, idx) => (
                  <div 
                    key={idx} 
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{ls}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Engineering Tips & Pitfalls */}
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-2">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-xs uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>{isFa ? 'نکات طلایی و خطاهای متداول طراحی' : 'Engineering Best Practices & Common Pitfalls'}</span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc list-inside ps-1 leading-relaxed">
                {(isFa ? data.tipsFa : data.tipsEn).map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Footer with Catalog Redirect */}
          <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850/80 shrink-0">
            <button
              onClick={handleOpenCatalog}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold transition-all cursor-pointer active:scale-95 group shadow-2xs"
            >
              <BookOpen className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
              <span>
                {isFa 
                  ? `مطالعه کامل در کاتالوگ جامع (صفحه ${data.catalogPage})` 
                  : `Read Complete Chapter in 24-Page Catalog (Page ${data.catalogPage})`}
              </span>
              <ChevronRight className={`w-3.5 h-3.5 ${isFa ? 'rotate-180' : ''}`} />
            </button>

            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
            >
              {isFa ? 'بستن راهنما' : 'Close Guide'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
