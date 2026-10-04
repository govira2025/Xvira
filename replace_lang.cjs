const fs = require('fs');
const path = require('path');

function replaceInFile(filePath, replacements) {
    let content = fs.readFileSync(filePath, 'utf8');
    for (const [target, replacement] of replacements) {
        content = content.split(target).join(replacement);
    }
    fs.writeFileSync(filePath, content, 'utf8');
}

// App.tsx
replaceInFile('src/App.tsx', [
    ["lang === 'fa' ? 'پروژه ها با موفقیت وارد شدند' : 'Projects imported successfully!'", "t('projectsImported', lang)"],
    ["lang === 'fa' ? 'خطا در خواندن فایل' : 'Error parsing file'", "t('errorParsing', lang)"],
    ["lang === 'fa' ? 'rtl' : 'ltr'", "lang === 'fa' || lang === 'ar' ? 'rtl' : 'ltr'"],
    ["lang === 'fa' ? 'کنترل' : 'Check'", "t('check', lang)"],
    ["lang === 'fa' ? 'طراحی' : 'Design'", "t('design', lang)"],
    ["lang === 'fa' ? 'نوع پیکربندی اتصال' : 'Connection Support'", "t('connectionSupport', lang)"],
    ["lang === 'fa' ? 'نوع اتصال برشی' : 'Connection Type'", "t('connectionType', lang)"],
    ["lang === 'fa' ? 'جفت نبشی جان' : 'Double Angle (Web)'", "t('doubleAngleWeb', lang)"],
    ["lang === 'fa' ? 'ورق جان (Fin Plate)' : 'Single Plate (Fin)'", "t('singlePlateFin', lang)"],
    ["lang === 'fa' ? 'ورق انتهایی برشی' : 'Shear End-Plate'", "t('shearEndPlate', lang)"],
    ["lang === 'fa' ? 'برش انتهای تیر (Cope)' : 'Beam Cope'", "t('beamCope', lang)"],
    ["lang === 'fa' ? 'بدون برش' : 'None'", "t('none', lang)"],
    ["lang === 'fa' ? 'فقط بال بالا' : 'Top Flange Only'", "t('topFlangeOnly', lang)"],
    ["lang === 'fa' ? 'فقط بال پایین' : 'Bottom Flange Only'", "t('bottomFlangeOnly', lang)"],
    ["lang === 'fa' ? 'هر دو بال' : 'Both Flanges'", "t('bothFlanges', lang)"],
    ["lang === 'fa' ? 'طول برش (dc)' : 'Cope Length (dc)'", "t('copeLength', lang)"],
    ["lang === 'fa' ? 'عمق برش (c)' : 'Cope Depth (c)'", "t('copeDepth', lang)"],
    ["(lang === 'fa' ? 'مقطع ورق' : 'Plate Section')", "t('plateSection', lang)"],
    ["lang === 'fa' ? 'رزوه در صفحه برش' : 'Threads in Shear Plane'", "t('threadsInShearPlane', lang)"],
    ["lang === 'fa' ? 'شامل (N)' : 'Included (N)'", "t('included', lang)"],
    ["lang === 'fa' ? 'خارج (X)' : 'Excluded (X)'", "t('excluded', lang)"],
    ["lang === 'fa' ? 'نمای سه‌بعدی' : '3D View'", "t('view3d', lang)"],
    ["lang === 'fa' ? 'نقشه دو‌بعدی' : '2D Drawing'", "t('view2d', lang)"],
    ["lang === 'fa' ? 'دفترچه محاسبات' : 'Report'", "t('report', lang)"],
    ["(lang === 'fa' ? 'ورق' : 'Plate')", "t('plate', lang)"],
    ["lang === 'fa' ? 'مشاهده دفترچه محاسبات' : 'Calculation Log'", "t('calculationLog', lang)"],
    ["lang === 'fa' ? 'مدیریت پروژه ها' : 'Saved Projects'", "t('savedProjects', lang)"],
    ["lang === 'fa' ? 'ورود' : 'Import'", "t('import', lang)"],
    ["lang === 'fa' ? 'خروجی' : 'Export'", "t('export', lang)"],
    ["lang === 'fa' ? 'تنظیمات' : 'Settings'", "t('settings', lang)"],
    ["lang === 'fa' ? 'اعمال و بستن' : 'Apply & Close'", "t('applyClose', lang)"],
    ["lang === 'fa' ? 'رنگ‌بندی' : 'Theme'", "t('theme', lang)"],
    ["lang === 'fa' ? 'زبان' : 'Language'", "t('language', lang)"],
    ["<option value=\"Box\">Box Column</option>", "<option value=\"Box\">{t('boxColumn', lang)}</option>"],
    ["<option value=\"Cruciform\">Cruciform (چلیپا)</option>", "<option value=\"Cruciform\">{t('cruciformColumn', lang)}</option>"],
    ["<option value=\"H\">H-Section</option>", "<option value=\"H\">{t('hSection', lang)}</option>"],
    ["<option value=\"PlateGirder\">Plate Girder</option>", "<option value=\"PlateGirder\">{t('plateGirder', lang)}</option>"],
    ["<label className=\"text-[9px] text-slate-500\">Height (mm)</label>", "<label className=\"text-[9px] text-slate-500\">{t('height', lang)}</label>"],
    ["<label className=\"text-[9px] text-slate-500\">Width (mm)</label>", "<label className=\"text-[9px] text-slate-500\">{t('width', lang)}</label>"],
    ["<label className=\"text-[9px] text-slate-500\">Web Thk (mm)</label>", "<label className=\"text-[9px] text-slate-500\">{t('webThickness', lang)}</label>"],
    ["<label className=\"text-[9px] text-slate-500\">Flange Thk (mm)</label>", "<label className=\"text-[9px] text-slate-500\">{t('flangeThickness', lang)}</label>"],
    ["<option value=\"Equal\">بال برابر (Equal Angle)</option>", "<option value=\"Equal\">{t('equalAngle', lang)}</option>"],
    ["<option value=\"Unequal\">بال نابرابر (Unequal Angle)</option>", "<option value=\"Unequal\">{t('unequalAngle', lang)}</option>"],
    ["<label className={labelClass}>Standard</label>", "<label className={labelClass}>{t('standard', lang)}</label>"],
    ["<label className={labelClass}>Grade</label>", "<label className={labelClass}>{t('grade', lang)}</label>"],
    ["<label className={labelClass}>Size</label>", "<label className={labelClass}>{t('size', lang)}</label>"],
    ["<label className={labelClass}>Axial Force (Tension)</label>", "<label className={labelClass}>{t('axialForce', lang)}</label>"],
    ["<label className={labelClass}>Seismic System</label>", "<label className={labelClass}>{t('seismicSystem', lang)}</label>"],
    ["<option value=\"none\">None / Gravity</option>", "<option value=\"none\">{t('gravityOnly', lang)}</option>"],
    ["<option value=\"smf\">Special Moment Frame (SMF)</option>", "<option value=\"smf\">{t('smf', lang)}</option>"],
    ["<option value=\"imf\">Intermediate Moment Frame (IMF)</option>", "<option value=\"imf\">{t('imf', lang)}</option>"],
    ["<option value=\"scbf\">Special Concentrically Braced Frame</option>", "<option value=\"scbf\">{t('scbf', lang)}</option>"],
]);

// CalculationReport.tsx
replaceInFile('src/components/CalculationReport.tsx', [
    ["lang === 'fa' ? 'برای مشاهده ریز محاسبات، روی دکمه محاسبه کلیک کنید.' : 'Click calculate to view the step-by-step report.'", "t('clickCalculate', lang)"],
    ["lang === 'fa' ? 'گزارش محاسبات اتصال فولادی' : 'Steel Connection Design Report'", "t('engineeringReport', lang)"],
    ["lang === 'fa' ? 'دفترچه محاسبات مهندسی' : 'Engineering Calculation Report'", "t('engineeringReport', lang)"],
    ["lang === 'fa' ? 'در حال تولید...' : 'Generating...'", "t('generating', lang)"],
    ["lang === 'fa' ? 'دانلود PDF' : 'Download PDF'", "t('downloadPdf', lang)"],
    ["lang === 'fa' ? 'گزارش مهندسی اتصال فولادی' : 'Engineering Calculation Report'", "t('engineeringReport', lang)"],
    ["lang === 'fa' ? 'خلاصه وضعیت' : 'Summary'", "t('summary', lang)"],
    ["lang === 'fa' ? 'حداکثر نسبت استفاده (Utilization Ratio):' : 'Maximum Utilization Ratio:'", "t('maxUtilization', lang)"],
    [">Date:<", ">{t('date', lang)}:<"],
    [">Project:<", ">{t('project', lang)}:<"],
    [">Code:<", ">{t('code', lang)}:<"]
]);

// ConnectionSpecs.tsx
replaceInFile('src/components/ConnectionSpecs.tsx', [
    ["lang === 'fa' ? 'مشخصات نهایی اتصال' : 'Connection Specifications'", "t('connectionSpecs', lang)"],
    ["lang === 'fa' ? 'تیر به ستون' : 'Beam-to-Column'", "t('beamToColumn', lang)"],
    ["lang === 'fa' ? 'تیر به تیر' : 'Beam-to-Beam'", "t('beamToBeam', lang)"],
    ["lang === 'fa' ? 'پیچی' : 'Bolted'", "t('bolted', lang)"],
    ["lang === 'fa' ? 'جوشی' : 'Welded'", "t('welded', lang)"],
    ["lang === 'fa' ? 'روش طراحی' : 'Design Method'", "t('designMethod', lang)"],
    ["lang === 'fa' ? 'استانداردها' : 'Standards'", "t('standards', lang)"],
]);

// ConnectionDetailing.tsx
replaceInFile('src/components/ConnectionDetailing.tsx', [
    ["lang === 'fa' ? 'نقشه‌های اجرایی (Detailing)' : 'Execution Drawings (Detailing)'", "t('detailing', lang)"]
]);

// Connection2D.tsx
replaceInFile('src/components/Connection2D.tsx', [
    ["lang === 'fa' ? 'نقشه شماتیک دو‌بعدی' : '2D Schematic Drawing'", "t('2dSchematic', lang)"]
]);

console.log('Replacements completed.');
