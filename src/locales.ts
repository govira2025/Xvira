import { Language } from './types';

export const dictionary: Record<string, { fa: string; en: string; tr: string; ar: string }> = {
    appTitle: { fa: 'طراح اتصالات فولادی', en: 'Steel Connection Designer', tr: 'Çelik Bağlantı Tasarımcısı', ar: 'مصمم الوصلات الفولاذية' },
    appSubtitle: { fa: 'Xvira | بر اساس AISC و EN', en: 'Xvira | AISC & EN Standards', tr: 'Xvira | AISC & EN Standartları', ar: 'Xvira | معايير AISC و EN' },
    connectionType: { fa: 'نوع اتصال', en: 'Connection Type', tr: 'Bağlantı Türü', ar: 'نوع الوصلة' },
    beamToColumn: { fa: 'تیر به ستون', en: 'Beam to Column', tr: 'Kirişten Kolona', ar: 'جائز إلى عمود' },
    beamToBeam: { fa: 'تیر به تیر', en: 'Beam to Beam', tr: 'Kirişten Kirişe', ar: 'جائز إلى جائز' },
    fasteningMethod: { fa: 'روش اتصال', en: 'Fastening Method', tr: 'Bağlama Yöntemi', ar: 'طريقة التثبيت' },
    welded: { fa: 'جوشی', en: 'Welded', tr: 'Kaynaklı', ar: 'ملحوم' },
    bolted: { fa: 'پیچی', en: 'Bolted', tr: 'Cıvatalı', ar: 'بمسامير' },
    columnSection: { fa: 'مقطع ستون', en: 'Column Section', tr: 'Kolon Kesiti', ar: 'مقطع العمود' },
    beamSection: { fa: 'مقطع تیر', en: 'Beam Section', tr: 'Kiriş Kesiti', ar: 'مقطع الجائز' },
    angleSection: { fa: 'مقطع نبشی', en: 'Angle Section', tr: 'Köşebent Kesiti', ar: 'مقطع الزاوية' },
    plateSection: { fa: 'مقطع ورق', en: 'Plate Section', tr: 'Plaka Kesiti', ar: 'مقطع اللوح' },
    material: { fa: 'فولاد مصرفی', en: 'Steel Material', tr: 'Çelik Malzemesi', ar: 'مادة الفولاذ' },
    boltType: { fa: 'نوع پیچ', en: 'Bolt Type', tr: 'Cıvata Türü', ar: 'نوع المسمار' },
    boltLayout: { fa: 'آرایش پیچ‌ها', en: 'Bolt Layout', tr: 'Cıvata Düzeni', ar: 'ترتيب المسامير' },
    rows: { fa: 'تعداد سطر', en: 'Rows', tr: 'Satırlar', ar: 'صفوف' },
    cols: { fa: 'تعداد ستون', en: 'Cols', tr: 'Sütunlar', ar: 'أعمدة' },
    weldSize: { fa: 'بُعد جوش (میلی‌متر)', en: 'Weld Size (mm)', tr: 'Kaynak Boyutu (mm)', ar: 'حجم اللحام (مم)' },
    weldLength: { fa: 'طول جوش (میلی‌متر)', en: 'Weld Length (mm)', tr: 'Kaynak Uzunluğu (mm)', ar: 'طول اللحام (مم)' },
    shearForce: { fa: 'نیروی برشی (kN)', en: 'Shear Force (kN)', tr: 'Kesme Kuvveti (kN)', ar: 'قوة القص (kN)' },
    calculate: { fa: 'محاسبه طراحی', en: 'Calculate Design', tr: 'Tasarımı Hesapla', ar: 'حساب التصميم' },
    results: { fa: 'نتایج محاسبات', en: 'Calculation Results', tr: 'Hesaplama Sonuçları', ar: 'نتائج الحسابات' },
    pass: { fa: 'جوابگو است (Pass)', en: 'Pass', tr: 'Geçti', ar: 'نجاح' },
    fail: { fa: 'رد (Fail)', en: 'Fail', tr: 'Kaldı', ar: 'فشل' },
    utilizationRatio: { fa: 'ضریب بهره‌وری (UR)', en: 'Utilization Ratio (UR)', tr: 'Kullanım Oranı (UR)', ar: 'نسبة الاستخدام (UR)' },
    boltShearCapacity: { fa: 'ظرفیت برشی پیچ‌ها', en: 'Bolt Shear Capacity', tr: 'Cıvata Kesme Kapasitesi', ar: 'سعة قص المسمار' },
    basePlate: { fa: 'کف‌ستون (Base Plate)', en: 'Base Plate', tr: 'Taban Plakası', ar: 'لوح القاعدة' },
    pureAxial: { fa: 'فشار محوری خالص', en: 'Pure Axial Compression', tr: 'Saf Eksenel Basınç', ar: 'ضغط محوري خالص' },
    axialWithMoment: { fa: 'فشار به همراه خمش دو محوره', en: 'Compression + Biaxial Flexure', tr: 'Basınç + Eğilme', ar: 'ضغط مع عزم انحناء' },
    upliftTension: { fa: 'کشش و واژگونی (Uplift)', en: 'Tension / Uplift', tr: 'Çekme / Kaldırma', ar: 'شد / رفع' },
    concreteSupportAndPlate: { fa: 'مشخصات تکیه‌گاه بتنی و صفحه ستون', en: 'Concrete Pedestal & Base Plate', tr: 'Beton Kaide ve Taban Plakası', ar: 'قاعدة الخرسانة ولوح العمود' },
    concreteStrengthFc: { fa: 'مقاومت فشاری مشخصه بتن f\'c', en: 'Concrete Strength f\'c', tr: 'Beton Dayanımı f\'c', ar: 'مقاومة الخرسانة f\'c' },
    pedestalDimensions: { fa: 'ابعاد مقطع پدستال (Bp × Np)', en: 'Pedestal Dimensions (Bp × Np)', tr: 'Kaide Boyutları (Bp × Np)', ar: 'أبعاد القاعدة (Bp × Np)' },
    groutThickness: { fa: 'ضخامت ملات تسطیح گروت (tg)', en: 'Grout Thickness (tg)', tr: 'Grout Harcı Kalınlığı (tg)', ar: 'سماكة مونة التسوية (tg)' },
    basePlateDims: { fa: 'ابعاد صفحه ستون (B × N × tp)', en: 'Base Plate Dims (B × N × tp)', tr: 'Taban Plakası Boyutları', ar: 'أبعاد لوح القاعدة' },
    basePlateB: { fa: 'عرض صفحه B (mm)', en: 'Plate Width B (mm)', tr: 'Plaka Genişliği B (mm)', ar: 'عرض اللوح B (مم)' },
    basePlateN: { fa: 'طول صفحه N (mm)', en: 'Plate Length N (mm)', tr: 'Plaka Uzunluğu N (mm)', ar: 'طول اللوح N (مم)' },
    basePlateTp: { fa: 'ضخامت اولیه ورق tp (mm)', en: 'Initial Thickness tp (mm)', tr: 'Başlangıç Kalınlığı tp (mm)', ar: 'السماكة الأولية للوح tp (مم)' },
    anchorBolts: { fa: 'میل‌مهارها و انکربولت‌ها (Anchor Bolts)', en: 'Anchor Bolts & Rods', tr: 'Ankraj Cıvataları', ar: 'مسامير التثبيت (الإنكر بولت)' },
    anchorGrade: { fa: 'رده فولاد میل‌مهار', en: 'Anchor Steel Grade', tr: 'Ankraj Çelik Kalitesi', ar: 'رتبة فولاذ مسمار التثبيت' },
    anchorDiameter: { fa: 'قطر میل‌مهار', en: 'Anchor Diameter', tr: 'Ankraj Çapı', ar: 'قطر مسمار التثبيت' },
    anchorPattern: { fa: 'تعداد و آرایش میل‌مهارها', en: 'Anchor Pattern & Count', tr: 'Ankraj Düzeni ve Sayısı', ar: 'ترتيب وعدد المسامير' },
    anchorEdge: { fa: 'فاصله تا لبه ورق (e)', en: 'Edge Distance (e)', tr: 'Kenar Mesafesi (e)', ar: 'المسافة إلى الحافة (e)' },
    colToBasePlateWeld: { fa: 'جوش پیرامونی ستون به صفحه ستون', en: 'Column to Base Plate Fillet Weld', tr: 'Kolon Taban Plakası Kaynağı', ar: 'لحام العمود بلوح القاعدة' },
    weldShearCapacity: { fa: 'ظرفیت برشی جوش', en: 'Weld Shear Capacity', tr: 'Kaynak Kesme Kapasitesi', ar: 'سعة قص اللحام' },
    angleBearingCapacity: { fa: 'ظرفیت اتکایی نبشی', en: 'Angle Bearing Capacity', tr: 'Köşebent Taşıma Kapasitesi', ar: 'سعة تحمل الزاوية' },
    beamWebBearingCapacity: { fa: 'ظرفیت اتکایی جان تیر', en: 'Beam Web Bearing Capacity', tr: 'Kiriş Gövdesi Taşıma Kapasitesi', ar: 'سعة تحمل شبكة الجائز' },
    theme: { fa: 'رنگ‌بندی', en: 'Theme', tr: 'Tema', ar: 'السمة' },
    language: { fa: 'زبان', en: 'Language', tr: 'Dil', ar: 'اللغة' },
    inputs: { fa: 'ورودی‌ها', en: 'Inputs', tr: 'Girdiler', ar: 'المدخلات' },
    select: { fa: 'انتخاب کنید...', en: 'Select...', tr: 'Seçiniz...', ar: 'اختر...' },
    design: { fa: 'طراحی', en: 'Design', tr: 'Tasarım', ar: 'تصميم' },
    check: { fa: 'کنترل', en: 'Check', tr: 'Kontrol', ar: 'تحقق' },
    connectionSupport: { fa: 'نوع پیکربندی اتصال', en: 'Connection Support', tr: 'Bağlantı Mesnedi', ar: 'دعم الوصلة' },
    doubleAngleWeb: { fa: 'جفت نبشی جان', en: 'Double Angle (Web)', tr: 'Çift Köşebent (Gövde)', ar: 'زاوية مزدوجة (الشبكة)' },
    slipCritical: { fa: 'اصطکاکی (Slip-Critical)', en: 'Slip-Critical', tr: 'Sürtünmeli (Slip-Critical)', ar: 'حرج الانزلاق' },
    bearingType: { fa: 'اتکایی (Bearing)', en: 'Bearing Type', tr: 'Taşıyıcı (Bearing)', ar: 'نوع تحمل' },
    RBSConnection: { fa: 'مقطع کاهش‌یافته (RBS)', en: 'Reduced Beam Section (RBS)', tr: 'Azaltılmış Kiriş Kesiti (RBS)', ar: 'مقطع الجائز المخفض (RBS)' },
    seatedConnection: { fa: 'نشیمن (Seated)', en: 'Seated Connection', tr: 'Oturmalı (Seated)', ar: 'وصلة جلوس' },
    singlePlateFin: { fa: 'ورق جان (Fin Plate)', en: 'Single Plate (Fin)', tr: 'Tek Plaka (Fin)', ar: 'لوح مفرد (زعنفة)' },
    shearEndPlate: { fa: 'ورق انتهایی برشی', en: 'Shear End-Plate', tr: 'Kesme Uç Plakası', ar: 'لوح طرفي للقص' },
    beamCope: { fa: 'برش انتهای تیر (Cope)', en: 'Beam Cope', tr: 'Kiriş Kesimi (Cope)', ar: 'قطع حافة الجائز' },
    none: { fa: 'بدون برش', en: 'None', tr: 'Yok', ar: 'لا شيء' },
    topFlangeOnly: { fa: 'فقط بال بالا', en: 'Top Flange Only', tr: 'Sadece Üst Başlık', ar: 'الشفة العلوية فقط' },
    bottomFlangeOnly: { fa: 'فقط بال پایین', en: 'Bottom Flange Only', tr: 'Sadece Alt Başlık', ar: 'الشفة السفلية فقط' },
    bothFlanges: { fa: 'هر دو بال', en: 'Both Flanges', tr: 'Her İki Başlık', ar: 'كلا الشفتين' },
    copeLength: { fa: 'طول برش (dc)', en: 'Cope Length (dc)', tr: 'Kesim Uzunluğu (dc)', ar: 'طول القطع (dc)' },
    copeDepth: { fa: 'عمق برش (c)', en: 'Cope Depth (c)', tr: 'Kesim Derinliği (c)', ar: 'عمق القطع (c)' },
    threadsInShearPlane: { fa: 'رزوه در صفحه برش', en: 'Threads in Shear Plane', tr: 'Kesme Düzleminde Dişler', ar: 'الأسنان في مستوى القص' },
    included: { fa: 'شامل (N)', en: 'Included (N)', tr: 'Dahil (N)', ar: 'مشمول (N)' },
    excluded: { fa: 'خارج (X)', en: 'Excluded (X)', tr: 'Hariç (X)', ar: 'مستبعد (X)' },
    view3d: { fa: 'نمای سه‌بعدی', en: '3D View', tr: '3B Görünüm', ar: 'عرض ثلاثي الأبعاد' },
    view2d: { fa: 'نقشه دو‌بعدی', en: '2D Drawing', tr: '2B Çizim', ar: 'رسم ثنائي الأبعاد' },
    report: { fa: 'دفترچه محاسبات', en: 'Report', tr: 'Rapor', ar: 'تقرير' },
    calculationLog: { fa: 'مشاهده دفترچه محاسبات', en: 'Calculation Log', tr: 'Hesaplama Günlüğü', ar: 'سجل الحسابات' },
    savedProjects: { fa: 'مدیریت پروژه ها', en: 'Saved Projects', tr: 'Kaydedilen Projeler', ar: 'المشاريع المحفوظة' },
    import: { fa: 'ورود', en: 'Import', tr: 'İçe Aktar', ar: 'استيراد' },
    export: { fa: 'خروجی', en: 'Export', tr: 'Dışa Aktar', ar: 'تصدير' },
    projectsImported: { fa: 'پروژه ها با موفقیت وارد شدند', en: 'Projects imported successfully!', tr: 'Projeler başarıyla içe aktarıldı!', ar: 'تم استيراد المشاريع بنجاح!' },
    errorParsing: { fa: 'خطا در خواندن فایل', en: 'Error parsing file', tr: 'Dosya ayrıştırma hatası', ar: 'خطأ في تحليل الملف' },
    clickCalculate: { fa: 'برای مشاهده ریز محاسبات، روی دکمه محاسبه کلیک کنید.', en: 'Click calculate to view the step-by-step report.', tr: 'Adım adım raporu görmek için hesapla düğmesine tıklayın.', ar: 'انقر فوق حساب لعرض التقرير خطوة بخطوة.' },
    engineeringReport: { fa: 'گزارش مهندسی اتصال فولادی', en: 'Engineering Calculation Report', tr: 'Mühendislik Hesaplama Raporu', ar: 'تقرير الحسابات الهندسية' },
    generating: { fa: 'در حال تولید...', en: 'Generating...', tr: 'Oluşturuluyor...', ar: 'جاري الإنشاء...' },
    downloadPdf: { fa: 'دانلود PDF', en: 'Download PDF', tr: 'PDF İndir', ar: 'تحميل PDF' },
    summary: { fa: 'خلاصه وضعیت', en: 'Summary', tr: 'Özet', ar: 'الملخص' },
    maxUtilization: { fa: 'حداکثر نسبت استفاده (Utilization Ratio):', en: 'Maximum Utilization Ratio:', tr: 'Maksimum Kullanım Oranı:', ar: 'الحد الأقصى لنسبة الاستخدام:' },
    connectionSpecs: { fa: 'مشخصات نهایی اتصال', en: 'Connection Specifications', tr: 'Bağlantı Özellikleri', ar: 'مواصفات الوصلة' },
    detailing: { fa: 'نقشه‌های اجرایی (Detailing)', en: 'Execution Drawings (Detailing)', tr: 'Uygulama Çizimleri (Detaylandırma)', ar: 'رسومات التنفيذ (التفصيل)' },
    designMethod: { fa: 'روش طراحی', en: 'Design Method', tr: 'Tasarım Yöntemi', ar: 'طريقة التصميم' },
    standards: { fa: 'استانداردها', en: 'Standards', tr: 'Standartlar', ar: 'المعايير' },
    load: { fa: 'بارگذاری', en: 'Load', tr: 'Yükle', ar: 'تحميل' },
    save: { fa: 'ذخیره', en: 'Save', tr: 'Kaydet', ar: 'حفظ' },
    projectsSaved: { fa: 'پروژه با موفقیت ذخیره شد!', en: 'Project Saved Successfully!', tr: 'Proje Başarıyla Kaydedildi!', ar: 'تم حفظ المشروع بنجاح!' },
    plate: { fa: 'ورق', en: 'Plate', tr: 'Plaka', ar: 'لوح' },
    columnBoltBearing: { fa: 'اتکایی پیچ روی ستون', en: 'Column Bolt Bearing', tr: 'Kolon Cıvata Taşıma', ar: 'تحمل مسمار العمود' },
    passed: { fa: 'قبول (Passed)', en: 'Passed', tr: 'Geçti', ar: 'نجاح' },
    failed: { fa: 'رد (Failed)', en: 'Failed', tr: 'Kaldı', ar: 'فشل' },
    designSummary: { fa: 'خلاصه وضعیت', en: 'Design Summary', tr: 'Tasarım Özeti', ar: 'ملخص التصميم' },
    '2dSchematic': { fa: 'نقشه شماتیک دو‌بعدی', en: '2D Schematic Drawing', tr: '2B Şematik Çizim', ar: 'رسم تخطيطي ثنائي الأبعاد' },
    settings: { fa: 'تنظیمات', en: 'Settings', tr: 'Ayarlar', ar: 'الإعدادات' },
    applyClose: { fa: 'اعمال و بستن', en: 'Apply & Close', tr: 'Uygula ve Kapat', ar: 'تطبيق وإغلاق' },
    project: { fa: 'پروژه', en: 'Project', tr: 'Proje', ar: 'مشروع' },
    date: { fa: 'تاریخ', en: 'Date', tr: 'Tarih', ar: 'التاريخ' },
    code: { fa: 'کد', en: 'Code', tr: 'Kod', ar: 'الكود' },
    boxColumn: { fa: 'ستون باکس', en: 'Box Column', tr: 'Kutu Kolon', ar: 'عمود صندوقي' },
    cruciformColumn: { fa: 'ستون چلیپا', en: 'Cruciform Column', tr: 'Haç Kolon', ar: 'عمود صليبي' },
    hSection: { fa: 'مقطع H', en: 'H-Section', tr: 'H Kesit', ar: 'مقطع H' },
    plateGirder: { fa: 'تیر ورق', en: 'Plate Girder', tr: 'Yapma Kiriş', ar: 'جائز لوحي' },
    height: { fa: 'ارتفاع (mm)', en: 'Height (mm)', tr: 'Yükseklik (mm)', ar: 'الارتفاع (مم)' },
    width: { fa: 'عرض (mm)', en: 'Width (mm)', tr: 'Genişlik (mm)', ar: 'العرض (مم)' },
    webThickness: { fa: 'ضخامت جان (mm)', en: 'Web Thickness (mm)', tr: 'Gövde Kalınlığı (mm)', ar: 'سمك الشبكة (مم)' },
    flangeThickness: { fa: 'ضخامت بال (mm)', en: 'Flange Thickness (mm)', tr: 'Başlık Kalınlığı (mm)', ar: 'سمك الشفة (مم)' },
    equalAngle: { fa: 'بال برابر', en: 'Equal Angle', tr: 'Eşit Köşebent', ar: 'زاوية متساوية' },
    unequalAngle: { fa: 'بال نابرابر', en: 'Unequal Angle', tr: 'Eşitsiz Köşebent', ar: 'زاوية غير متساوية' },
    standard: { fa: 'استاندارد', en: 'Standard', tr: 'Standart', ar: 'قياسي' },
    grade: { fa: 'رده', en: 'Grade', tr: 'Sınıf', ar: 'درجة' },
    size: { fa: 'سایز', en: 'Size', tr: 'Boyut', ar: 'حجم' },
    axialForce: { fa: 'نیروی محوری (Tension)', en: 'Axial Force (Tension)', tr: 'Eksenel Kuvvet (Çekme)', ar: 'القوة المحورية (شد)' },
    seismicSystem: { fa: 'سیستم لرزه ای', en: 'Seismic System', tr: 'Sismik Sistem', ar: 'النظام الزلزالي' },
    gravityOnly: { fa: 'فقط ثقلی', en: 'None / Gravity', tr: 'Sadece Düşey Yük', ar: 'جاذبية فقط' },
    smf: { fa: 'قاب خمشی ویژه (SMF)', en: 'Special Moment Frame (SMF)', tr: 'Özel Moment Çerçevesi (SMF)', ar: 'إطار عزم خاص (SMF)' },
    imf: { fa: 'قاب خمشی متوسط (IMF)', en: 'Intermediate Moment Frame (IMF)', tr: 'Orta Moment Çerçevesi (IMF)', ar: 'إطار عزم متوسط (IMF)' },
    scbf: { fa: 'قاب مهاربندی همگرا ویژه (SCBF)', en: 'Special Concentrically Braced Frame', tr: 'Özel Eşmerkezli Çaprazlı Çerçeve', ar: 'إطار مدعم بمركز خاص' },
  
    thickness: { fa: 'ضخامت (mm)', en: 'Thick (mm)', tr: 'Kalınlık (mm)', ar: 'السمك (مم)' },
    flangeWidth: { fa: 'عرض بال (mm)', en: 'Flange width (mm)', tr: 'Başlık Genişliği (mm)', ar: 'عرض الشفة (مم)' },
  
    fontFamily: { fa: 'فونت', en: 'Font Family', tr: 'Yazı Tipi', ar: 'خط' },
  
    elevationView: { fa: 'نمای جانبی (Elevation)', en: 'Elevation View (Side)', tr: 'Görünüş (Yan)', ar: 'عرض الارتفاع (جانبي)' },
    planView: { fa: 'نمای بالا (Plan)', en: 'Plan View (Top)', tr: 'Plan Görünüşü (Üst)', ar: 'عرض الخطة (من أعلى)' },
    weldText: { fa: 'جوش', en: 'Weld', tr: 'Kaynak', ar: 'لحام' },
  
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
  
    // Titles
    seismicForces: { fa: 'نیروهای تشدید یافته لرزه ای (AISC 341)', en: 'Seismic Amplified Forces (AISC 341)', tr: 'Sismik Artırılmış Kuvvetler (AISC 341)', ar: 'قوى الزلازل المكبرة (AISC 341)' },
    reqShearMax: { fa: 'نیروی برشی مورد نیاز (حداکثر ظرفیت تیر)', en: 'Required Shear Force (Beam Max Capacity)', tr: 'Gerekli Kesme Kuvveti (Maks. Kiriş Kapasitesi)', ar: 'قوة القص المطلوبة (أقصى سعة للجائز)' },
    reqShearManual: { fa: 'نیروی برشی مورد نیاز (ورودی کاربر)', en: 'Required Shear Force (Manual Input)', tr: 'Gerekli Kesme Kuvveti (Kullanıcı Girişi)', ar: 'قوة القص المطلوبة (إدخال يدوي)' },
    angleProtrusion: { fa: 'کنترل بیرون‌زدگی نبشی', en: 'Angle Protrusion Check', tr: 'Köşebent Çıkıntı Kontrolü', ar: 'فحص بروز الزاوية' },
    shearYieldingAngles: { fa: 'تسلیم برشی نبشی‌ها', en: 'Shear Yielding of Angles', tr: 'Köşebentlerin Kesme Akması', ar: 'خضوع القص للزوايا' },
    shearYieldingCopedWeb: { fa: 'تسلیم برشی جان تیر برش‌خورده (Coped)', en: 'Shear Yielding of Coped Beam Web', tr: 'Kesilmiş Kiriş Gövdesinin Kesme Akması', ar: 'خضوع القص لشبكة الجائز المقطوعة' },
    shearYieldingWeb: { fa: 'تسلیم برشی جان تیر', en: 'Shear Yielding of Beam Web', tr: 'Kiriş Gövdesinin Kesme Akması', ar: 'خضوع القص لشبكة الجائز' },
    localWebBending: { fa: 'خمش موضعی جان در مقطع برش‌خورده', en: 'Local Web Bending at Coped Section', tr: 'Kesilmiş Kesitte Yerel Gövde Eğilmesi', ar: 'انحناء الشبكة المحلي في المقطع المقطوع' },
    copedBeamWebBuckling: { fa: 'کمانش موضعی جان تیر کُپ‌شده (Coped Beam Web Buckling - AISC J4.5)', en: 'Coped Beam Web Buckling (AISC J4.5)', tr: 'Kopeli Kiriş Gövde Burkulması (AISC J4.5)', ar: 'انبعاج شبكة الجائز المقطوع (AISC J4.5)' },
    descCopedWebBuckling: { fa: 'ارزیابی کمانش موضعی جان تیر کُپ‌شده تحت ترکیب لنگر خروج از مرکزیت و برش مطابق با AISC 360-16 (بخش J4.5) و AISC Manual Part 9.', en: 'Evaluation of coped beam web local buckling under combined shear and eccentric moment per AISC 360-16 Section J4.5 and AISC Manual Part 9.', tr: 'AISC 360-16 (Bölüm J4.5) ve AISC Kılavuzu Bölüm 9 uyarınca kopeli kiriş gövdesinin burkulma değerlendirmesi.', ar: 'تقييم الانبعاج المحلي لشبكة الجائز المقطوع وفقًا لـ AISC 360-16.' },
    sugCopedWebBuckling: { fa: 'طول برش کُپ (c) یا عمق برش (dc) را کاهش دهید، از ورق تقویت سخت‌کننده جان (Web Doubler) استفاده کنید، یا ضخامت جان تیر را افزایش دهید.', en: 'Reduce cope length (c) or depth (dc), weld a web doubler/stiffener plate, or select a beam with thicker web.', tr: 'Kope uzunluğunu (c) veya derinliğini (dc) azaltın, takviye plakası ekleyin veya kiriş gövde kalınlığını artırın.', ar: 'قلل طول أو عمق القطع أو أضف لوح تقوية للشبكة.' },
    boltShearCapacityTitle: { fa: 'ظرفیت برشی پیچ‌ها', en: 'Bolt Shear Capacity', tr: 'Cıvata Kesme Kapasitesi', ar: 'سعة قص المسامير' },
    bearingAngles: { fa: 'ظرفیت اتکایی و پارگی روی نبشی‌ها', en: 'Bearing & Tear-out Capacity on Angles', tr: 'Köşebentlerde Taşıma ve Yırtılma Kapasitesi', ar: 'سعة التحمل والتمزق على الزوايا' },
    bearingWeb: { fa: 'ظرفیت اتکایی و پارگی روی جان تیر', en: 'Bearing & Tear-out Capacity on Beam Web', tr: 'Kiriş Gövdesinde Taşıma ve Yırtılma Kapasitesi', ar: 'سعة التحمل والتمزق على شبكة الجائز' },
    bearingColumn: { fa: 'ظرفیت اتکایی و پارگی روی بال ستون', en: 'Bearing & Tear-out Capacity on Column Flange', tr: 'Kolon Başlığında Taşıma ve Yırtılma Kapasitesi', ar: 'سعة التحمل والتمزق على شفة العمود' },
    blockShearAngles: { fa: 'ظرفیت برش قالبی (Block Shear) روی نبشی‌ها', en: 'Block Shear Capacity on Angles', tr: 'Köşebentlerde Blok Kesme Kapasitesi', ar: 'سعة قص الكتلة على الزوايا' },
    blockShearWeb: { fa: 'ظرفیت برش قالبی (Block Shear) روی جان تیر', en: 'Block Shear Capacity on Beam Web', tr: 'Kiriş Gövdesinde Blok Kesme Kapasitesi', ar: 'سعة قص الكتلة على شبكة الجائز' },
    pryingAction: { fa: 'نیروی اهرمی و کشش پیچ‌ها (AISC Part 9)', en: 'Prying Action & Bolt Tension (AISC Part 9)', tr: 'Kaldıraç Etkisi ve Cıvata Çekmesi (AISC Part 9)', ar: 'قوة الرافعة وشد المسمار (AISC Part 9)' },
    weldSizeLimits: { fa: 'محدودیت‌های ابعاد جوش', en: 'Weld Size Limits', tr: 'Kaynak Boyutu Sınırları', ar: 'حدود حجم اللحام' },
    baseMetalThk: { fa: 'ضخامت فلز پایه (تناسب با جوش)', en: 'Base Metal Thickness (Weld Match)', tr: 'Ana Metal Kalınlığı (Kaynak Uyumu)', ar: 'سمك المعدن الأساسي (تطابق اللحام)' },
    weldToWeb: { fa: 'جوش به جان تیر (پیچش و تعامل)', en: 'Weld to Beam Web (Torsion & Interaction)', tr: 'Kiriş Gövdesine Kaynak (Burulma ve Etkileşim)', ar: 'اللحام إلى شبكة الجائز (الالتواء والتفاعل)' },
    weldToSupport: { fa: 'جوش به تکیه‌گاه (برش مستقیم)', en: 'Weld to Support (Direct Shear)', tr: 'Meskede Kaynak (Doğrudan Kesme)', ar: 'اللحام بالدعم (القص المباشر)' },
    weldReturn: { fa: 'طول برگشت جوش (End Returns)', en: 'Weld Return Length (End Returns)', tr: 'Kaynak Dönüş Uzunluğu', ar: 'طول عودة اللحام (نهايات)' },

    // Descriptions
    descSeismic: { fa: 'اعمال ضریب اضافه مقاومت (Overstrength Factor)', en: 'Applying Overstrength Factor', tr: 'Aşırı Dayanım Faktörünün Uygulanması', ar: 'تطبيق عامل القوة الزائدة' },
    descLRFDWeb: { fa: 'استفاده از روش LRFD برای محاسبه حداکثر ظرفیت برشی جان تیر.', en: 'Using LRFD method to determine the maximum shear capacity of the beam web.', tr: 'Kiriş gövdesinin maksimum kesme kapasitesini belirlemek için LRFD yönteminin kullanılması.', ar: 'استخدام طريقة LRFD لتحديد أقصى سعة قص لشبكة الجائز.' },
    descASDWeb: { fa: 'استفاده از روش ASD برای محاسبه حداکثر ظرفیت برشی جان تیر.', en: 'Using ASD method to determine the maximum shear capacity of the beam web.', tr: 'Kiriş gövdesinin maksimum kesme kapasitesini belirlemek için ASD yönteminin kullanılması.', ar: 'استخدام طريقة ASD لتحديد أقصى سعة قص لشبكة الجائز.' },
    descManualShear: { fa: 'نیروی برشی تعریف شده توسط کاربر.', en: 'User defined shear force.', tr: 'Kullanıcı tanımlı kesme kuvveti.', ar: 'قوة القص المعرفة من قبل المستخدم.' },
    descProtrusion: { fa: 'بررسی عدم بیرون‌زدگی نبشی‌ها از عرض بال ستون.', en: 'Verify if the double angles fit within the column flange width without protruding.', tr: 'Çift köşebentlerin kolon başlığı genişliğine taşıp taşmadığını doğrulayın.', ar: 'تحقق مما إذا كانت الزوايا المزدوجة تتناسب مع عرض شفة العمود دون أن تبرز.' },
    descShearYieldAngle: { fa: 'ارزیابی مقاومت تسلیم برشی عناصر اتصال.', en: 'Evaluating the shear yielding strength of the connection elements.', tr: 'Bağlantı elemanlarının kesme akma dayanımının değerlendirilmesi.', ar: 'تقييم قوة خضوع القص لعناصر الوصلة.' },
    descShearYieldCoped: { fa: 'ارزیابی مقاومت تسلیم برشی جان باقیمانده در مقطع برش‌خورده.', en: 'Evaluating the shear yielding strength of the remaining beam web at the cope (h_o).', tr: 'Kesilen kısımdaki kalan kiriş gövdesinin kesme akma dayanımının değerlendirilmesi.', ar: 'تقييم قوة خضوع القص لشبكة الجائز المتبقية عند القطع (h_o).' },
    descShearYieldUncoped: { fa: 'ارزیابی مقاومت تسلیم برشی جان تیر در محل اتصال.', en: 'Evaluating the shear yielding strength of the beam web at the connection.', tr: 'Bağlantıdaki kiriş gövdesinin kesme akma dayanımının değerlendirilmesi.', ar: 'تقييم قوة خضوع القص لشبكة الجائز عند الوصلة.' },
    descLocalWebBending: { fa: 'ارزیابی تسلیم خمشی جان تیر برش‌خورده ناشی از خروج از مرکزیت تکیه‌گاهی.', en: 'Evaluating flexural yielding of the coped web due to reaction eccentricity.', tr: 'Tepki eksantrikliği nedeniyle kesilmiş gövdenin eğilme akmasının değerlendirilmesi.', ar: 'تقييم الخضوع الانحنائي للشبكة المقطوعة بسبب انحراف رد الفعل.' },
    descSpacingEdge: { fa: 'بررسی حداقل و حداکثر فواصل پیچ‌ها و فواصل لبه بر اساس الزامات AISC.', en: 'Verify minimum and maximum bolt spacing and edge distance per AISC requirements.', tr: 'AISC gereksinimlerine göre minimum ve maksimum cıvata aralığını ve kenar mesafesini doğrulayın.', ar: 'تحقق من الحد الأدنى والحد الأقصى لتباعد المسامير ومسافة الحافة وفقًا لمتطلبات AISC.' },
    descBoltShearDb: { fa: 'ارزیابی مقاومت برشی گروه پیچ (برش دوگانه).', en: 'Evaluating the shear strength of the bolt group (double shear).', tr: 'Cıvata grubunun kesme dayanımının (çift kesme) değerlendirilmesi.', ar: 'تقييم قوة القص لمجموعة المسامير (القص المزدوج).' },
    descBoltShearSg: { fa: 'ارزیابی مقاومت برشی گروه پیچ (برش منفرد).', en: 'Evaluating the shear strength of the bolt group (single shear).', tr: 'Cıvata grubunun kesme dayanımının (tek kesme) değerlendirilmesi.', ar: 'تقييم قوة القص لمجموعة المسامير (القص المفرد).' },
    descBearingAngle: { fa: 'ارزیابی مقاومت اتکایی و پارگی سوراخ‌های پیچ روی بال نبشی.', en: 'Evaluating bearing and tear-out strength at bolt holes on the angle legs.', tr: 'Köşebent kollarındaki cıvata deliklerinde taşıma ve yırtılma dayanımının değerlendirilmesi.', ar: 'تقييم قوة التحمل والتمزق عند فتحات المسامير على أرجل الزاوية.' },
    descBearingWeb: { fa: 'ارزیابی مقاومت اتکایی و پارگی سوراخ‌های پیچ روی جان تیر.', en: 'Evaluating bearing and tear-out strength at bolt holes on the beam web.', tr: 'Kiriş gövdesindeki cıvata deliklerinde taşıma ve yırtılma dayanımının değerlendirilmesi.', ar: 'تقييم قوة التحمل والتمزق عند فتحات المسامير على شبكة الجائز.' },
    descBearingCol: { fa: 'ارزیابی مقاومت اتکایی و پارگی سوراخ‌های پیچ روی بال ستون.', en: 'Evaluating bearing and tear-out strength at bolt holes on the column flange.', tr: 'Kolon başlığındaki cıvata deliklerinde taşıma ve yırtılma dayanımının değerlendirilmesi.', ar: 'تقييم قوة التحمل والتمزق عند فتحات المسامير على شفة العمود.' },
    descBlockAngle: { fa: 'ارزیابی مقاومت برش قالبی (Block Shear) روی نبشی‌ها.', en: 'Evaluating block shear rupture strength on the angles.', tr: 'Köşebentlerde blok kesme kopma dayanımının değerlendirilmesi.', ar: 'تقييم قوة تمزق القص الكتلي على الزوايا.' },
    descBlockWebCope: { fa: 'ارزیابی برش قالبی جان تیر (با در نظر گرفتن برش انتهای تیر). پاره شدن پیچ‌ها به سمت بالا.', en: 'Evaluating block shear rupture on the beam web (considering top cope).', tr: 'Kiriş gövdesinde blok kesme kopmasının (üst kesimi dikkate alarak) değerlendirilmesi.', ar: 'تقييم تمزق القص الكتلي على شبكة الجائز (مع مراعاة القطع العلوي).' },
    descBlockWeb: { fa: 'ارزیابی برش قالبی جان تیر.', en: 'Evaluating block shear rupture on the beam web.', tr: 'Kiriş gövdesinde blok kesme kopmasının değerlendirilmesi.', ar: 'تقييم تمزق القص الكتلي على شبكة الجائز.' },
    descPrying: { fa: 'ارزیابی نیروهای اهرمی ناشی از کشش محوری.', en: 'Evaluating prying forces due to axial tension.', tr: 'Eksenel çekme nedeniyle kaldıraç kuvvetlerinin değerlendirilmesi.', ar: 'تقييم قوى الرفع بسبب الشد المحوري.' },
    descWeldLimits: { fa: 'کنترل حداقل و حداکثر ابعاد مجاز جوش گوشه بر اساس ضخامت قطعات.', en: 'Check minimum and maximum allowable fillet weld sizes based on part thicknesses.', tr: 'Parça kalınlıklarına göre izin verilen minimum ve maksimum köşe kaynağı boyutlarını kontrol edin.', ar: 'تحقق من الحد الأدنى والحد الأقصى لأحجام اللحام الزاوية المسموح بها بناءً على سمك الأجزاء.' },
    descBaseMetalThk: { fa: 'اطمینان از ضخامت کافی فلز پایه جهت تامین ظرفیت جوش (AISC J2.4).', en: 'Ensure base metal is thick enough to develop the weld capacity (AISC J2.4 rupture).', tr: 'Ana metalin kaynak kapasitesini geliştirecek kadar kalın olduğundan emin olun (AISC J2.4).', ar: 'تأكد من أن المعدن الأساسي سميك بما يكفي لتطوير سعة اللحام (تمزق AISC J2.4).' },
    descWeldTorsion: { fa: 'ارزیابی تنش جوش تحت اثر توام برش قائم و لنگر پیچشی با در نظر گرفتن افزایش مقاومت جهتی AISC.', en: 'Evaluate weld stress under combined vertical shear and torsional moment, with AISC directional strength increase.', tr: 'AISC yönlü dayanım artışı ile birleşik düşey kesme ve burulma momenti altında kaynak gerilmesini değerlendirin.', ar: 'تقييم إجهاد اللحام تحت القص الرأسي المشترك وعزم الالتواء، مع زيادة القوة الاتجاهية لـ AISC.' },
    descWeldSupport: { fa: 'ارزیابی تنش جوش در سمت تکیه‌گاه با فرض اتصال مفصلی.', en: 'Evaluate weld stress on the support side. Assuming a flexible connection.', tr: 'Destek tarafındaki kaynak gerilmesini değerlendirin. Esnek bir bağlantı varsayarak.', ar: 'تقييم إجهاد اللحام على جانب الدعم. بافتراض اتصال مرن.' },
    descWeldReturn: { fa: 'حداقل طول برگشت مورد نیاز در گوشه‌های بالایی نبشی.', en: 'Minimum required return length at the top corners of the angle to resist tearing.', tr: 'Yırtılmaya karşı koymak için köşebentin üst köşelerinde gereken minimum dönüş uzunluğu.', ar: 'الحد الأدنى لطول العودة المطلوب في الزوايا العلوية للزاوية لمقاومة التمزق.' },
  
    columnLabel: { fa: 'ستون', en: 'Column', tr: 'Kolon', ar: 'العمود' },
    beamLabel: { fa: 'تیر', en: 'Beam', tr: 'Kiriş', ar: 'الجائز' },
    angleLabel: { fa: 'نبشی', en: 'Angle', tr: 'Köşebent', ar: 'الزاوية' },
    fasteningLabel: { fa: 'اتصال', en: 'Fastening', tr: 'Bağlama', ar: 'تثبيت' },
    sugProtrusion: { fa: "طول نبشی یا ورق را کاهش دهید، یا مقطع ستون/تیر بزرگتری انتخاب کنید.", en: "Decrease the angle/plate length, or choose a larger column/beam section.", tr: "Köşebent/plaka uzunluğunu azaltın veya daha büyük bir kolon/kiriş kesiti seçin.", ar: "قم بتقليل طول الزاوية / اللوحة ، أو اختر مقطع عمود / شعاع أكبر." },
    sugAngleShear: { fa: "ضخامت نبشی یا ورق را افزایش دهید.", en: "Increase the thickness of the angle or plate.", tr: "Köşebent veya plakanın kalınlığını artırın.", ar: "زيادة سمك الزاوية أو اللوحة." },
    sugBeamShear: { fa: "ضخامت جان تیر را افزایش دهید یا طول برش (Cope) را کاهش دهید.", en: "Increase the beam web thickness or reduce the cope length.", tr: "Kiriş gövde kalınlığını artırın veya koping uzunluğunu azaltın.", ar: "قم بزيادة سمك شبكة الحزمة أو تقليل طول المواجهة." },
    sugLocalWebBending: { fa: "ضخامت جان تیر را افزایش دهید یا عمق برش (Cope) را کاهش دهید.", en: "Increase the beam web thickness or reduce the cope depth.", tr: "Kiriş gövde kalınlığını artırın veya koping derinliğini azaltın.", ar: "قم بزيادة سمك شبكة الحزمة أو تقليل عمق المواجهة." },
    sugGeom: { fa: "فاصله پیچ‌ها را افزایش دهید، قطر پیچ کوچکتری انتخاب کنید یا نبشی با بال بزرگتر استفاده کنید.", en: "Increase bolt spacing, choose a smaller bolt diameter, or use an angle with a larger leg.", tr: "Cıvata aralığını artırın, daha küçük bir cıvata çapı seçin veya daha büyük bacaklı bir köşebent kullanın.", ar: "قم بزيادة تباعد البراغي ، أو اختر قطر مسمار أصغر ، أو استخدم زاوية ذات ساق أكبر." },
    sugBoltShear: { fa: "تعداد پیچ‌ها را بیشتر کنید، قطر پیچ را افزایش دهید یا از رده مقاومتی بالاتری برای پیچ استفاده کنید.", en: "Increase the number of bolts, use a larger bolt diameter, or select a higher bolt grade.", tr: "Cıvata sayısını artırın, daha büyük bir cıvata çapı kullanın veya daha yüksek bir cıvata kalitesi seçin.", ar: "قم بزيادة عدد البراغي أو استخدام قطر مسمار أكبر أو تحديد درجة مسمار أعلى." },
    sugAngleBearing: { fa: "ضخامت نبشی/ورق را افزایش دهید، یا از پیچ‌های بزرگتری استفاده کنید.", en: "Increase the angle/plate thickness, or use larger bolts.", tr: "Köşebent/plaka kalınlığını artırın veya daha büyük cıvatalar kullanın.", ar: "قم بزيادة زاوية / سمك اللوحة ، أو استخدم براغي أكبر." },
    sugBeamBearing: { fa: "ضخامت جان تیر را افزایش دهید، یا از پیچ‌های بزرگتری استفاده کنید.", en: "Increase the beam web thickness, or use larger bolts.", tr: "Kiriş gövde kalınlığını artırın veya daha büyük cıvatalar kullanın.", ar: "قم بزيادة سمك شبكة الحزمة ، أو استخدم براغي أكبر." },
    sugColBearing: { fa: "ضخامت جان/بال ستون را افزایش دهید، یا از پیچ‌های بزرگتری استفاده کنید.", en: "Increase the column web/flange thickness, or use larger bolts.", tr: "Kolon gövde/başlık kalınlığını artırın veya daha büyük cıvatalar kullanın.", ar: "قم بزيادة سمك شبكة العمود / الحافة ، أو استخدم براغي أكبر." },
    sugBlockShear: { fa: "فاصله بین پیچ‌ها یا فواصل لبه‌ای را افزایش دهید، یا از مقاطع ضخیم‌تری استفاده کنید.", en: "Increase bolt spacing or edge distances, or use thicker sections.", tr: "Cıvata aralığını veya kenar mesafelerini artırın veya daha kalın kesitler kullanın.", ar: "قم بزيادة تباعد المسامير أو مسافات الحافة ، أو استخدم مقاطع أكثر سمكًا." },
    sugPrying: { fa: "ضخامت نبشی‌ها را افزایش دهید.", en: "Increase the thickness of the angles.", tr: "Köşebentlerin kalınlığını artırın.", ar: "زيادة سمك الزوايا." },
    sugWeldLimits: { fa: "بعد جوش را طوری انتخاب کنید که در محدوده مجاز (حداقل و حداکثر) آیین‌نامه باشد.", en: "Select a weld size that falls within the allowable minimum and maximum limits.", tr: "İzin verilen minimum ve maksimum sınırlar içinde kalan bir kaynak boyutu seçin.", ar: "حدد حجم اللحام الذي يقع ضمن الحد الأدنى والحد الأقصى المسموح به." },
    sugBaseMetal: { fa: "ضخامت فلز پایه را افزایش دهید یا بعد جوش را کاهش دهید.", en: "Increase the base metal thickness or reduce the weld size.", tr: "Ana metal kalınlığını artırın veya kaynak boyutunu azaltın.", ar: "زيادة سمك المعدن الأساسي أو تقليل حجم اللحام." },
    sugWeldCapacity: { fa: "بعد جوش یا طول آن را افزایش دهید.", en: "Increase the weld size or length.", tr: "Kaynak boyutunu veya uzunluğunu artırın.", ar: "زيادة حجم أو طول اللحام." },
    suggestion: { fa: "پیشنهاد", en: "Suggestion", tr: "Öneri", ar: "اقتراح" },
    autoSuccess: { fa: 'طراحی خودکار با موفقیت انجام شد.', en: 'Auto-design completed successfully.', tr: 'Otomatik tasarım başarıyla tamamlandı.', ar: 'اكتمل التصميم التلقائي بنجاح.' },
    autoSwitched: { fa: 'طراحی خودکار با موفقیت انجام شد (تغییر نوع اتصال/سیستم).', en: 'Auto-design successful (Connection/Fastening type switched).', tr: 'Otomatik tasarım başarılı (Bağlantı tipi değiştirildi).', ar: 'نجاح التصميم التلقائي (تم تبديل نوع الاتصال).' },
    autoFailed: { fa: 'هیچ ترکیب مجازی برای این نیرو و شرایط هندسی یافت نشد.', en: 'No valid configuration found for these forces and geometry.', tr: 'Bu kuvvetler ve geometri için geçerli bir yapılandırma bulunamadı.', ar: 'لم يتم العثور على تكوين صالح لهذه القوى والهندسة.' },

  
    shearConnection: { fa: 'برشی', en: 'Shear', tr: 'Kesme', ar: 'قص' },
    momentConnection: { fa: 'گیردار', en: 'Moment', tr: 'Moment', ar: 'عزم' },
    momentConnectionType: { fa: 'نوع اتصال گیردار', en: 'Moment Connection Type', tr: 'Moment Bağlantı Tipi', ar: 'نوع وصلة العزم' },
    endPlateMoment: { fa: 'گیردار فلنجی (End Plate)', en: 'End Plate Moment', tr: 'Uç Plakalı Moment', ar: 'عزم لوحة النهاية' },
    momentForce: { fa: 'لنگر (M_u)', en: 'Moment (M_u)', tr: 'Moment (M_u)', ar: 'عزم (M_u)' },
  
    signIn: { fa: 'ورود', en: 'Sign In', tr: 'Giriş Yap', ar: 'تسجيل الدخول' },
    designCategory: { fa: 'دسته‌بندی طراحی', en: 'Design Category', tr: 'Tasarım Kategorisi', ar: 'فئة التصميم' },
    inputStudio: { fa: 'استودیوی ورودی‌ها', en: 'Input Studio', tr: 'Giriş Stüdyosu', ar: 'استوديو المدخلات' },
    resultsStudio: { fa: 'استودیوی نتایج', en: 'Results Studio', tr: 'Sonuç Stüdyosu', ar: 'استوديو النتائج' },
    backToInputs: { fa: 'تغییر ورودی‌ها', en: 'Modify Inputs', tr: 'Girdileri Düzenle', ar: 'تعديل المدخلات' },
    runCheck: { fa: 'کنترل اتصال', en: 'Check Connection', tr: 'Bağlantıyı Kontrol Et', ar: 'فحص الوصلة' },
    runAutoDesign: { fa: 'طراحی خودکار و بهینه', en: 'Auto Design & Optimize', tr: 'Otomatik Tasarım', ar: 'تصميم تلقائي وتحسين' },
    calculating: { fa: 'در حال محاسبه مهندسی...', en: 'Calculating Engineering Models...', tr: 'Mühendislik Hesaplanıyor...', ar: 'جاري الحساب...' },

    // Workflow navigation and steps
    inputStudioHeader: { fa: 'استودیوی ورود اطلاعات و پارامترها', en: 'Input & Parameter Studio', tr: 'Girdi ve Parametre Stüdyosu', ar: 'استوديو إدخال البيانات والمعايير' },
    step1Nav: { fa: '۱. ورودی‌ها', en: '1. Inputs', tr: '1. Girdiler', ar: '١. المدخلات' },
    step2Nav: { fa: '۲. خروجی و گزارش', en: '2. Results & Report', tr: '2. Sonuçlar ve Rapor', ar: '٢. النتائج والتقرير' },
    step1: { fa: '۱. آیین‌نامه و نوع اتصال', en: '1. Code & Connection', tr: '1. Standart ve Bağlantı', ar: '١. الكود ونوع الوصلة' },
    step2: { fa: '۲. مقاطع و مصالح', en: '2. Sections & Materials', tr: '2. Kesitler ve Malzemeler', ar: '٢. المقاطع والمواد' },
    step3: { fa: '۳. بارهای طراحی', en: '3. Design Loads', tr: '3. Tasarım Yükleri', ar: '٣. أحمال التصميم' },
    step4: { fa: '۴. پیچ، جوش و ورق', en: '4. Fastening & Detailing', tr: '4. Cıvata, Kaynak ve Plaka', ar: '٤. المسامير، اللحام والألواح' },
    step1Subtitle: { fa: 'استاندارد، روش تحلیل و نوع رفتار اتصال', en: 'Standard, method & connection behavior', tr: 'Standart, yöntem ve bağlantı davranışı', ar: 'المعيار وطريقة التحليل وسلوك الوصلة' },
    step2Subtitle: { fa: 'پروفیل‌های استاندارد، مقاطع سفارشی و رده فولاد', en: 'Standard and built-up plate profiles & steel grade', tr: 'Standart ve yapma plaka kesitleri ve çelik sınıfı', ar: 'المقاطع القياسية والمخصصة من الألواح ورتبة الفولاذ' },
    step3Subtitle: { fa: 'نیروی برشی، لنگر خمشی و کشش محوری', en: 'Shear force, bending moment & axial tension', tr: 'Kesme kuvveti, eğilme momenti ve eksenel çekme', ar: 'قوة القص وعزم الانحناء والشد المحوري' },
    step4Subtitle: { fa: 'چیدمان پیچ‌ها، فواصل و بعد جوش', en: 'Bolt layout, pitch, edge and weld size', tr: 'Cıvata düzeni, aralıklar ve kaynak boyutu', ar: 'ترتيب المسامير والتباعد وحجم اللحام' },
    prevStep: { fa: 'گام قبلی', en: 'Previous Step', tr: 'Önceki Adım', ar: 'الخطوة السابقة' },
    nextStep: { fa: 'گام بعدی', en: 'Next Step', tr: 'Sonraki Adım', ar: 'الخطوة التالية' },

    // Design code & standards
    codeAndMethod: { fa: 'آیین‌نامه و روش طراحی', en: 'Design Code & Method', tr: 'Tasarım Kodu ve Yöntemi', ar: 'كود وطريقة التصميم' },
    designStandard: { fa: 'مرجع استاندارد طراحی', en: 'Design Standard', tr: 'Tasarım Standardı', ar: 'معيار التصميم المعتمد' },
    designPhilosophy: { fa: 'روش محاسباتی', en: 'Design Philosophy', tr: 'Tasarım Felsefesi', ar: 'فلسفة التصميم' },
    lrfdMethod: { fa: 'LRFD (حالات حدی)', en: 'LRFD (Load & Resistance Factor)', tr: 'LRFD (Yük ve Dayanım Katsayısı)', ar: 'LRFD (عوامل الحمل والمقاومة)' },
    asdMethod: { fa: 'ASD (تنش مجاز)', en: 'ASD (Allowable Strength)', tr: 'ASD (Güvenlik Gerilmeleri)', ar: 'ASD (المقاومة المسموح بها)' },
    iranINBC: { fa: 'ایران: مبحث دهم مقررات ملی ساختمان (INBC 10)', en: 'Iran: INBC Part 10 (Steel Structures)', tr: 'İran: INBC Bölüm 10 (Çelik Yapılar)', ar: 'إيران: المبحث العاشر للمباني (INBC 10)' },
    usaAISC: { fa: 'آمریکا: AISC 360-16 / AISC 358-16', en: 'USA: AISC 360-16 / AISC 358-16', tr: 'ABD: AISC 360-16 / AISC 358-16', ar: 'أمريكا: AISC 360-16 / AISC 358-16' },
    europeEC3: { fa: 'اروپا: Eurocode 3 (EN 1993-1-8 - اتصالات)', en: 'Europe: Eurocode 3 (EN 1993-1-8)', tr: 'Avrupa: Eurocode 3 (EN 1993-1-8)', ar: 'أوروبا: يوروكود 3 (EN 1993-1-8)' },
    indiaIS: { fa: 'هند: IS 800:2007 (طراحی سازه فولادی)', en: 'India: IS 800:2007 Steel Design', tr: 'Hindistan: IS 800:2007 Çelik Tasarımı', ar: 'الهند: IS 800:2007 تصميم الفولاذ' },
    chinaGB: { fa: 'چین: GB 50017-2017 (استاندارد ملی فولادی)', en: 'China: GB 50017-2017 National Standard', tr: 'Çin: GB 50017-2017 Ulusal Standart', ar: 'الصين: GB 50017-2017 المعيار الوطني' },
    japanAIJ: { fa: 'ژاپن: AIJ (مؤسسه معماری ژاپن - اتصالات)', en: 'Japan: AIJ Architectural Institute', tr: 'Japonya: AIJ Mimarlık Enstitüsü', ar: 'اليابان: معيار معهد العمارة الياباني AIJ' },
    australiaAS: { fa: 'استرالیا / نیوزیلند: AS 4100 / NZS 3404', en: 'Australia / NZ: AS 4100 / NZS 3404', tr: 'Avustralya / YZ: AS 4100 / NZS 3404', ar: 'أستراليا / نيوزيلندا: AS 4100 / NZS 3404' },
    canadaCSA: { fa: 'کانادا: CSA S16 (طراحی سازه فولادی)', en: 'Canada: CSA S16 Steel Design', tr: 'Kanada: CSA S16 Çelik Tasarımı', ar: 'كندا: CSA S16 تصميم الفولاذ' },

    // Connection Behavior & Types
    connectionBehavior: { fa: 'رفتار و نوع اتصال', en: 'Connection Behavior & Family', tr: 'Bağlantı Davranışı ve Tipi', ar: 'سلوك وعائلة الوصلة' },
    connectionBehaviorLabel: { fa: 'رفتار اتصال', en: 'Connection Behavior', tr: 'Bağlantı Davranışı', ar: 'سلوك الوصلة' },
    shearConnectionOpt: { fa: 'اتصال مفصلی (Shear)', en: 'Shear Connection', tr: 'Kesme Bağlantısı', ar: 'وصلة قص' },
    momentConnectionOpt: { fa: 'اتصال گیردار (Moment)', en: 'Moment Connection', tr: 'Moment Bağlantısı', ar: 'وصلة عزم' },
    shearConfig: { fa: 'پیکربندی اتصال برشی (مفصلی)', en: 'Shear Connection Configuration', tr: 'Kesme Bağlantı Yapılandırması', ar: 'تكوين وصلة القص' },
    doubleAngleDesc: { fa: '۱. نبشی جان (دو طرفه / یک طرفه)', en: '1. Web Double Angles (L-Profiles)', tr: '1. Çift Gövde Köşebenti (L-Profilleri)', ar: '١. زاويتان جانبيتان للشبكة' },
    singlePlateDesc: { fa: '۲. تک‌ورق جان (ورق سخت‌کننده جان)', en: '2. Single Plate / Shear Tab', tr: '2. Tek Gövde Plakası', ar: '٢. لوح مفرد للشبكة' },
    seatedDesc: { fa: '۳. نبشی نشیمن منعطف / سخت‌شده', en: '3. Seated Connection (Stiffened / Unstiffened)', tr: '3. Oturmalı Bağlantı (Berkitmeli/Berkitmesiz)', ar: '٣. وصلة ارتكاز (مقواة / غير مقواة)' },
    topSeatDesc: { fa: '۴. نبشی نشیمن و روسری (Top & Seat Angle)', en: '4. Top & Seat Angle', tr: '4. Üst ve Alt Köşebent', ar: '٤. زاوية علوية وسفلية' },
    momentConfig: { fa: 'نوع اتصال گیردار پیش‌تأییدشده (Moment)', en: 'Prequalified Moment Type', tr: 'Önceden Nitelendirilmiş Moment Tipi', ar: 'نوع وصلة العزم المؤهلة مسبقاً' },
    rbsDesc: { fa: '۱. مقطع کاهش‌یافته تیر کله‌گاوی (RBS)', en: '1. Reduced Beam Section (RBS)', tr: '1. Azaltılmış Kiriş Kesiti (RBS)', ar: '١. مقطع الجائز المخفض (RBS)' },
    endPlateDesc: { fa: '۲. اتصال فلنجی پیچی با ورق سرتیر (Extended End-Plate)', en: '2. Bolted Extended End-Plate', tr: '2. Uzatılmış Uç Plakalı Cıvatalı', ar: '٢. لوح طرفي ممتد ومسمر' },
    flangePlatedDesc: { fa: '۳. اتصال با ورق روسری و زیرسری (WUF-B / BFP)', en: '3. Flange Plated (Top & Bottom Plates)', tr: '3. Başlık Plakalı (Üst ve Alt Plaka)', ar: '٣. لوح شفة (ألواح علوية وسفلية)' },
    wufwDesc: { fa: '۴. اتصال مستقیم تیر جوشی با جوش نفوذی (WUF-W)', en: '4. Welded Unreinforced Flange (WUF-W)', tr: '4. Doğrudan Kaynaklı Başlık (WUF-W)', ar: '٤. شفة ملحومة غير مدعمة (WUF-W)' },

    // Profiles & Sections
    standardStahl: { fa: 'استاندارد اشتال (IPE, IPB, ...)', en: 'Standard Profiles (IPE, HEB, ...)', tr: 'Standart Profiller (IPE, HEB, ...)', ar: 'المقاطع القياسية (IPE, IPB, ...)' },
    customBuiltUp: { fa: 'مقطع سفارشی / ساخته شده از ورق (باکس و...)', en: 'Custom / Built-up Section (Box, Girder, ...)', tr: 'Özel / Yapma Kesit (Kutu, Kiriş, ...)', ar: 'مقطع مخصص / مصنوع من الألواح (صندوقي، ...)' },
    customPlateGirder: { fa: 'تیر ورق و مقطع سفارشی (Plate Girder و...)', en: 'Plate Girder / Custom Beam', tr: 'Yapma Kiriş / Özel Profil', ar: 'جائز لوحي / مقطع مخصص' },
    customDimensions: { fa: 'ابعاد دلخواه', en: 'Custom Dimensions', tr: 'Özel Boyutlar', ar: 'أبعاد مخصصة' },
    shapeType: { fa: 'نوع مقطع', en: 'Shape Type', tr: 'Kesit Türü', ar: 'نوع المقطع' },
    boxSection: { fa: 'مقطع قوطی / جعبه‌ای (Box)', en: 'Box Section (Hollow Structural)', tr: 'Kutu Kesit (Kutu Profil)', ar: 'مقطع صندوقي' },
    plateGirderSection: { fa: 'مقطع I ساخته شده از ورق (Plate Girder)', en: 'Plate Girder (Built-up I)', tr: 'Yapma I-Profil (Plate Girder)', ar: 'جائز لوحي من ألواح (I)' },
    doubleChannelSection: { fa: 'دوبل ناودانی (Double Channel)', en: 'Double Channel (2UNP / 2UPE)', tr: 'Çift U-Profil (2UNP)', ar: 'قناة مزدوجة (2UNP)' },
    customISection: { fa: 'مقطع I دلخواه (Custom I-Beam)', en: 'Custom I-Beam', tr: 'Özel I-Kiriş', ar: 'مقطع I مخصص' },
    pipeSection: { fa: 'لوله دایروی فولادی (Pipe / CHS)', en: 'Circular Pipe Section', tr: 'Dairesel Boru Profil', ar: 'أنبوب دائري' },
    outerDia: { fa: 'قطر خارجی D (mm)', en: 'Outer Diameter D (mm)', tr: 'Dış Çap D (mm)', ar: 'القطر الخارجي D (مم)' },
    wallThickness: { fa: 'ضخامت جداره t (mm)', en: 'Wall Thickness t (mm)', tr: 'Et Kalınlığı t (mm)', ar: 'سمك الجدار t (مم)' },
    depthH: { fa: 'ارتفاع کل H (mm)', en: 'Total Depth H (mm)', tr: 'Toplam Yükseklik H (mm)', ar: 'العمق الكلي H (مم)' },
    widthB: { fa: 'عرض بال / مقطع B (mm)', en: 'Flange / Section Width B (mm)', tr: 'Başlık / Kesit Genişliği B (mm)', ar: 'عرض الشفة / المقطع B (مم)' },
    webTw: { fa: 'ضخامت جان tw (mm)', en: 'Web Thickness tw (mm)', tr: 'Gövde Kalınlığı tw (mm)', ar: 'سمك الشبكة tw (مم)' },
    flangeTf: { fa: 'ضخامت بال tf (mm)', en: 'Flange Thickness tf (mm)', tr: 'Başlık Kalınlığı tf (mm)', ar: 'سمك الشفة tf (مم)' },
    lengthH: { fa: 'طول ورق - H (mm)', en: 'Plate Length - H (mm)', tr: 'Plaka Uzunluğu - H (mm)', ar: 'طول اللوح - H (مم)' },
    widthBPlate: { fa: 'عرض ورق - B (mm)', en: 'Plate Width - B (mm)', tr: 'Plaka Genişliği - B (mm)', ar: 'عرض اللوح - B (مم)' },
    thickTPlate: { fa: 'ضخامت - t (mm)', en: 'Thickness - t (mm)', tr: 'Kalınlık - t (mm)', ar: 'السمك - t (مم)' },
    bottomFlangeWidth: { fa: 'عرض بال پایین B_bot (mm)', en: 'Bottom Flange Width (mm)', tr: 'Alt Başlık Genişliği (mm)', ar: 'عرض الشفة السفلية (مم)' },
    bottomFlangeThick: { fa: 'ضخامت بال پایین tf_bot (mm)', en: 'Bottom Flange Thickness (mm)', tr: 'Alt Başlık Kalınlığı (mm)', ar: 'سمك الشفة السفلية (مم)' },
    uniformThicknessBox: { fa: 'ضخامت یکنواخت برای هر ۴ وجه باکس', en: 'Uniform thickness for all 4 sides of box', tr: 'Kutunun 4 kenarı için eşit kalınlık', ar: 'سمك موحد للجوانب الأربعة للصندوق' },
    asymmetricFlanges: { fa: 'بال‌های نامتقارن (تیر ورق نامتقارن)', en: 'Asymmetric Flanges', tr: 'Asimetrik Başlıklar', ar: 'شفاه غير متناظرة' },
    sectionProperties: { fa: 'مشخصات مقطع محاسبه‌شده', en: 'Calculated Section Properties', tr: 'Hesaplanan Kesit Özellikleri', ar: 'خصائص المقطع المحسوبة' },
    area: { fa: 'مساحت مقطع (A)', en: 'Cross-sectional Area (A)', tr: 'Kesit Alanı (A)', ar: 'مساحة المقطع (A)' },
    linearWeight: { fa: 'وزن واحد طول', en: 'Linear Weight', tr: 'Birim Ağırlık', ar: 'الوزن الخطي' },
    momentInertiaIx: { fa: 'ممان اینرسی قوی (Ix)', en: 'Moment of Inertia (Ix)', tr: 'Atalet Momenti (Ix)', ar: 'عزم العطالة (Ix)' },
    elasticModulusSx: { fa: 'اساس مقطع الاستیک (Sx)', en: 'Elastic Section Modulus (Sx)', tr: 'Elastik Kesit Modülü (Sx)', ar: 'معاير المقطع المرن (Sx)' },
    plasticModulusZx: { fa: 'اساس مقطع پلاستیک (Zx)', en: 'Plastic Section Modulus (Zx)', tr: 'Plastik Kesit Modülü (Zx)', ar: 'معاير المقطع اللدن (Zx)' },
    saveToLibrary: { fa: 'ذخیره در کتابخانه مقاطع', en: 'Save to Profile Library', tr: 'Profil Kitaplığına Kaydet', ar: 'حفظ في مكتبة المقاطع' },
    quickPresets: { fa: 'مقاطع پیش‌فرض پرکاربرد بازار', en: 'Common Market Presets', tr: 'Yaygın Piyasa Önayarları', ar: 'مقاطع السوق المسبقة الشائعة' },
    profileSavedSuccess: { fa: 'مقطع با موفقیت به کتابخانه اضافه شد!', en: 'Profile saved to library successfully!', tr: 'Profil başarıyla kitaplığa kaydedildi!', ar: 'تم حفظ المقطع في المكتبة بنجاح!' },
    boxHelpNotice: { fa: 'مقطع باکس ورق با ابعاد سفارشی، خواص هندسی به صورت خودکار محاسبه می‌گردد.', en: 'Built-up box column from welded plates. Geometric properties computed automatically.', tr: 'Kaynaklı plakalardan yapma kutu kolon. Geometrik özellikler otomatik hesaplanır.', ar: 'عمود صندوقي مصنوع من الألواح الملحومة، يتم حساب الخصائص تلقائيًا.' },
    plateGirderHelpNotice: { fa: 'تیر ورق I متشکل از دو بال و یک جان جوش داده شده.', en: 'Plate girder comprising two flanges and a web welded together.', tr: 'İki başlık ve bir gövdeden oluşan kaynaklı yapma I-kiriş.', ar: 'جائز لوحي مكون من شفتين وشبكة ملحومة معًا.' },

    // Applied Loads & Demands
    appliedLoadsDemand: { fa: 'نیروها و لنگرهای طراحی اتصال', en: 'Applied Design Forces & Moments', tr: 'Uygulanan Tasarım Kuvvetleri ve Momentleri', ar: 'قوى وعزوم التصميم المطبقة' },
    shearDemandVu: { fa: 'نیروی برشی طراحی (Vu)', en: 'Shear Demand (Vu)', tr: 'Tasarım Kesme Kuvveti (Vu)', ar: 'قوة القص التصميمية (Vu)' },
    shearDemandHelp: { fa: 'برش قائم وارد از تیر به اتصال', en: 'Vertical beam shear transmitted to connection', tr: 'Kirişten bağlantıya aktarılan düşey kesme', ar: 'قص الجائز الرأسي المنقول إلى الوصلة' },
    momentDemandMu: { fa: 'لنگر خمشی طراحی (Mu)', en: 'Bending Moment (Mu)', tr: 'Tasarım Eğilme Momenti (Mu)', ar: 'عزم الانحناء التصميمي (Mu)' },
    momentDemandHelp: { fa: 'لنگر خمشی در بر ستون', en: 'Bending moment at column face', tr: 'Kolon yüzündeki eğilme momenti', ar: 'عزم الانحناء عند وجه العمود' },
    momentDisabledInShear: { fa: 'غیرفعال در اتصال مفصلی', en: 'Disabled in shear mode', tr: 'Mafsallı modda devre dışı', ar: 'معطل في وضع المفصل' },
    axialDemandPu: { fa: 'نیروی محوری (Pu)', en: 'Axial Demand (Pu)', tr: 'Eksenel Kuvvet (Pu)', ar: 'القوة المحورية (Pu)' },
    axialDemandHelp: { fa: 'کشش (+) یا فشار (-) محوری تیر', en: 'Axial tension (+) or compression (-)', tr: 'Eksenel çekme (+) veya basınç (-)', ar: 'شد (+) أو ضغط (-) محوري للجائز' },

    // Fastening details & parameters
    threadsIncludedN: { fa: 'رزوه درون صفحه برش (Included)', en: 'Threads Included (N)', tr: 'Dişler Kesme Düzleminde (N)', ar: 'الأسنان مشمولة في مستوى القص (N)' },
    threadsExcludedX: { fa: 'رزوه خارج صفحه برش (Excluded)', en: 'Threads Excluded (X)', tr: 'Dişler Kesme Düzleminden Hariç (X)', ar: 'الأسنان مستبعدة من مستوى القص (X)' },
    spacingPitch: { fa: 'فاصله پیچ‌ها (s)', en: 'Bolt Pitch / Spacing (s)', tr: 'Cıvata Adımı / Aralığı (s)', ar: 'تباعد المسامير (s)' },
    spacingEdge: { fa: 'فاصله از لبه (Le)', en: 'Edge Distance (Le)', tr: 'Kenar Mesafesi (Le)', ar: 'المسافة من الحافة (Le)' },
    spacingModeLabel: { fa: 'حالت تعیین فواصل', en: 'Spacing Mode', tr: 'Aralık Belirleme Modu', ar: 'وضع تحديد التباعد' },
    spacingAuto: { fa: 'خودکار (حداقل ضوابط آیین‌نامه)', en: 'Auto (Min Code Req)', tr: 'Otomatik (Standart Minimumları)', ar: 'تلقائي (الحد الأدنى للكود)' },
    spacingManual: { fa: 'ورود دستی فواصل', en: 'Manual Entry', tr: 'Manuel Giriş', ar: 'إدخال يدوي' },
    fabricationTip: { fa: 'نکته اجرایی و بهینه‌سازی:', en: 'Fabrication & Optimization Tip:', tr: 'İmalat ve Optimizasyon İpucu:', ar: 'ملاحظة تنفيذية وتحسين:' },
    autoDesignHelpTip: { fa: 'با کلیک بر روی «طراحی بهینه و خودکار»، نرم‌افزار بهترین مقاطع نبشی، سایز و تعداد پیچ‌ها و بعد جوش را بر اساس حداقل وزن و رعایت تمام ضوابط آیین‌نامه تعیین می‌نماید.', en: 'Clicking "Auto Design & Optimize" automatically selects the most cost-effective and safe profile, bolt layout, and weld dimensions per code.', tr: '"Otomatik Tasarım" seçeneğine tıklandığında yazılım, en uygun profili, cıvata ve kaynak boyutlarını koda uygun olarak belirler.', ar: 'بالنقر على "تصميم تلقائي وتحسين"، يحدد البرنامج تلقائيًا أنسب مقطع وترتيب المسامير وأبعاد اللحام وفقًا للكود.' },
    standardAndGrade: { fa: 'استاندارد و رده مقاومتی', en: 'Standard & Grade', tr: 'Standart ve Sınıf', ar: 'المعيار والدرجة' },
    diameterAndThreads: { fa: 'قطر و وضعیت رزوه پیچ', en: 'Diameter & Threads', tr: 'Çap ve Diş Durumu', ar: 'القطر وحالة الأسنان' },
    electrodeFexx: { fa: 'الکترود جوشکاری', en: 'Welding Electrode', tr: 'Kaynak Elektrodu', ar: 'قطب اللحام' },
    beamCopedQuestion: { fa: 'برش بال تیر (Cope)؟', en: 'Beam Coped?', tr: 'Kiriş Kesimli mi (Coped)?', ar: 'هل تم قطع شفة الجائز؟' },
    topFlangeCoped: { fa: 'برش بال بالا', en: 'Top Flange Coped', tr: 'Üst Başlık Kesimli', ar: 'قطع الشفة العلوية' },
    bottomFlangeCoped: { fa: 'برش بال پایین', en: 'Bottom Flange Coped', tr: 'Alt Başlık Kesimli', ar: 'قطع الشفة السفلية' },
    bothFlangesCoped: { fa: 'برش هر دو بال', en: 'Both Flanges Coped', tr: 'Her İki Başlık Kesimli', ar: 'قطع كلا الشفتين' },
    lengthDc: { fa: 'طول برش dc (mm)', en: 'Cope Length dc (mm)', tr: 'Kesim Uzunluğu dc (mm)', ar: 'طول القطع dc (مم)' },
    depthC: { fa: 'عمق برش c (mm)', en: 'Cope Depth c (mm)', tr: 'Kesim Derinliği c (mm)', ar: 'عمق القطع c (مم)' },
    shearDemandMode: { fa: 'حالت نیروی برشی', en: 'Shear Demand Mode', tr: 'Kesme Talebi Modu', ar: 'وضع قوة القص' },
    manualInput: { fa: 'ورود دستی', en: 'Manual Input', tr: 'Manuel Giriş', ar: 'إدخال يدوي' },
    maxCapacity: { fa: 'حداکثر ظرفیت تیر', en: 'Max Beam Capacity', tr: 'Maksimum Kiriş Kapasitesi', ar: 'أقصى سعة للجائز' },
    generalSettings: { fa: 'تنظیمات کلی', en: 'General Settings', tr: 'Genel Ayarlar', ar: 'الإعدادات العامة' },
    membersAndGeometry: { fa: 'مقاطع و هندسه', en: 'Members & Geometry', tr: 'Kesitler ve Geometri', ar: 'المقاطع والهندسة' },
    fasteningDetails: { fa: 'اتصالات (جوش و پیچ)', en: 'Fastening Details', tr: 'Bağlantı Detayları', ar: 'تفاصيل التثبيت واللحام' },
    loadsTitle: { fa: 'بارگذاری', en: 'Loads', tr: 'Yükler', ar: 'الأحمال' },

    // Results Studio & Verification
    connectionResultsTitle: { fa: 'نتایج جامع تحلیل و طراحی اتصال', en: 'Connection Analysis & Verification Results', tr: 'Kapsamlı Bağlantı Analiz ve Tasarım Sonuçları', ar: 'النتائج الشاملة لتحليل وتصميم الوصلة' },
    designPassed: { fa: 'طراحی قابل قبول (PASS)', en: 'DESIGN ACCEPTED (PASS)', tr: 'TASARIM UYGUN (GEÇTİ)', ar: 'التصميم مقبول (نجاح)' },
    designFailed: { fa: 'نیاز به بازنگری (FAIL)', en: 'REVISION REQUIRED (FAIL)', tr: 'REVİZYON GEREKLİ (KALDI)', ar: 'مطلوب مراجعة (فشل)' },
    returnToInputs: { fa: 'بازگشت به ورودی‌ها', en: 'Return to Inputs', tr: 'Girdilere Dön', ar: 'العودة إلى المدخلات' },
    editInputs: { fa: 'تغییر ورودی‌ها', en: 'Edit Inputs', tr: 'Girdileri Düzenle', ar: 'تعديل المدخلات' },
    reoptimize: { fa: 'طراحی بهینه مجدد', en: 'Re-optimize', tr: 'Yeniden Optimize Et', ar: 'إعادة التحسين' },
    maxDCR: { fa: 'حداکثر نسبت تنش (DCR)', en: 'Maximum Demand-Capacity Ratio (DCR)', tr: 'Maksimum Kullanım Oranı (DCR)', ar: 'أقصى نسبة طلب إلى سعة (DCR)' },
    checksOverviewTab: { fa: 'داشبورد کنترل‌ها و DCR', en: 'Checks Dashboard & DCR', tr: 'Kontroller Paneli ve DCR', ar: 'لوحة الفحوصات ونسبة الاستخدام' },
    view3dTab: { fa: 'مدل سه‌بعدی تعاملی (3D)', en: 'Interactive 3D Model', tr: 'Etkileşimli 3B Model', ar: 'نموذج تفاعلي ثلاثي الأبعاد' },
    view2dTab: { fa: 'نقشه‌های دوبعدی (2D / CAD)', en: '2D Engineering Drafting (CAD)', tr: '2B Mühendislik Çizimi (CAD)', ar: 'مخططات هندسية ثنائية الأبعاد' },
    reportPdfTab: { fa: 'دفترچه محاسبات مهندسی (PDF)', en: 'Full Calculation Report (PDF)', tr: 'Kapsamlı Hesap Raporu (PDF)', ar: 'تقرير الحسابات الهندسي الشامل' },
    governingCheck: { fa: 'بحرانی‌ترین کنترل حاکم بر شکست اتصال:', en: 'Governing Critical Limit State:', tr: 'Bağlantıdaki En Kritik Kontrol:', ar: 'الحالة الحدية الحرجة الحاكمة:' },
    demandCapacityRatioIs: { fa: 'ضریب تقاضا به ظرفیت برابر است با', en: 'Demand-Capacity Ratio equals', tr: 'Talep-Kapasite Oranı', ar: 'نسبة الطلب إلى السعة تساوي' },
    suggestedCorrection: { fa: 'پیشنهاد اصلاحی:', en: 'Suggested Modification:', tr: 'Düzeltme Önerisi:', ar: 'اقتراح التعديل:' },
    checksSummaryTable: { fa: 'جدول خلاصه کنترل‌های آیین‌نامه‌ای', en: 'Summary of Code Limit State Checks', tr: 'Standart Sınır Durum Kontrolleri Tablosu', ar: 'جدول ملخص فحوصات حالات الحدود' },
    failedOnly: { fa: 'فقط کنترل‌های ناموفق', en: 'Failed Checks Only', tr: 'Sadece Başarısız Kontroller', ar: 'الفحوصات الفاشلة فقط' },
    allChecks: { fa: 'همه کنترل‌ها', en: 'All Checks', tr: 'Tüm Kontroller', ar: 'جميع الفحوصات' },
    dxfExport: { fa: 'خروجی نقشه اتوکد (DXF)', en: 'Export CAD Drawing (DXF)', tr: 'CAD Çizimini Dışa Aktar (DXF)', ar: 'تصدير رسم أوتوكاد (DXF)' },
    exportDxfButton: { fa: 'دانلود فایل DXF', en: 'Download DXF File', tr: 'DXF Dosyası İndir', ar: 'تحميل ملف DXF' },
    exportSvgButton: { fa: 'خروجی فایل SVG', en: 'Export SVG', tr: 'SVG Dışa Aktar', ar: 'تصدير SVG' },
    zoomIn: { fa: 'بزرگنمایی', en: 'Zoom In', tr: 'Yakınlaştır', ar: 'تكبير' },
    zoomOut: { fa: 'کوچکنمایی', en: 'Zoom Out', tr: 'Uzaklaştır', ar: 'تصغير' },
    resetZoom: { fa: 'بازنشانی مقیاس', en: 'Reset View', tr: 'Görünümü Sıfırla', ar: 'إعادة ضبط العرض' },
    columnFlange: { fa: 'بال ستون', en: 'Column Flange', tr: 'Kolon Başlığı', ar: 'شفة العمود' },
    beamWeb: { fa: 'جان تیر', en: 'Beam Web', tr: 'Kiriş Gövdesi', ar: 'شبكة الجائز' },
    drawingLegend: { fa: 'راهنمای رنگ المان‌ها', en: 'Drawing Legend', tr: 'Çizim Açıklaması', ar: 'دليل الرسم' },

    // Limit state title keys
    max_shear: { fa: 'حداکثر برش جان تیر', en: 'Maximum Beam Web Shear', tr: 'Maksimum Kiriş Gövde Kesmesi', ar: 'أقصى قص لشبكة الجائز' },
    protrusion: { fa: 'کنترل بیرون‌زدگی نبشی', en: 'Angle Protrusion Check', tr: 'Köşebent Taşıntı Kontrolü', ar: 'فحص بروز الزاوية' },
    angle_shear_yield: { fa: 'تسلیم برشی نبشی', en: 'Angle Shear Yielding', tr: 'Köşebent Kesme Akması', ar: 'خضوع القص للزاوية' },
    geom: { fa: 'کنترل‌های هندسی و فواصل', en: 'Geometric & Spacing Checks', tr: 'Geometrik ve Aralık Kontrolleri', ar: 'الفحوصات الهندسية والتباعد' },
    bolt_shear: { fa: 'ظرفیت برشی پیچ‌ها', en: 'Bolt Shear Capacity', tr: 'Cıvata Kesme Kapasitesi', ar: 'سعة قص المسامير' },
    angle_bearing: { fa: 'لهیدگی جداره نبشی', en: 'Angle Bearing Capacity', tr: 'Köşebent Ezilme Kapasitesi', ar: 'مقاومة ارتكاز الزاوية' },
    beam_bearing: { fa: 'لهیدگی جان تیر', en: 'Beam Web Bearing Capacity', tr: 'Kiriş Gövdesi Ezilme Kapasitesi', ar: 'مقاومة ارتكاز شبكة الجائز' },
    col_bearing: { fa: 'لهیدگی بال ستون', en: 'Column Flange Bearing', tr: 'Kolon Başlığı Ezilme Kapasitesi', ar: 'مقاومة ارتكاز شفة العمود' },
    block_shear: { fa: 'برش قالبی نبشی', en: 'Angle Block Shear Rupture', tr: 'Köşebent Blok Kesme Kırılması', ar: 'تمزق القص الكتلي للزاوية' },
    bw_block_shear: { fa: 'برش قالبی جان تیر', en: 'Beam Web Block Shear Rupture', tr: 'Kiriş Gövdesi Blok Kesme Kırılması', ar: 'تمزق القص الكتلي لشبكة الجائز' },
    weld_size_limits: { fa: 'محدودیت‌های بُعد جوش', en: 'Weld Size Limits', tr: 'Kaynak Boyutu Limitleri', ar: 'حدود مقاس اللحام' },
    weld_base_metal: { fa: 'کنترل فلز پایه جوش', en: 'Weld Base Metal Strength', tr: 'Kaynak Esas Metal Kontrolü', ar: 'مقاومة المعدن الأساسي للحام' },
    weld_beam_stress: { fa: 'تنش جوش به جان تیر', en: 'Weld Stress (Beam Web)', tr: 'Kaynak Gerilmesi (Kiriş Gövdesi)', ar: 'إجهاد اللحام (شبكة الجائز)' },
    weld_col_stress: { fa: 'تنش جوش به بال ستون', en: 'Weld Stress (Column Flange)', tr: 'Kaynak Gerilmesi (Kolon)', ar: 'إجهاد اللحام (العمود)' },
    weld_return: { fa: 'طول برگشت انتهای جوش', en: 'Weld End Returns', tr: 'Kaynak Uç Dönüşleri', ar: 'استدارة نهاية اللحام' },
    col_flb: { fa: 'خمش موضعی بال ستون', en: 'Column Flange Local Bending', tr: 'Kolon Başlığı Yerel Eğilmesi', ar: 'انحناء موضعي لشفة العمود' },
    col_wly: { fa: 'تسلیم موضعی جان ستون', en: 'Column Web Local Yielding', tr: 'Kolon Gövdesi Yerel Akması', ar: 'خضوع موضعي لشبكة العمود' },
    col_wcb: { fa: 'کمانش موضعی جان ستون', en: 'Column Web Local Crippling', tr: 'Kolon Gövdesi Yerel Ezilmesi', ar: 'تشوه موضعي لشبكة العمود' },
    col_pzb: { fa: 'برش چشمه اتصال ستون', en: 'Panel Zone Shear Strength', tr: 'Düğüm Bölgesi Kesme Dayanımı', ar: 'قص منطقة اللوحة للعمود' },

    // Saved projects & modals
    projectSavedCloud: { fa: 'پروژه با موفقیت در فضای ابری ذخیره شد.', en: 'Project saved to cloud successfully.', tr: 'Proje buluta başarıyla kaydedildi.', ar: 'تم حفظ المشروع في السحابة بنجاح.' },
    projectSavedLocal: { fa: 'پروژه با موفقیت در حافظه مرورگر ذخیره شد.', en: 'Project saved locally in browser storage.', tr: 'Proje tarayıcı hafızasına kaydedildi.', ar: 'تم حفظ المشروع محلياً في ذاكرة المتصفح.' },
    errorCloudSave: { fa: 'خطا در ذخیره در پایگاه داده ابری. لطفاً دسترسی‌ها را بررسی کنید.', en: 'Error saving to cloud database. Please check permissions.', tr: 'Bulut veritabanına kaydedilirken hata oluştu. Lütfen izinleri kontrol edin.', ar: 'خطأ في الحفظ في قاعدة البيانات السحابية. يرجى التحقق من الأذونات.' },
    mustSignIn: { fa: 'برای ذخیره پروژه‌ها در فضای ابری لطفاً وارد شوید.', en: 'Please sign in to save projects in the cloud.', tr: 'Projeleri buluta kaydetmek için lütfen giriş yapın.', ar: 'يرجى تسجيل الدخول لحفظ المشاريع في السحابة.' },
    signOut: { fa: 'خروج از حساب', en: 'Sign Out', tr: 'Çıkış Yap', ar: 'تسجيل الخروج' },
    toggleTheme: { fa: 'تغییر پوسته تاریک/روشن', en: 'Toggle dark/light theme', tr: 'Karanlık/Aydınlık tema değiştir', ar: 'تبديل السمة الداكنة / الفاتحة' },
    elementColors3d: { fa: 'رنگ المان‌های سه‌بعدی', en: '3D Element Colors', tr: '3B Eleman Renkleri', ar: 'ألوان العناصر ثلاثية الأبعاد' },
    unitSI: { fa: 'سیستم واحد: متریک (SI)', en: 'Unit System: Metric (SI)', tr: 'Birim Sistemi: Metrik (SI)', ar: 'نظام الوحدات: متري (SI)' },

    // Additional UI terms
    engineeringStudio: { fa: 'استودیوی محاسبات و طراحی اتصال', en: 'Engineering Input Studio', tr: 'Mühendislik Girdi Stüdyosu', ar: 'استوديو المدخلات الهندسية' },
    connectionParameters: { fa: 'تنظیمات و ورودی‌های اتصال', en: 'Connection Parameters & Load Demand', tr: 'Bağlantı Parametreleri ve Yük Talebi', ar: 'معايير الوصلة والأحمال التصميمية' },
    builtUpCustom: { fa: 'مقطع سفارشی / ساخته شده از ورق', en: 'Custom / Built-up Section', tr: 'Özel / Yapma Kesit', ar: 'مقطع مخصص / مصنوع من الألواح' },
    customPlateGirderShort: { fa: 'تیر ورق و مقطع سفارشی', en: 'Custom / Plate Girder', tr: 'Yapma Kiriş / Özel Kesit', ar: 'جائز لوحي / مقطع مخصص' },
    asymmetricBottomFlange: { fa: 'بال تحتانی متفاوت با بال فوقانی (تیر ورق نامتقارن)', en: 'Asymmetric bottom flange dimensions', tr: 'Asimetrik alt başlık boyutları', ar: 'أبعاد الشفة السفلية غير المتناظرة' },
    uniformPlateThickness: { fa: 'ضخامت ورق‌های بال و جان یکسان باشد (Uniform)', en: 'Uniform plate thickness for all 4 walls', tr: '4 kenar için eşit plaka kalınlığı', ar: 'سمك لوح موحد لجميع الجوانب الأربعة' },
    saveSectionToLibrary: { fa: 'ذخیره این مقطع در کتابخانه مقاطع من', en: 'Save Section to My Library', tr: 'Kesiti Kitaplığıma Kaydet', ar: 'حفظ المقطع في مكتبتي' },
    customSectionName: { fa: 'نام دلخواه مقطع (اختیاری)', en: 'Custom section name (optional)', tr: 'Özel kesit adı (isteğe bağlı)', ar: 'اسم المقطع المخصص (اختياري)' },
    confirmSave: { fa: 'تایید ذخیره', en: 'Save', tr: 'Kaydet', ar: 'حفظ' },
    cancel: { fa: 'انصراف', en: 'Cancel', tr: 'İptal', ar: 'إلغاء' },
    mySections: { fa: 'مقاطع من:', en: 'My Sections:', tr: 'Kesitlerim:', ar: 'مقاطعي:' },
    selectSavedSection: { fa: 'انتخاب مقطع ذخیره‌شده...', en: 'Load saved section...', tr: 'Kaydedilen kesiti yükle...', ar: 'تحميل مقطع محفوظ...' },
    crossSectionGeometry: { fa: 'شماتیک هندسی مقطع', en: 'Cross-Section Geometry', tr: 'Enkesit Geometrisi', ar: 'هندسة المقطع العرضي' },
    engineeringPresets: { fa: 'الگوهای آماده مقاطع پرکاربرد:', en: 'Common Engineering Presets:', tr: 'Yaygın Mühendislik Önayarları:', ar: 'نماذج هندسية مسبقة شائعة:' },
    builtUpBox4Plates: { fa: 'مقطع باکس / قوطی (۴ ورق)', en: 'Built-up Box (4-Plates)', tr: 'Yapma Kutu Profil (4 Plaka)', ar: 'مقطع صندوقي من 4 ألواح' },
    plateGirder3Plates: { fa: 'تیر ورق / مقطع H و I (۳ ورق)', en: 'Plate Girder / I-Shape (3-Plates)', tr: 'Yapma Kiriş / I Kesit (3 Plaka)', ar: 'جائز لوحي / مقطع I (3 ألواح)' },
    doubleChannel2UNP: { fa: 'دوبل ناودانی با ورق (2UNP)', en: 'Double Channel (2UNP)', tr: 'Çift U-Profil (2UNP)', ar: 'قناة مزدوجة (2UNP)' },
    customPipeTube: { fa: 'لوله فولادی سفارشی (Pipe)', en: 'Custom Pipe / Tube', tr: 'Özel Boru Profil', ar: 'أنبوب فولاذي مخصص' },
    customBuiltUpType: { fa: 'نوع مقطع سفارشی ساخته شده از ورق', en: 'Custom Built-up Cross Section Type', tr: 'Özel Yapma Enkesit Türü', ar: 'نوع المقطع المصنوع من الألواح' },
    leg1H: { fa: 'طول بال ۱ - H (mm)', en: 'Leg 1 - H (mm)', tr: 'Kol 1 - H (mm)', ar: 'الساق 1 - H (مم)' },
    leg2B: { fa: 'طول بال ۲ - B (mm)', en: 'Leg 2 - B (mm)', tr: 'Kol 2 - B (mm)', ar: 'الساق 2 - B (مم)' },
    thickT: { fa: 'ضخامت - t (mm)', en: 'Thick - t (mm)', tr: 'Kalınlık - t (mm)', ar: 'السمك - t (مم)' },
    wallThickT: { fa: 'ضخامت جداره t (mm)', en: 'Wall Thick t (mm)', tr: 'Et Kalınlığı t (mm)', ar: 'سمك الجدار t (مم)' },
    webWallTw: { fa: 'ضخامت جان tw (mm)', en: 'Web Wall tw (mm)', tr: 'Gövde Kalınlığı tw (mm)', ar: 'سمك الشبكة tw (مم)' },
    flangeTfLabel: { fa: 'ضخامت بال tf (mm)', en: 'Flange tf (mm)', tr: 'Başlık tf (mm)', ar: 'سمك الشفة tf (مم)' },
    widthBLabel: { fa: 'عرض بال/مقطع B (mm)', en: 'Width B (mm)', tr: 'Genişlik B (mm)', ar: 'العرض B (مم)' },
    depthHLabel: { fa: 'ارتفاع کل H (mm)', en: 'Depth H (mm)', tr: 'Yükseklik H (mm)', ar: 'الارتفاع الكلي H (مم)' },
    outerDiaD: { fa: 'قطر خارجی D (mm)', en: 'Outer Dia D (mm)', tr: 'Dış Çap D (mm)', ar: 'القطر الخارجي D (مم)' },
    bottomFlangeWidthB: { fa: 'عرض بال پایین B_bot (mm)', en: 'Bottom Flange Width (mm)', tr: 'Alt Başlık Genişliği (mm)', ar: 'عرض الشفة السفلية (مم)' },
    bottomFlangeThickT: { fa: 'ضخامت بال پایین tf_bot (mm)', en: 'Bottom Flange Thick (mm)', tr: 'Alt Başlık Kalınlığı (mm)', ar: 'سمك الشفة السفلية (مم)' },
    areaA: { fa: 'مساحت A', en: 'Area A', tr: 'Alan A', ar: 'المساحة A' },
    linearWeightW: { fa: 'وزن خطی W', en: 'Weight W', tr: 'Birim Ağırlık W', ar: 'الوزن الخطي W' },
    fabricationNote: { fa: 'نکته اجرایی:', en: 'Fabrication Note:', tr: 'Uygulama Notu:', ar: 'ملاحظة تنفيذية:' },
    shearConnectionShear: { fa: 'اتصال مفصلی (Shear)', en: 'Shear Connection', tr: 'Mafsallı Bağlantı (Shear)', ar: 'وصلة مفصلية (قص)' },
    momentConnectionMoment: { fa: 'اتصال گیردار (Moment)', en: 'Moment Connection', tr: 'Rijit Bağlantı (Moment)', ar: 'وصلة وثاقة (عزم)' },
    checkConnectionBtn: { fa: 'کنترل اتصال', en: 'Check Connection', tr: 'Bağlantıyı Kontrol Et', ar: 'فحص الوصلة' },
    autoDesignBtn: { fa: 'طراحی بهینه و خودکار', en: 'Auto Design & Optimize', tr: 'Otomatik Tasarım ve Optimizasyon', ar: 'تصميم تلقائي وتحسين' },
    column: { fa: 'ستون', en: 'Column', tr: 'Kolon', ar: 'عمود' },
    beam: { fa: 'تیر', en: 'Beam', tr: 'Kiriş', ar: 'جائز' },
    angle: { fa: 'نبشی', en: 'Angle', tr: 'Köşebent', ar: 'زاوية' },
    endPlate: { fa: 'ورق انتهایی', en: 'End Plate', tr: 'Uç Plakası', ar: 'لوح طرفي' },
    finPlate: { fa: 'ورق تک (جان)', en: 'Fin Plate', tr: 'Tek Plaka', ar: 'لوح زعنفي' },
    exportSvg: { fa: 'خروجی SVG', en: 'Export SVG', tr: 'SVG Dışa Aktar', ar: 'تصدير SVG' },
    exportDxf: { fa: 'خروجی DXF (اتوکد)', en: 'Export DXF (AutoCAD)', tr: 'DXF Dışa Aktar (AutoCAD)', ar: 'تصدير DXF (أوتوكاد)' },
    zoomInTip: { fa: 'بزرگنمایی', en: 'Zoom In', tr: 'Yakınlaştır', ar: 'تكبير' },
    zoomOutTip: { fa: 'کوچکنمایی', en: 'Zoom Out', tr: 'Uzaklaştır', ar: 'تصغير' },
    resetTip: { fa: 'بازنشانی', en: 'Reset', tr: 'Sıfırla', ar: 'إعادة ضبط' },
    generalSettingsAccordion: { fa: 'تنظیمات کلی', en: 'General Settings', tr: 'Genel Ayarlar', ar: 'الإعدادات العامة' },
    membersAndGeometryAccordion: { fa: 'مقاطع و هندسه', en: 'Members & Geometry', tr: 'Kesitler ve Geometri', ar: 'المقاطع والهندسة' },
    fasteningDetailsAccordion: { fa: 'اتصالات (جوش و پیچ)', en: 'Fastening Details', tr: 'Bağlantı Detayları', ar: 'تفاصيل التثبيت' },
    loadsAccordion: { fa: 'بارگذاری', en: 'Loads', tr: 'Yükler', ar: 'الأحمال' },
    threadsNIncluded: { fa: 'رزوه داخل برش (N)', en: 'Threads N (Included)', tr: 'Dişler Dahil (N)', ar: 'الأسنان مشمولة (N)' },
    threadsXExcluded: { fa: 'رزوه خارج برش (X)', en: 'Threads X (Excluded)', tr: 'Dişler Hariç (X)', ar: 'الأسنان مستبعدة (X)' },
    spacingModeAuto: { fa: 'خودکار (حداقل آیین‌نامه)', en: 'Auto (Min Code Req)', tr: 'Otomatik (Standart Minimumları)', ar: 'تلقائي (الحد الأدنى للكود)' },
    spacingModeManual: { fa: 'ورود دستی', en: 'Manual Entry', tr: 'Manuel Giriş', ar: 'إدخال يدوي' },
    pitchLabel: { fa: 'گام (Pitch)', en: 'Pitch', tr: 'Adım', ar: 'خطوة' },
    edgeLabel: { fa: 'لبه (Edge)', en: 'Edge', tr: 'Kenar', ar: 'حافة' },
    weldingElectrode: { fa: 'الکترود جوش', en: 'Welding Electrode', tr: 'Kaynak Elektrodu', ar: 'قطب اللحام' },
    shearDemandModeLabel: { fa: 'حالت نیروی برشی', en: 'Shear Demand Mode', tr: 'Kesme Talebi Modu', ar: 'وضع قوة القص' },
    manualInputBtn: { fa: 'ورود دستی', en: 'Manual Input', tr: 'Manuel Giriş', ar: 'إدخال يدوي' },
    maxCapacityBtn: { fa: 'حداکثر ظرفیت', en: 'Max Capacity', tr: 'Maksimum Kapasite', ar: 'أقصى سعة' },
    axialForceLabel: { fa: 'نیروی محوری (Pu)', en: 'Axial Force (Pu)', tr: 'Eksenel Kuvvet (Pu)', ar: 'القوة المحورية (Pu)' },
    okStatus: { fa: 'تأیید (OK)', en: 'OK', tr: 'UYGUN', ar: 'مقبول' },
    ngStatus: { fa: 'رد (NG)', en: 'NG', tr: 'UYGUN DEĞİL', ar: 'مرفوض' },
    autoDesignNoteBody: { 
      fa: 'نرم‌افزار به صورت خودکار مناسب‌ترین مقطع نبشی/ورق و مشخصات پیچ و جوش را برای نیروی مورد نظر تعیین می‌نماید.', 
      en: 'The software automatically determines the optimal profile, bolt layout, and welds for the applied load.', 
      tr: 'Yazılım, uygulanan yük için en uygun profili, cıvata düzenini ve kaynakları otomatik olarak belirler.', 
      ar: 'يقوم البرنامج تلقائيًا بتحديد المقطع الأنسب وتوزيع المسامير واللحام للحمل المطبق.' 
    },
    practicalNote: { fa: 'نکته اجرایی:', en: 'Engineering Note:', tr: 'Uygulama Notu:', ar: 'ملاحظة تنفيذية:' },
    customSectionType: { fa: 'نوع مقطع سفارشی ساخته شده از ورق', en: 'Custom Built-up Cross Section Type', tr: 'Özel Yapma Kesit Tipi', ar: 'نوع المقطع المجمع المخصص' },
    boxShapeDesc: { fa: 'مقطع باکس / قوطی (۴ ورق)', en: 'Built-up Box (4-Plates)', tr: 'Yapma Kutu Kesit (4 Plaka)', ar: 'مقطع صندوقي مجمع (4 ألواح)' },
    plateGirderDesc: { fa: 'تیر ورق / مقطع H و I (۳ ورق)', en: 'Plate Girder / I-Shape (3-Plates)', tr: 'Yapma I / Kiriş (3 Plaka)', ar: 'كمرة صفائحية / شكل I (3 ألواح)' },
    doubleChannelDesc: { fa: 'دوبل ناودانی با ورق (2UNP)', en: 'Double Channel (2UNP)', tr: 'Çift U-Profil (2UNP)', ar: 'قناة مزدوجة (2UNP)' },
    customPipeDesc: { fa: 'لوله فولادی سفارشی (Pipe)', en: 'Custom Pipe / Tube', tr: 'Özel Boru Kesit', ar: 'أنبوب فولاذي مخصص' },
    lengthHPlate: { fa: 'طول ورق - H (mm)', en: 'Length - H (mm)', tr: 'Plaka Boyu - H (mm)', ar: 'طول اللوح - H (مم)' },
    pipeWallThick: { fa: 'ضخامت جداره t (mm)', en: 'Wall Thick t (mm)', tr: 'Et Kalınlığı t (mm)', ar: 'سمك الجدار t (مم)' },
    uniformThicknessLabel: { fa: 'ضخامت ورق‌های بال و جان یکسان باشد (Uniform)', en: 'Uniform plate thickness for all 4 walls', tr: 'Tüm 4 plaka için eşit et kalınlığı', ar: 'سمك متجانس لجميع الجدران الأربعة' },
    asymmetricFlangeLabel: { fa: 'بال تحتانی متفاوت با بال فوقانی (تیر ورق نامتقارن)', en: 'Asymmetric bottom flange dimensions', tr: 'Asimetrik alt başlık boyutları', ar: 'أبعاد شفة سفلية غير متماثلة' },
    commonPresets: { fa: 'الگوهای آماده مقاطع پرکاربرد:', en: 'Common Engineering Presets:', tr: 'Yaygın Mühendislik Şablonları:', ar: 'قوالب هندسية شائعة:' },
    customSectionNamePlaceholder: { fa: 'نام دلخواه مقطع (اختیاری)', en: 'Custom section name (optional)', tr: 'Özel kesit adı (isteğe bağlı)', ar: 'اسم المقطع المخصص (اختياري)' },
    loadSaved: { fa: 'انتخاب مقطع ذخیره‌شده...', en: 'Load saved...', tr: 'Kayıtlı kesit seç...', ar: 'تحميل مقطع محفوظ...' },
    analysisResults: { fa: 'نتایج جامع تحلیل و طراحی اتصال', en: 'Connection Analysis & Verification', tr: 'Birleşim Analiz ve Tahkik Sonuçları', ar: 'نتائج التحليل والتحقق من الوصلة' },
    overviewTab: { fa: 'داشبورد کنترل‌ها و DCR', en: 'Overview & Checks', tr: 'Genel Bakış ve Tahkikler', ar: 'لوحة التحكم والتحققات' },
    reportTab: { fa: 'دفترچه محاسبات مهندسی (PDF)', en: 'Full Calculation Report', tr: 'Detaylı Hesap Raporu (PDF)', ar: 'تقرير الحسابات الهندسية (PDF)' },
    criticalCheckFailure: { fa: 'بحرانی‌ترین کنترل حاکم بر شکست اتصال:', en: 'Governing Critical Check Failure:', tr: 'Kritik Göçme Tahkiki:', ar: 'التحقق الحرج الحاكم للوصلة:' },
    improvementSuggestion: { fa: 'پیشنهاد اصلاحی', en: 'Improvement Suggestion', tr: 'İyileştirme Önerisi', ar: 'اقتراح التحسين' },
    
    // ModernInputStudio keys
    step1Title: { fa: 'آیین‌نامه و نوع', en: 'Code & Type', tr: 'Standart ve Tip', ar: 'الكود والنوع' },
    step2Title: { fa: 'مقاطع و مصالح', en: 'Sections & Materials', tr: 'Kesitler ve Malzemeler', ar: 'المقاطع والمواد' },
    step3Title: { fa: 'بارهای طراحی', en: 'Design Loads', tr: 'Tasarım Yükleri', ar: 'أحمال التصميم' },
    step4Title: { fa: 'پیچ، جوش و ورق', en: 'Fastening & Plates', tr: 'Birleşim ve Plakalar', ar: 'التثبيت والألواح' },
    designCodeAndMethod: { fa: 'آیین‌نامه و روش طراحی', en: 'Design Code & Method', tr: 'Tasarım Standardı ve Yöntemi', ar: 'كود وطريقة التصميم' },
    designStandardRef: { fa: 'مرجع استاندارد طراحی', en: 'Design Standard', tr: 'Tasarım Standardı Referansı', ar: 'مرجع معيار التصميم' },
    connectionBehaviorAndFamily: { fa: 'رفتار و نوع اتصال', en: 'Connection Behavior & Family', tr: 'Birleşim Davranışı ve Tipi', ar: 'سلوك ونوع الوصلة' },
    doubleWebAnglesOpt: { fa: '۱. نبشی جان (دو طرفه / یک طرفه)', en: '1. Double Web Angles (L-Profiles)', tr: '1. Çift Gövde Köşebendi (L-Profil)', ar: '1. زوايا مزدوجة للشبكة' },
    singlePlateOpt: { fa: '۲. تک‌ورق جان (ورق سخت‌کننده جان)', en: '2. Single Plate / Shear Tab', tr: '2. Tek Gövde Plakası (Shear Tab)', ar: '2. لوح شبكة مفرد' },
    seatedOpt: { fa: '۳. نبشی نشیمن منعطف / سخت‌شده', en: '3. Seated Connection (Stiffened/Unstiffened)', tr: '3. Berkitmeli/Berkitmesiz Oturma Birleşimi', ar: '3. وصلة جلوس (مقواة / غير مقواة)' },
    topSeatAngleOpt: { fa: '۴. نبشی نشیمن و روسری (Top & Seat Angle)', en: '4. Top & Seat Angle', tr: '4. Üst ve Alt Köşebent', ar: '4. زاوية علوية وسفلية' },
    prequalifiedMomentType: { fa: 'نوع اتصال گیردار پیش‌تأییدشده (Moment)', en: 'Prequalified Moment Connection Type', tr: 'Ön Onaylı Moment Bağlantı Tipi', ar: 'نوع وصلة العزم مسبقة التأهيل' },
    rbsOpt: { fa: '۱. مقطع کاهش‌یافته تیر کله‌گاوی (RBS)', en: '1. Reduced Beam Section (RBS)', tr: '1. Zayıflatılmış Kiriş Enkesiti (RBS)', ar: '1. مقطع الجائز المخفض (RBS)' },
    endPlateOpt: { fa: '۲. اتصال فلنجی پیچی با ورق سرتیر (Extended End-Plate)', en: '2. Bolted Extended End-Plate', tr: '2. Alın Plakalı Cıvatalı Birleşim', ar: '2. لوح طرفي ممتد ومسمر' },
    flangePlatedOpt: { fa: '۳. اتصال با ورق روسری و زیرسری (WUF-B)', en: '3. Flange Plated (Top & Bottom Plates)', tr: '3. Başlık Plakalı Birleşim (WUF-B)', ar: '3. ألواح الشفة العلوية والسفلية' },
    wufwOpt: { fa: '۴. اتصال مستقیم تیر جوشی با جوش نفوذی (WUF-W)', en: '4. Welded Unreinforced Flange (WUF-W)', tr: '4. Doğrudan Kaynaklı Rijit Bağlantı (WUF-W)', ar: '4. شفة ملحومة غير مقواة (WUF-W)' },
    customBuiltUpBox: { fa: 'مقطع سفارشی / ساخته شده از ورق (باکس و...)', en: 'Custom / Built-up Section (Box, etc.)', tr: 'Özel / Yapma Kutu Profil', ar: 'مقطع مخصص / مصنوع من الألواح (صندوقي...)' },
    appliedForcesDemand: { fa: 'نیروها و لنگرهای طراحی اتصال', en: 'Applied Design Forces & Demand', tr: 'Tasarım Kuvvetleri ve Yük Talebi', ar: 'قوى وعزوم التصميم المطبقة' },
    verticalShearSub: { fa: 'برش قائم وارد از تیر به اتصال', en: 'Vertical shear load from beam to joint', tr: 'Kirişten birleşime aktarılan düşey kesme', ar: 'حمل القص الرأسي من الجائز إلى الوصلة' },
    disabledInShear: { fa: 'غیرفعال در اتصال مفصلی', en: 'Disabled in shear mode', tr: 'Mafsallı modda devre dışı', ar: 'معطل في الوضع المفصلي' },
    momentAtColFace: { fa: 'لنگر در بر ستون', en: 'Moment at column face', tr: 'Kolon yüzündeki moment', ar: 'العزم عند وجه العمود' },
    axialSub: { fa: 'کشش (+) یا فشار (-) محوری تیر', en: 'Tension (+) or Compression (-) in beam', tr: 'Kirişte Çekme (+) یا Basınç (-)', ar: 'شد (+) أو ضغط (-) في الجائز' },
    standardLabel: { fa: 'استاندارد', en: 'Standard', tr: 'Standart', ar: 'المعيار' },
    gradeLabel: { fa: 'رده / گرید', en: 'Grade', tr: 'Kalite', ar: 'الرتبة' },
    diameterLabel: { fa: 'قطر پیچ', en: 'Diameter', tr: 'Çap', ar: 'القطر' },
    rowsWithUnit: { fa: 'تعداد ردیف پیچ', en: 'Bolt Rows', tr: 'Cıvata Sıra Sayısı', ar: 'صفوف المسامير' },
    colsWithUnit: { fa: 'تعداد ستون پیچ', en: 'Bolt Columns', tr: 'Cıvata Kolon Sayısı', ar: 'أعمدة المسامير' },
    electrodeLabel: { fa: 'الکترود جوشکاری', en: 'Welding Electrode', tr: 'Kaynak Elektrodu', ar: 'سلك اللحام' },
    customDimensionsTab: { fa: 'ابعاد دلخواه', en: 'Custom Dimensions', tr: 'Özel Boyutlar', ar: 'أبعاد مخصصة' },
    inbc10Option: { fa: 'ایران: مبحث دهم مقررات ملی ساختمان (INBC 10)', en: 'Iran: INBC Part 10', tr: 'İran: INBC Bölüm 10', ar: 'إيران: المبحث العاشر من اللوائح الوطنية (INBC 10)' },
    aiscOption: { fa: 'آمریکا: AISC 360-16 / AISC 358-16', en: 'USA: AISC 360-16 / AISC 358-16', tr: 'ABD: AISC 360-16 / AISC 358-16', ar: 'أمريكا: AISC 360-16 / AISC 358-16' },
    ec3Option: { fa: 'اروپا: Eurocode 3 (EN 1993-1-8 - اتصالات)', en: 'Europe: Eurocode 3 (EN 1993-1-8)', tr: 'Avrupa: Eurocode 3 (EN 1993-1-8)', ar: 'أوروبا: يوروكود 3 (EN 1993-1-8)' },
    is800Option: { fa: 'هند: IS 800:2007 (طراحی سازه فولادی)', en: 'India: IS 800:2007 Steel Design', tr: 'Hindistan: IS 800:2007 Çelik Tasarımı', ar: 'الهند: IS 800:2007 تصميم الصلب' },
    gbOption: { fa: 'چین: GB 50017-2017 (استاندارد ملی فولادی)', en: 'China: GB 50017-2017', tr: 'Çin: GB 50017-2017', ar: 'الصين: GB 50017-2017' },
    aijOption: { fa: 'ژاپن: AIJ (مؤسسه معماری ژاپن - اتصالات فولادی)', en: 'Japan: AIJ Structural Steel Standard', tr: 'Japonya: AIJ Çelik Birleşim Standardı', ar: 'اليابان: معيار الهياكل الفولاذية AIJ' },
    asOption: { fa: 'استرالیا / نیوزیلند: AS 4100 / NZS 3404', en: 'Australia: AS 4100 / NZS 3404', tr: 'Avustralya: AS 4100 / NZS 3404', ar: 'أستراليا: AS 4100 / NZS 3404' },
    csaOption: { fa: 'کانادا: CSA S16 (طراحی سازه فولادی)', en: 'Canada: CSA S16 Design Standard', tr: 'Kanada: CSA S16 Çelik Tasarımı', ar: 'كندا: CSA S16 لتصميم الصلب' },
    workflowInputs: { fa: '۱. ورودی‌ها', en: '1. Inputs', tr: '1. Girişler', ar: '1. المدخلات' },
    workflowResults: { fa: '۲. نتایج و تحلیل', en: '2. Results & Analysis', tr: '2. Sonuçlar ve Analiz', ar: '2. النتائج والتحليل' },
    elementColors: { fa: 'رنگ المان‌های سه‌بعدی', en: '3D Element Colors', tr: '3B Eleman Renkleri', ar: 'ألوان العناصر ثلاثية الأبعاد' },
    stiffnessTab: { fa: 'سختی دورانی M-θ', en: 'M-θ Stiffness', tr: 'M-θ Dönme Rijitliği', ar: 'صلابة الدوران M-θ' },
    rotationalStiffness: { fa: 'تحلیل سختی دورانی و منحنی M-θ', en: 'Rotational Stiffness & M-θ Curve', tr: 'Dönme Rijitliği ve M-θ Eğrisi', ar: 'تحليل صلابة الدوران ومنحنى M-θ' },

    // Header, Subtitle & Project Tools Dictionaries
    steelDesignSubtitle: { 
      fa: 'طراحی و تحلیل اتصالات سازه‌های فولادی', 
      en: 'Steel Connection Design & Analysis', 
      ar: 'تصميم وتحليل الوصلات الفولاذية', 
      tr: 'Çelik Birleşim Tasarımı ve Analizi' 
    },
    projectTools: { 
      fa: 'مدیریت پروژه و ابزارها', 
      en: 'Project & Tools', 
      ar: 'إدارة المشروع والأدوات', 
      tr: 'Proje ve Araçlar' 
    },
    projectToolsDesc: { 
      fa: 'مدیریت پروژه، اکسل و ابزارها', 
      en: 'Project Management, Excel & Tools', 
      ar: 'إدارة المشروع، الإكسل والأدوات', 
      tr: 'Proje Yönetimi, Excel ve Araçlar' 
    },
    engineeringTools: { 
      fa: 'ابزارهای تخصصی سازه', 
      en: 'Engineering Tools', 
      ar: 'الأدوات الهندسية المتخصصة', 
      tr: 'Uzman Mühendislik Araçları' 
    },
    etabsImport: { 
      fa: 'ورود بارهای ETABS', 
      en: 'ETABS Forces Import', 
      ar: 'استيراد أحمال ETABS', 
      tr: 'ETABS Yüklerini İçe Aktar' 
    },
    etabsImportSub: { 
      fa: 'فراخوانی پوش نیروها (V, M, P)', 
      en: 'Batch import design envelope (V, M, P)', 
      ar: 'استيراد غلاف القوى التصميمية (V, M, P)', 
      tr: 'Tasarım zarfı yüklerini içe aktar (V, M, P)' 
    },
    projectInfo: { 
      fa: 'سربرگ و شناسنامه پروژه', 
      en: 'Project Information', 
      ar: 'بيانات ومعلومات المشروع', 
      tr: 'Proje Bilgileri ve Başlığı' 
    },
    projectInfoSub: { 
      fa: 'کارفرما، مهندس طراح، تاریخ و کادر مهر', 
      en: 'Client, engineer & engineering stamp', 
      ar: 'العميل، المهندس المصمم، التاريخ والختم الهندسي', 
      tr: 'İşveren, tasarım mühendisi, tarih ve onay kaşesi' 
    },
    fieldInspection: { 
      fa: 'نظارت کارگاهی (QR Code)', 
      en: 'Field Inspection & QR', 
      ar: 'المعاينة الميدانية ورمز QR', 
      tr: 'Saha Denetimi ve QR Kodu' 
    },
    fieldInspectionSub: { 
      fa: 'نمای موبایل بازرسین و لینک هوشمند ابری', 
      en: 'Mobile inspection mode & sync link', 
      ar: 'وضع معاينة الجوال للمفتش ورابط المزامنة', 
      tr: 'Mobil denetim modu ve bulut senkronizasyon bağlantısı' 
    },
    saveConnection: { 
      fa: 'ذخیره اتصال جاری', 
      en: 'Save Connection', 
      ar: 'حفظ الوصلة الحالية', 
      tr: 'Mevcut Bağlantıyı Kaydet' 
    },
    saveConnectionSub: { 
      fa: 'ذخیره‌سازی سریع در حساب ابری یا حافظه', 
      en: 'Quick save to cloud or local storage', 
      ar: 'حفظ سريع في السحابة أو التخزين المحلي', 
      tr: 'Yapılandırmayı buluta veya yerel hafızaya kaydet' 
    },
    openSavedProjects: { 
      fa: 'بازخوانی پروژه‌ها (Load)', 
      en: 'Open Saved Projects', 
      ar: 'فتح المشاريع المحفوظة', 
      tr: 'Kayıtlı Projeleri Aç' 
    },
    openSavedProjectsSub: { 
      fa: 'فهرست محاسبات و پروژه‌های پیشین', 
      en: 'Browse saved connections list', 
      ar: 'استعراض قائمة الحسابات والمشاريع السابقة', 
      tr: 'Kayıtlı hesaplamalar ve geçmiş projeler listesi' 
    },
    appSettings: { 
      fa: 'تنظیمات عمومی نرم‌افزار', 
      en: 'Application Settings', 
      ar: 'إعدادات التطبيق العامة', 
      tr: 'Genel Uygulama Ayarları' 
    },
    appSettingsSub: { 
      fa: 'رنگ‌بندی سه‌بعدی و فونت‌ها', 
      en: '3D element colors & typography', 
      ar: 'ألوان العناصر ثلاثية الأبعاد والخطوط', 
      tr: '3B eleman renkleri ve yazı tipleri' 
    },
    lightMode: { 
      fa: 'حالت روز (تم روشن)', 
      en: 'Light Mode', 
      ar: 'الوضع النهاري (فاتح)', 
      tr: 'Açık Tema' 
    },
    darkMode: { 
      fa: 'حالت شب (تم تاریک)', 
      en: 'Dark Mode', 
      ar: 'الوضع الليلي (داكن)', 
      tr: 'Koyu Tema' 
    },
    switchLightMode: { 
      fa: 'تغییر به حالت روز (تم روشن)', 
      en: 'Switch to Light Mode', 
      ar: 'التبديل إلى الوضع النهاري (فاتح)', 
      tr: 'Açık Temaya Geç' 
    },
    switchDarkMode: { 
      fa: 'تغییر به حالت شب (تم تاریک)', 
      en: 'Switch to Dark Mode', 
      ar: 'التبديل إلى الوضع الليلي (داكن)', 
      tr: 'Koyu Temaya Geç' 
    },
    cythye2018: {
      fa: 'ترکیه: ÇYTHYE 2018 (آیین‌نامه سازه‌های فولادی ترکیه - بر مبنای AISC)',
      en: 'Turkey: ÇYTHYE 2018 (Turkish Steel Code - AISC Based)',
      tr: 'Türkiye: ÇYTHYE 2018 (Çelik Yapıların Tasarım Esasları - AISC Esaslı)',
      ar: 'تركيا: ÇYTHYE 2018 (كود الفولاذ التركي - مبني على AISC)'
    },
    bcp2021: {
      fa: 'پاکستان: BCP 2021 (مقررات ملی ساختمان پاکستان - AISC/IBC)',
      en: 'Pakistan: BCP 2021 (Building Code of Pakistan - AISC/IBC)',
      tr: 'Pakistan: BCP 2021 (Pakistan Bina Yönetmeliği - AISC/IBC)',
      ar: 'باكستان: BCP 2021 (كود البناء الباكستاني - AISC/IBC)'
    },
    qcsOman: {
      fa: 'قطر و عمان: QCS / Omani Standard (AISC 360-16)',
      en: 'Qatar & Oman: QCS / Omani Standard (AISC 360-16)',
      tr: 'Katar ve Umman: QCS / Umman Standardı (AISC 360-16)',
      ar: 'قطر وعمان: QCS / المعيار العماني (AISC 360-16)'
    },
    ecp205: {
      fa: 'مصر: ECP 205 (آیین‌نامه سازه‌های فولادی مصر)',
      en: 'Egypt: ECP 205 (Egyptian Code for Steel Construction)',
      tr: 'Mısır: ECP 205 (Mısır Çelik Yapı Yönetmeliği)',
      ar: 'مصر: ECP 205 (الكود المصري لتصميم وتنفيذ المنشآت الفولاذية)'
    },
    snipSpRk: {
      fa: 'آسیای میانه: SNiP / SP RK (استانداردهای GOST)',
      en: 'Central Asia: SNiP / SP RK (GOST Standards)',
      tr: 'Orta Asya: SNiP / SP RK (GOST Standartları)',
      ar: 'آسيا الوسطى: SNiP / SP RK (معايير GOST)'
    },
    activeMarket: {
      fa: 'بازار و استاندارد منطقه‌ای',
      en: 'Active Regional Market',
      tr: 'Aktif Bölgesel Pazar',
      ar: 'السوق الإقليمي النشط'
    },
    recommendedProfiles: {
      fa: 'مقاطع استاندارد پیشنهادی',
      en: 'Recommended Profiles',
      tr: 'Önerilen Standart Profiller',
      ar: 'المقاطع القياسية الموصى بها'
    },

    // Status bar & verification keys
    'status.needsReview': {
      fa: 'نیاز به بازنگری',
      en: 'Needs Review',
      ar: 'بحاجة للمراجعة',
      tr: 'İnceleme Gerekli'
    },
    'status.approved': {
      fa: 'طراحی مجاز و ایمن',
      en: 'Approved & Safe',
      ar: 'معتمد وآمن',
      tr: 'Onaylandı ve Güvenli'
    },
    'status.unitMetric': {
      fa: 'سیستم واحد: متریک (SI)',
      en: 'Unit System: Metric (SI)',
      ar: 'نظام الوحدات: متري (SI)',
      tr: 'Birim Sistemi: Metrik (SI)'
    },
    'status.unitImperial': {
      fa: 'سیستم واحد: آمریکایی (US)',
      en: 'Unit System: US Customary',
      ar: 'نظام الوحدات: أمريكي (US)',
      tr: 'Birim Sistemi: İngiliz (US)'
    },

    // Action keys
    'actions.newConnection': {
      fa: '+ اتصال جدید',
      en: '+ New Joint',
      ar: '+ وصلة جديدة',
      tr: '+ Yeni Birleşim'
    },
    'actions.duplicate': {
      fa: 'تکثیر',
      en: 'Duplicate',
      ar: 'تكرار',
      tr: 'Çoğalt'
    },
    'actions.mtoSchedule': {
      fa: 'جدول تیپ‌بندی و متره (MTO)',
      en: 'Connection Schedule & MTO',
      ar: 'جدول تصنيف الوصلات وحصر الكميات (MTO)',
      tr: 'Birleşim Listesi ve Metraj (MTO)'
    },
    'actions.exportExcel': {
      fa: 'خروجی اکسل (.csv)',
      en: 'Export Excel',
      ar: 'تصدير إكسل (.csv)',
      tr: 'Excel Dışa Aktar (.csv)'
    },
    'actions.printSheet': {
      fa: 'چاپ شیت',
      en: 'Print Sheet',
      ar: 'طباعة المخطط',
      tr: 'Çizimi Yazdır'
    },
    'actions.shearJoint': {
      fa: 'اتصال برشی',
      en: 'Shear Joint',
      ar: 'وصلة قص',
      tr: 'Kayma Birleşimi'
    },
    'actions.momentJoint': {
      fa: 'اتصال گیردار',
      en: 'Moment Joint',
      ar: 'وصلة عزم',
      tr: 'Moment Birleşimi'
    },
    'actions.basePlate': {
      fa: 'کف‌ستون',
      en: 'Base Plate',
      ar: 'لوح قاعدة (قاعدة عمود)',
      tr: 'Taban Plakası'
    },
    'actions.gussetBrace': {
      fa: 'لچکی مهاربند',
      en: 'Bracing Gusset',
      ar: 'وصلة صفيحة تدعيم (لچکی)',
      tr: 'Gusset Çapraz'
    },
    'actions.spliceJoint': {
      fa: 'وصله اعضا',
      en: 'Member Splice',
      ar: 'وصلة المفاصل والوصلات',
      tr: 'Eleman Eki'
    },

    // Connection naming & behavior keys
    'connection.beamWebShear': {
      fa: 'اتصال برشی جان تیر',
      en: 'Beam Web Shear Connection',
      ar: 'وصلة قص لجذع الجائز',
      tr: 'Kiriş Gövdesi Kayma Birleşimi'
    },
    'connection.momentRigid': {
      fa: 'اتصال صلب / گیردار',
      en: 'Moment Connection (Rigid)',
      ar: 'وصلة عزم (جاسئة)',
      tr: 'Rijit Moment Birleşimi'
    },
    'connection.columnBasePlate': {
      fa: 'کف‌ستون و میل‌مهارها',
      en: 'Column Base Plate',
      ar: 'لوح قاعدة العمود ومسامير التثبيت',
      tr: 'Kolon Taban Plakası ve Ankrajlar'
    },
    'connection.columnBase': {
      fa: 'اتصال کف‌ستون',
      en: 'Column Base Plate',
      ar: 'لوح قاعدة العمود',
      tr: 'Kolon Taban Plakası'
    },
    'connection.bracingGusset': {
      fa: 'اتصال لچکی مهاربندی',
      en: 'Bracing Gusset Plate Connection',
      ar: 'وصلة صفيحة تدعيم الأعضاء',
      tr: 'Çapraz Düğüm Levhası Birleşimi'
    },
    'connection.memberSplice': {
      fa: 'اتصال وصله اعضا',
      en: 'Member Splice Connection',
      ar: 'وصلة الأعضاء الإنشائية',
      tr: 'Eleman Ek Birleşimi'
    },
    'connection.shearBehavior': {
      fa: 'مفصلی',
      en: 'Shear (Pinned)',
      ar: 'مفصلي (قص)',
      tr: 'Mafsallı (Kayma)'
    },
    'connection.momentBehavior': {
      fa: 'گیردار',
      en: 'Moment (Rigid)',
      ar: 'جاسئ (عزم)',
      tr: 'Rijit (Moment)'
    },
    'connection.semiRigidBehavior': {
      fa: 'نیمه‌صلب',
      en: 'Semi-Rigid',
      ar: 'شبه جاسئ',
      tr: 'Yarı-Rijit'
    },
    // Step Titles
    'steps.step2Title': {
      fa: '۲. مقاطع و مصالح',
      en: '2. Sections & Materials',
      ar: '٢. المقاطع والمواد',
      tr: '2. Kesitler ve Malzemeler'
    },
    // Whitmore Section
    'whitmoreSection': {
      fa: 'مقطع مؤثر ویتمور',
      en: 'Whitmore Effective Section',
      ar: 'المقطع الفعال ويتمور',
      tr: 'Whitmore Etkin Kesiti'
    },
    'whitmoreWidth': {
      fa: 'عرض مقطع ویتمور (Lw)',
      en: 'Whitmore Width (Lw)',
      ar: 'عرض مقطع ويتمور (Lw)',
      tr: 'Whitmore Genişliği (Lw)'
    },
    'whitmoreStress': {
      fa: 'تنش در مقطع ویتمور',
      en: 'Whitmore Stress',
      ar: 'الإجهاد في مقطع ويتمور',
      tr: 'Whitmore Gerilmesi'
    },
    // Rotational Stiffness
    'engineering.rotationalStiffness': {
      fa: 'سختی دورانی اتصال (Sj)',
      en: 'Rotational Stiffness (Sj)',
      ar: 'الصلابة الدورانية للوصلة (Sj)',
      tr: 'Dönme Rijitliği (Sj)'
    },
    'secantStiffness': {
      fa: 'سختی متقاطع اولیه (Sj,ini)',
      en: 'Initial Secant Stiffness (Sj,ini)',
      ar: 'الصلابة القاطعة الابتدائية (Sj,ini)',
      tr: 'Başlangıç Sekant Rijitliği (Sj,ini)'
    },
    'stiffnessClassification': {
      fa: 'رده‌بندی صلبیت دورانی',
      en: 'Rigidity Classification',
      ar: 'تصنيف الجساءة الدورانية',
      tr: 'Rijitlik Sınıflandırması'
    },
    // Optimizer Strategies & Constraints
    'optimizer.title': {
      fa: 'بهینه‌ساز هزینه و وزن اتصال',
      en: 'Connection Cost & Weight Optimizer',
      ar: 'مُحسّن التكلفة والوزن للوصلة',
      tr: 'Birleşim Maliyet ve Ağırlık Optimize Edici'
    },
    'optimizer.economic': {
      fa: 'اقتصادی‌ترین طرح (حداقل هزینه ساخت)',
      en: 'Most Economic (Lowest Total Cost)',
      ar: 'التصميم الأكثر اقتصادية (أقل تكلفة تصنيع)',
      tr: 'En Ekonomik Tasarım (En Düşük Maliyet)'
    },
    'optimizer.minWeight': {
      fa: 'سبک‌ترین طرح (حداقل وزن فولاد)',
      en: 'Lightest Weight (Minimum Steel Weight)',
      ar: 'التصميم الأخف وزناً (أقل استهلاك للفولاذ)',
      tr: 'En Hafif Tasarım (Minimum Çelik Tüketimi)'
    },
    'optimizer.minBolts': {
      fa: 'حداقل تعداد پیچ (کاهش سوراخ‌کاری و مونتاژ)',
      en: 'Minimum Bolt Count (Faster Assembly)',
      ar: 'أقل عدد مسامير (تسريع التركيب والثقب)',
      tr: 'Minimum Cıvata Sayısı (Hızlı Montaj)'
    },
    'optimizer.minWeld': {
      fa: 'حداقل جوشکاری (کاهش حرارت و بازرسی)',
      en: 'Minimum Welding (Reduced Heat & Inspection)',
      ar: 'أقل كمية لحام (تقليل الإجهاد الحراري والفحص)',
      tr: 'Minimum Kaynak (Düşük Isı ve Muayene)'
    },
    'optimizer.lockedFastening': {
      fa: 'قید سخت نوع اتصال (حفظ حالت انتخابی)',
      en: 'Locked Fastening Method (Hard Constraint)',
      ar: 'قيد تثبيت نوع الوصلة المختار',
      tr: 'Kilitli Birleşim Yöntemi Kısıtı'
    },
    'optimizer.goldilocksDcr': {
      fa: 'محدوده بهینه مهندسی: ۰.۷۵ ≤ DCR ≤ ۰.۹۰',
      en: 'Optimal Engineering Zone: 0.75 <= DCR <= 0.90',
      ar: 'المجال الهندسي المثالي: 0.75 <= DCR <= 0.90',
      tr: 'Optimum Mühendislik Aralığı: 0.75 <= DCR <= 0.90'
    },
    'optimizer.applyOptimized': {
      fa: 'اعمال طرح بهینه بر پروژه',
      en: 'Apply Optimized Design',
      ar: 'تطبيق التصميم الأمثل على المشروع',
      tr: 'Optimize Tasarımı Projeye Uygula'
    },
    // Currency & Cost Rates
    'currency.title': {
      fa: 'تنظیمات واحد پول و نرخ‌های پایه',
      en: 'Currency & Base Cost Rates',
      ar: 'إعدادات العملة والأسعار الأساسية للمواد',
      tr: 'Para Birimi ve Birim Fiyat Ayarları'
    },
    'currency.active': {
      fa: 'واحد پولی مبنای پروژه',
      en: 'Active Project Currency',
      ar: 'العملة الأساسية للمشروع',
      tr: 'Proje Temel Para Birimi'
    },
    'currency.steelRate': {
      fa: 'نرخ هر کیلوگرم ورق فولادی',
      en: 'Steel Plate Rate / kg',
      ar: 'سعر كيلوغرام ألواح الفولاذ',
      tr: 'Çelik Levha Birim Fiyatı / kg'
    },
    'currency.weldRate': {
      fa: 'نرخ هر متر طول جوشکاری گوشه',
      en: 'Fillet Weld Rate / meter',
      ar: 'سعر متر طولي من اللحام الزاوي',
      tr: 'Köşe Kaynağı Birim Metre Fiyatı'
    },
    'currency.boltRate': {
      fa: 'نرخ انواع پیچ و مهره سازه‌ای',
      en: 'Structural Bolt & Nut Unit Rates',
      ar: 'أسعار المسامير والصواميل الإنشائية',
      tr: 'Yapısal Cıvata ve Somun Birim Fiyatları'
    },
    'currency.saveRates': {
      fa: 'ذخیره نرخ‌های سفارشی',
      en: 'Save Custom Rates',
      ar: 'حفظ الأسعار المخصصة',
      tr: 'Özel Fiyatları Kaydet'
    },
    'currency.resetRates': {
      fa: 'بازنشانی نرخ‌های پیش‌فرض',
      en: 'Reset Default Rates',
      ar: 'استعادة الأسعار الافتراضية',
      tr: 'Varsayılan Fiyatlara Sıfırla'
    }
  };

/**
 * Resilient translation helper:
 * Guarantees that if a translation key is missing or empty in the active language,
 * it safely falls back to English, then Persian, then defaultText, then the key itself.
 * Never outputs empty text.
 */
export const t = (key: string, lang: Language = 'fa', defaultText?: string): string => {
  const item = dictionary[key];
  if (item) {
    const val = item[lang];
    if (val && typeof val === 'string' && val.trim().length > 0) {
      return val;
    }
    // Fallback 1: English
    const fallbackEn = item['en'];
    if (fallbackEn && typeof fallbackEn === 'string' && fallbackEn.trim().length > 0) {
      return fallbackEn;
    }
    // Fallback 2: Persian
    const fallbackFa = item['fa'];
    if (fallbackFa && typeof fallbackFa === 'string' && fallbackFa.trim().length > 0) {
      return fallbackFa;
    }
  }

  return defaultText || key;
};

export { useTranslation } from './hooks/useTranslation';

