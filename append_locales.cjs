const fs = require('fs');

let loc = fs.readFileSync('src/locales.ts', 'utf8');

const calcTrans = `
    // Titles
    seismicForces: { fa: 'نیروهای تشدید یافته لرزه ای (AISC 341)', en: 'Seismic Amplified Forces (AISC 341)', tr: 'Sismik Artırılmış Kuvvetler (AISC 341)', ar: 'قوى الزلازل المكبرة (AISC 341)' },
    reqShearMax: { fa: 'نیروی برشی مورد نیاز (حداکثر ظرفیت تیر)', en: 'Required Shear Force (Beam Max Capacity)', tr: 'Gerekli Kesme Kuvveti (Maks. Kiriş Kapasitesi)', ar: 'قوة القص المطلوبة (أقصى سعة للجائز)' },
    reqShearManual: { fa: 'نیروی برشی مورد نیاز (ورودی کاربر)', en: 'Required Shear Force (Manual Input)', tr: 'Gerekli Kesme Kuvveti (Kullanıcı Girişi)', ar: 'قوة القص المطلوبة (إدخال يدوي)' },
    angleProtrusion: { fa: 'کنترل بیرون‌زدگی نبشی', en: 'Angle Protrusion Check', tr: 'Köşebent Çıkıntı Kontrolü', ar: 'فحص بروز الزاوية' },
    shearYieldingAngles: { fa: 'تسلیم برشی نبشی‌ها', en: 'Shear Yielding of Angles', tr: 'Köşebentlerin Kesme Akması', ar: 'خضوع القص للزوايا' },
    shearYieldingCopedWeb: { fa: 'تسلیم برشی جان تیر برش‌خورده (Coped)', en: 'Shear Yielding of Coped Beam Web', tr: 'Kesilmiş Kiriş Gövdesinin Kesme Akması', ar: 'خضوع القص لشبكة الجائز المقطوعة' },
    shearYieldingWeb: { fa: 'تسلیم برشی جان تیر', en: 'Shear Yielding of Beam Web', tr: 'Kiriş Gövdesinin Kesme Akması', ar: 'خضوع القص لشبكة الجائز' },
    localWebBending: { fa: 'خمش موضعی جان در مقطع برش‌خورده', en: 'Local Web Bending at Coped Section', tr: 'Kesilmiş Kesitte Yerel Gövde Eğilmesi', ar: 'انحناء الشبكة المحلي في المقطع المقطوع' },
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
  };
`;
loc = loc.replace('};', calcTrans + '\n};');
fs.writeFileSync('src/locales.ts', loc, 'utf8');

