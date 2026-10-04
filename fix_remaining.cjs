const fs = require('fs');

let loc = fs.readFileSync('src/locales.ts', 'utf8');
const newTrans = `
    designMethod: { fa: 'روش طراحی', en: 'Design Method', tr: 'Tasarım Yöntemi', ar: 'طريقة التصميم' },
    axialForceWithUnit: { fa: 'نیروی محوری [kN]', en: 'Axial Force (Tension) [kN]', tr: 'Eksenel Kuvvet [kN]', ar: 'القوة المحورية [kN]' },
    seismicSystemSpec: { fa: 'سیستم لرزه‌ای (AISC 341)', en: 'Seismic System (AISC 341)', tr: 'Sismik Sistem (AISC 341)', ar: 'النظام الزلزالي (AISC 341)' },
    topFlange: { fa: 'بال بالا', en: 'Top Flange', tr: 'Üst Başlık', ar: 'الشفة العلوية' },
    bottomFlange: { fa: 'بال پایین', en: 'Bottom Flange', tr: 'Alt Başlık', ar: 'الشفة السفلية' },
    geometryChecks: { fa: 'کنترل‌های هندسی', en: 'Geometry Checks', tr: 'Geometri Kontrolleri', ar: 'فحوصات الهندسة' },
    pitch: { fa: 'فاصله پیچ‌ها (s)', en: 'Pitch (s)', tr: 'Adım (s)', ar: 'خطوة (s)' },
    edge: { fa: 'فاصله لبه (Le)', en: 'Edge (Le)', tr: 'Kenar (Le)', ar: 'حافة (Le)' },
    loading3d: { fa: 'در حال بارگذاری موتور سه‌بعدی...', en: 'Loading 3D Engine...', tr: '3B Motor Yükleniyor...', ar: 'جاري تحميل المحرك ثلاثي الأبعاد...' },
    appliedLoads: { fa: 'بارها و مشخصات', en: 'Applied Loads & Properties', tr: 'Uygulanan Yükler ve Özellikler', ar: 'الأحمال والخصائص المطبقة' },
    materialFu: { fa: 'مقاومت نهایی (Fu)', en: 'Material Fu', tr: 'Malzeme Fu', ar: 'المادة Fu' },
    boltSpec: { fa: 'مشخصات پیچ', en: 'Bolt Spec', tr: 'Cıvata Özellikleri', ar: 'مواصفات المسمار' },
    electrodeSpec: { fa: 'الکترود جوش', en: 'Electrode', tr: 'Elektrot', ar: 'قطب كهربائي' },
    readyForMfg: { fa: 'آماده برای ساخت', en: 'Ready for Manufacturing', tr: 'Üretime Hazır', ar: 'جاهز للتصنيع' },
    revisionReq: { fa: 'نیاز به بازنگری', en: 'Revision Required', tr: 'Revizyon Gerekli', ar: 'مطلوب مراجعة' },
    unitSystem: { fa: 'سیستم واحد: متریک (SI)', en: 'Unit System: Metric (SI)', tr: 'Birim Sistemi: Metrik (SI)', ar: 'نظام الوحدات: متري (SI)' },
    bolts: { fa: 'پیچ‌ها', en: 'Bolts', tr: 'Cıvatalar', ar: 'مسامير' },
    welds: { fa: 'جوش‌ها', en: 'Welds', tr: 'Kaynaklar', ar: 'لحام' },
    noProjects: { fa: 'هیچ پروژه‌ای یافت نشد.', en: 'No saved projects found.', tr: 'Kaydedilmiş proje bulunamadı.', ar: 'لم يتم العثور على مشاريع محفوظة.' },
    savedAt: { fa: 'ذخیره شده:', en: 'Saved:', tr: 'Kaydedildi:', ar: 'تم الحفظ:' },
    statusStr: { fa: 'وضعیت:', en: 'Status:', tr: 'Durum:', ar: 'الحالة:' },
  };
`;
loc = loc.replace('};', newTrans);
fs.writeFileSync('src/locales.ts', loc, 'utf8');

let app = fs.readFileSync('src/App.tsx', 'utf8');

app = app.replace('Design Method', '{t(\'designMethod\', lang)}');
app = app.replace('Axial Force (Tension) [kN]', '{t(\'axialForceWithUnit\', lang)}');
app = app.replace('Seismic System (AISC 341)', '{t(\'seismicSystemSpec\', lang)}');
app = app.replace('Top Flange', '{t(\'topFlange\', lang)}');
app = app.replace('Bottom Flange', '{t(\'bottomFlange\', lang)}');
app = app.replace('Geometry Checks', '{t(\'geometryChecks\', lang)}');
app = app.replace('Pitch (s)', '{t(\'pitch\', lang)}');
app = app.replace('Edge (Le)', '{t(\'edge\', lang)}');
app = app.replace('Loading 3D Engine...', '{t(\'loading3d\', lang)}');
app = app.replace('Applied Loads & Properties', '{t(\'appliedLoads\', lang)}');
app = app.replace('Material Fu', '{t(\'materialFu\', lang)}');
app = app.replace('Bolt Spec', '{t(\'boltSpec\', lang)}');
app = app.replace('Electrode', '{t(\'electrodeSpec\', lang)}'); // Care not to replace Electrode imported var
app = app.replace('>Electrode<', '>{t(\'electrodeSpec\', lang)}<'); 

app = app.replace('Status: {results.isPass ? \'Ready for Manufacturing\' : \'Revision Required\'}', 
  '{t(\'statusStr\', lang)} {results.isPass ? t(\'readyForMfg\', lang) : t(\'revisionReq\', lang)}');

app = app.replace('Unit System: Metric (SI)', '{t(\'unitSystem\', lang)}');
app = app.replace('>Bolts<', '>{t(\'bolts\', lang)}<');
app = app.replace('>Welds<', '>{t(\'welds\', lang)}<');
app = app.replace('No saved projects found.', '{t(\'noProjects\', lang)}');
app = app.replace('Saved:', '{t(\'savedAt\', lang)}');

// Fix the title thing: `const title = lang === 'fa' ? title_fa : title_en;` -> `const title = lang === 'fa' || lang === 'ar' ? title_fa : title_en;`  in CalculationReport if it exists there, but actually we will do:
// I'll leave the title thing for now or check calculator output.

fs.writeFileSync('src/App.tsx', app, 'utf8');
