import { Language, ConnectionCategory, ConnectionFamily, BasePlateLoadingType, BracingArrangement } from '../../types';
import { RegionalDesignCode } from '../database/ConnectionDesignCodes';

export interface CodeStandardDetail {
  codeName: string;
  codeStandardRef: string; // e.g. "AISC 360-16 Ch. J / AISC 358-16" or "EN 1993-1-8:2005"
  edition: string;
  chapterOrClause: string;
  appliedProvisions: {
    titleFa: string;
    titleEn: string;
    clause: string;
    descFa: string;
    descEn: string;
  }[];
  limitStates: {
    stateFa: string;
    stateEn: string;
    reference: string;
  }[];
  notesFa: string;
  notesEn: string;
}

export function getConnectionSpecificStandardInfo(
  designCode: RegionalDesignCode,
  category: ConnectionCategory,
  family: ConnectionFamily,
  momentType?: string,
  basePlateType?: BasePlateLoadingType,
  bracingType?: BracingArrangement,
  spliceType?: string
): CodeStandardDetail {
  const isEurocode = designCode.id === 'EC3';
  const isINBC = designCode.id === 'INBC';

  // Base Engine determines whether AISC or INBC/Eurocode
  // 1. MOMENT CONNECTIONS
  if (category === 'moment') {
    const mType = momentType || 'RBS';
    if (isEurocode) {
      return {
        codeName: 'Eurocode 3 (EN 1993-1-8)',
        codeStandardRef: 'EN 1993-1-8 §6 & EN 1998-1',
        edition: 'EN 1993-1-8:2005 + AC:2009',
        chapterOrClause: 'Section 6: Structural joints connecting H or I sections',
        appliedProvisions: [
          {
            titleFa: 'روش اجزای اتصال (Component Method)',
            titleEn: 'Component Method (Eurocode 3 Part 1-8)',
            clause: 'EN 1993-1-8 Clause 6.1 - 6.4',
            descFa: 'محاسبه مقاومت خمشی، سختی دورانی و ظرفیت چرخشی اتصال از طریق تفکیک مؤلفه‌های اساسی چشمه اتصال، ورق انتهایی، بال ستون و پیچ‌ها.',
            descEn: 'Determination of joint moment resistance, rotational stiffness, and rotation capacity by breaking the joint into basic components.'
          },
          {
            titleFa: 'الزامات لرزه‌ای شکل‌پذیری اتصال',
            titleEn: 'Seismic Ductility Requirements',
            clause: 'EN 1998-1:2004 Clause 6.5 - 6.6 (DCH/DCM)',
            descFa: 'اطمینان از تشکیل مفصل پلاستیک در مقطع تیر پیش از بروز شکست ترد در اتصال، اتصالات پیچ و جوش ستون.',
            descEn: 'Hierarchy of resistance ensuring ductile plastic hinge formation prior to non-ductile joint component failure.'
          }
        ],
        limitStates: [
          { stateFa: 'مقاومت کششی بال ستون در خمش (T-stub)', stateEn: 'Column flange in transverse bending', reference: 'EN 1993-1-8 Table 6.2' },
          { stateFa: 'مقاومت برشی چشمه اتصال ستون', stateEn: 'Column web panel in shear', reference: 'EN 1993-1-8 §6.2.6.1' },
          { stateFa: 'مقاومت کششی پیچ‌ها و ورق انتهایی', stateEn: 'Bolts & end-plate in tension (Equivalent T-stub)', reference: 'EN 1993-1-8 §6.2.6.4 & 6.2.6.5' },
          { stateFa: 'فشار بال تیر و ورق جان ستون', stateEn: 'Column web in transverse compression', reference: 'EN 1993-1-8 §6.2.6.2' }
        ],
        notesFa: 'طراحی بر اساس مفهوم Component Method آیین‌نامه EN 1993-1-8 و ضرایب ایمنی جزیی γM0=1.0 و γM2=1.25 اعمال می‌گردد.',
        notesEn: 'Evaluated under EN 1993-1-8 Component Method with Eurocode partial safety factors (γM0=1.0, γM2=1.25).'
      };
    }

    if (isINBC) {
      return {
        codeName: 'مبحث دهم مقررات ملی ساختمان (طرح و اجرای ساختمان‌های فولادی)',
        codeStandardRef: 'مبحث ۱۰ ویرایش ۱۳۹۲ / ۱۴۰۱ - فصل‌های ۱۰-۲-۹ و ۱۰-۳-۱۳',
        edition: 'INBC Part 10 (1392 / 1401 Edition)',
        chapterOrClause: 'بند ۱۰-۲-۹ (طراحی اتصالات) و ۱۰-۳-۱۳ (اتصالات گیردار پیش‌تأییدشده لرزه‌ای)',
        appliedProvisions: [
          {
            titleFa: `ضوابط اتصال گیردار پیش‌تأییدشده ${mType}`,
            titleEn: `Prequalified Moment Connection Provisions (${mType})`,
            clause: 'مبحث دهم بند ۱۰-۳-۱۳-۲ تا ۱۰-۳-۱۳-۷',
            descFa: 'کنترل ضوابط هندسی تیر و ستون، فاصله ناحیه تشکیل مفصل پلاستیک، مقاومت مورد نیاز چشمه اتصال و لنگر پلاستیک محتمل تیر (Mpr).',
            descEn: 'Prequalification geometric limits, expected plastic moment demand (Mpr), and column-beam moment ratio checks.'
          },
          {
            titleFa: 'کنترل چشمه اتصال و ورق‌های پیوستگی',
            titleEn: 'Panel Zone & Continuity Plates',
            clause: 'مبحث دهم بند ۱۰-۳-۹-۲ و ۱۰-۲-۹-۱۰',
            descFa: 'کنترل ضخامت چشمه اتصال، مقاومت برشی تسلیم و پس‌تسلیم چشمه و لزوم تعبیه ورق‌های پیوستگی در راستای بال‌های تیر.',
            descEn: 'Column web panel zone shear strength, web doubler requirements, and continuity plate sizing.'
          }
        ],
        limitStates: [
          { stateFa: 'لنگر پلاستیک محتمل تیر در بر ستون (Mpr)', stateEn: 'Probable maximum moment at column face (Mpr)', reference: 'INBC 10-3-13' },
          { stateFa: 'برش چشمه اتصال ستون (Panel Zone Shear)', stateEn: 'Panel zone shear yielding', reference: 'INBC 10-3-9-2' },
          { stateFa: 'کشش بال ستون و تسلیم موضعی (Flange Bending)', stateEn: 'Column flange local bending', reference: 'INBC 10-2-9-10' },
          { stateFa: 'کنترل لهیدگی و کمانش موضعی جان ستون', stateEn: 'Column web local yielding & crippling', reference: 'INBC 10-2-9-11' }
        ],
        notesFa: 'روابط این بخش کاملاً همخوان با مبحث دهم مقررات ملی و استاندارد ۲۸۰۰ برای قاب‌های خمشی ویژه (SMF) و متوسط (IMF) تنظیم شده‌اند.',
        notesEn: 'Fully harmonized with Iranian National Building Code Part 10 and Standard 2800 seismic provisions.'
      };
    }

    // Default: AISC 360 & AISC 358 (US, Turkey, Pakistan, Gulf, Egypt, Central Asia)
    return {
      codeName: `${designCode.codeTitle} / AISC Specification & Seismic Provisions`,
      codeStandardRef: 'AISC 360-16 Chapter J & AISC 358-16 / AISC 341-16',
      edition: 'AISC 360-16 / AISC 358-16 (Prequalified Moment Connections)',
      chapterOrClause: `AISC 358-16 Chapters 5-9 & AISC 360-16 Chapter J (${mType} Configuration)`,
      appliedProvisions: [
        {
          titleFa: `الزامات پیش‌تأییدشده اتصال لرزه‌ای (${mType})`,
          titleEn: `AISC 358-16 Prequalification Criteria (${mType})`,
          clause: mType === 'RBS' ? 'AISC 358-16 Chapter 5' : mType === 'EndPlate' ? 'AISC 358-16 Chapter 6' : mType === 'BFP' ? 'AISC 358-16 Chapter 7' : 'AISC 358-16 Chapter 8',
          descFa: 'کنترل دقیق هندسه مقطع تیر، محل تشکیل مفصل پلاستیک (Sh)، ضرایب Cpr و Ry جهت تعیین لنگر بیشینه محتمل اتصال (Mpr).',
          descEn: 'Geometric limitations for beam depth and span-to-depth ratio, hinge location (Sh), and probable peak moment Mpr = Cpr*Ry*Fy*Ze.'
        },
        {
          titleFa: 'طراحی چشمه اتصال و ورق مضاعف (Panel Zone Shear)',
          titleEn: 'Panel Zone Shear Strength & Doubler Plates',
          clause: 'AISC 360-16 Section J10.6 & AISC 341-16 Section E3.6e',
          descFa: 'کنترل مقاومت برشی چشمه اتصال ستون تحت اثر لنگرهای متوازن تیرها در بَر ستون مطابق ویرایش ۲۰۱۶.',
          descEn: 'Design shear strength of the column web panel zone considering inelastic deformation capacity and doubler plate requirements.'
        },
        {
          titleFa: 'ورق‌های پیوستگی بال ستون (Continuity Plates)',
          titleEn: 'Column Continuity Plates Criteria',
          clause: 'AISC 341-16 Section E3.6f & AISC 360-16 Sections J10.1-J10.3',
          descFa: 'کنترل تسلیم موضعی، خمش موضعی بال و چروکیدگی جان ستون جهت تعیین ضرورت و ابعاد ورق‌های پیوستگی.',
          descEn: 'Evaluation of local flange bending, web local yielding, and web crippling to establish stiffener plate necessity.'
        }
      ],
      limitStates: [
        { stateFa: 'لنگر پلاستیک محتمل در بر ستون (Muv = Mpr + Vpr·Sh)', stateEn: 'Probable maximum moment at column face', reference: 'AISC 358 Eq. 2.4-1' },
        { stateFa: 'تسلیم برشی چشمه اتصال (Panel Zone Shear Yielding)', stateEn: 'Panel zone shear strength', reference: 'AISC 360 Eq. J10-9 / J10-10' },
        { stateFa: 'خمش موضعی بال ستون (Flange Local Bending)', stateEn: 'Column flange local bending', reference: 'AISC 360 Eq. J10-1' },
        { stateFa: 'تسلیم موضعی جان ستون (Web Local Yielding)', stateEn: 'Column web local yielding', reference: 'AISC 360 Eq. J10-2' },
        { stateFa: 'چروکیدگی جان ستون (Web Local Crippling)', stateEn: 'Column web local crippling', reference: 'AISC 360 Eq. J10-4' }
      ],
      notesFa: `این اتصال بر اساس مرجع ${designCode.codeTitle} معادل ضوابط استاندارد AISC 360-16 و AISC 358-16 کنترل می‌گردد.`,
      notesEn: `Evaluated in accordance with ${designCode.codeTitle} equivalent to AISC 360-16 Chapter J and AISC 358-16 prequalification standards.`
    };
  }

  // 2. SHEAR CONNECTIONS
  if (category === 'shear') {
    const isSinglePlate = family === 'single_plate';
    const isDoubleAngle = family === 'double_angle';
    const isSeated = family === 'seated';
    const isTopSeat = family === 'top_seat_angle';

    const familyNameEn = isSinglePlate ? 'Single-Plate Shear Connection (Shear Tab)' 
      : isDoubleAngle ? 'Double Web Angle Connection' 
      : isSeated ? 'Unstiffened / Stiffened Seated Connection' 
      : isTopSeat ? 'Top & Seat Angle Connection' : 'Shear Connection';

    const familyNameFa = isSinglePlate ? 'تک‌ورق جان (ورق برشی یا زبانه)'
      : isDoubleAngle ? 'نبشی جان دوبل'
      : isSeated ? 'نشیمن صلب یا منعطف'
      : isTopSeat ? 'نبشی نشیمن و روسری' : 'اتصال برشی مفصلی';

    if (isEurocode) {
      return {
        codeName: 'Eurocode 3 (EN 1993-1-8)',
        codeStandardRef: 'EN 1993-1-8 Section 3 & Section 6',
        edition: 'EN 1993-1-8:2005 (Design of Joints)',
        chapterOrClause: `Clause 3.6 (Bolts), 3.7 (Group of fasteners), 4.5 (Welds), 6.2 (${familyNameEn})`,
        appliedProvisions: [
          {
            titleFa: `طراحی اتصالات برشی به روش اجزا (${familyNameFa})`,
            titleEn: `Component Design for Shear Joints (${familyNameEn})`,
            clause: 'EN 1993-1-8 Clause 3.6 - 3.10 & Clause 6',
            descFa: 'کنترل مقاومت برشی پیچ‌ها، مقاومت اتکایی جداره ورق و جان، مقاومت پارگی قالبی و تنش تسلیم و گسیختگی مقطع خالص.',
            descEn: 'Evaluation of bolt shear resistance (Fv,Rd), bearing resistance (Fb,Rd), block tear resistance (Veff,1,Rd), and net section tension/shear.'
          },
          {
            titleFa: 'طراحی خطوط جوش گوشه',
            titleEn: 'Fillet Weld Directional Method',
            clause: 'EN 1993-1-8 Clause 4.5.3',
            descFa: 'کنترل تنش‌های عمودی و برشی جوش با روش جهت‌دار دقیق (Directional method) و ضریب همبستگی βw.',
            descEn: 'Design using EN 1993-1-8 directional method with correlation factor βw based on steel grade.'
          }
        ],
        limitStates: [
          { stateFa: 'برش پیچ‌ها (Bolt shear resistance)', stateEn: 'Bolt shear capacity (Fv,Rd)', reference: 'EN 1993-1-8 Table 3.4' },
          { stateFa: 'اتکای پیچ در ورق و جان (Bearing resistance)', stateEn: 'Plate & web bolt bearing (Fb,Rd)', reference: 'EN 1993-1-8 Table 3.4' },
          { stateFa: 'پارگی قالبی ورق اتصال (Block tearing)', stateEn: 'Block tearing failure (Veff,Rd)', reference: 'EN 1993-1-8 Clause 3.10.2' },
          { stateFa: 'تسلیم و گسیختگی برشی ورق (Gross & Net Shear)', stateEn: 'Shear yield and rupture', reference: 'EN 1993-1-1 §6.2.6' }
        ],
        notesFa: 'طراحی اتصالات مفصلی بر اساس دستورالعمل ECCS / Eurocode 3 با کنترل دوران کافی و عدم انتقال لنگر ناخواسته انجام می‌شود.',
        notesEn: 'Designed to ensure sufficient rotational flexibility without transmitting unintended bending moments under EN 1993-1-8.'
      };
    }

    if (isINBC) {
      return {
        codeName: 'مبحث دهم مقررات ملی ساختمان (طرح و اجرای ساختمان‌های فولادی)',
        codeStandardRef: 'مبحث ۱۰ ویرایش ۱۳۹۲ / ۱۴۰۱ - فصل ۱۰-۲-۹ (طراحی اتصالات)',
        edition: 'INBC Part 10 (1392 / 1401 Edition)',
        chapterOrClause: `بند ۱۰-۲-۹-۲ تا ۱۰-۲-۹-۱۰ (${familyNameFa})`,
        appliedProvisions: [
          {
            titleFa: `ضوابط اتصال برشی ${familyNameFa}`,
            titleEn: `Provisions for ${familyNameEn}`,
            clause: 'مبحث دهم بند ۱۰-۲-۹-۲ (پیچ‌ها) و ۱۰-۲-۹-۱ (جوش‌ها)',
            descFa: 'طراحی مقاومت برشی و اتکایی پیچ‌ها، مقاومت پارگی برشی قالبی (Block Shear) ورق و جان، و گسیختگی مقطع خالص.',
            descEn: 'Design of bolt shear and bearing capacities, block shear rupture, flexural yielding and net section rupture.'
          },
          {
            titleFa: 'انعطاف‌پذیری اتصال مفصلی و گیرداری جزئی',
            titleEn: 'Rotational Flexibility & Simple Framing',
            clause: 'مبحث دهم بند ۱۰-۲-۹-۶',
            descFa: 'الزام تأمین دوران غیرالاستیک کافی در تکیه‌گاه تیر و جلوگیری از ایجاد لنگر گیرداری ناخواسته در بال ستون یا جان تیر اصلی.',
            descEn: 'Requirement of rotational ductilty ensuring the connection behaves as a true pinned support.'
          }
        ],
        limitStates: [
          { stateFa: 'برش پیچ‌ها در سطح جدایش', stateEn: 'Bolt shear capacity', reference: 'INBC 10-2-9-2-3' },
          { stateFa: 'اتکای پیچ در جداره ورق و جان تیر', stateEn: 'Bolt bearing strength', reference: 'INBC 10-2-9-2-4' },
          { stateFa: 'پارگی قالبی ورق اتصال (Block Shear Rupture)', stateEn: 'Block shear rupture', reference: 'INBC 10-2-9-7' },
          { stateFa: 'تسلیم و گسیختگی برشی مقطع ورق', stateEn: 'Plate gross yield & net rupture', reference: 'INBC 10-2-9-3' }
        ],
        notesFa: 'تمامی ضرایب کاهش مقاومت بر اساس روش مقاومت نهایی LRFD مبحث دهم اعمال گردیده‌اند.',
        notesEn: 'All strength reduction factors are based on LRFD design philosophy of Iranian National Building Code Part 10.'
      };
    }

    // Default: AISC 360 (AISC 15th / 16th Edition Manual Parts 9 & 10)
    return {
      codeName: `${designCode.codeTitle} / AISC Steel Construction Manual`,
      codeStandardRef: 'AISC 360-16 Chapter J & AISC Manual Parts 9 & 10',
      edition: 'AISC 360-16 (Specification for Structural Steel Buildings)',
      chapterOrClause: `AISC Manual Part 9 (Designing Connection Elements) & Part 10 (Design of Simple Shear Connections - ${familyNameEn})`,
      appliedProvisions: [
        {
          titleFa: `روش جامع طراحی ${familyNameFa}`,
          titleEn: `Design Procedure for ${familyNameEn}`,
          clause: isSinglePlate ? 'AISC Manual Part 10 (Conventional & Extended Configuration)' : 'AISC Manual Part 10 (All-bolted / Bolted-welded)',
          descFa: 'محاسبه خروج از مرکزیت واقعی برش (e)، مقاومت گروه پیچ با روش مرکز دوران لحظه‌ای (ICR)، و کنترل پیچش پایدار اتصال.',
          descEn: 'Incorporation of shear eccentricity (e), instantaneous center of rotation (ICR) bolt group analysis, and rotational ductility.'
        },
        {
          titleFa: 'مقاومت پارگی قالبی (Block Shear Rupture)',
          titleEn: 'Block Shear Rupture Specification',
          clause: 'AISC 360-16 Section J4.3 (Equation J4-5)',
          descFa: 'کنترل شکست همزمان در کشش روی مقطع خالص و تسلیم/گسیختگی در برش روی سطوح جانبی با ضریب یکنواختی Ubs.',
          descEn: 'Combined tension rupture on net section and shear yield/rupture with shear lag tensile stress factor Ubs = 1.0.'
        },
        {
          titleFa: 'لهیدگی و مقاومت اتکایی (Bolt Bearing & Tearout)',
          titleEn: 'Bolt Bearing and Tearout Limit States',
          clause: 'AISC 360-16 Section J3.10 (Equations J3-6a & J3-6c)',
          descFa: 'کنترل تفکیک‌شده لهیدگی اتکایی سوراخ (Bearing) و کنده شدن لبه سوراخ (Tearout) برای فواصل لبه و گام‌های متغیر.',
          descEn: 'Distinct calculation of bolt hole bearing (2.4dtFu) and tearout (1.2lc t Fu) for both interior and edge bolts.'
        }
      ],
      limitStates: [
        { stateFa: 'برش مستقیم پیچ‌ها (Bolt Shear)', stateEn: 'Bolt shear strength (φRn = φ·Fn·Ab)', reference: 'AISC 360 Eq. J3-1' },
        { stateFa: 'اتکا و پاره‌شدگی لبه سوراخ (Bearing & Tearout)', stateEn: 'Hole bearing & tearout', reference: 'AISC 360 Eq. J3-6' },
        { stateFa: 'پارگی قالبی ورق و جان تیر (Block Shear)', stateEn: 'Block shear rupture', reference: 'AISC 360 Eq. J4-5' },
        { stateFa: 'تسلیم برشی مقطع کلی ورق (Shear Yielding)', stateEn: 'Plate shear yielding', reference: 'AISC 360 Eq. J4-3' },
        { stateFa: 'گسیختگی برشی مقطع خالص (Shear Rupture)', stateEn: 'Plate shear rupture', reference: 'AISC 360 Eq. J4-4' },
        { stateFa: 'برش خط جوش (Weld Shear Strength)', stateEn: 'Fillet weld shear capacity', reference: 'AISC 360 Eq. J2-4' }
      ],
      notesFa: `اتصال مطابق جداول و دستورالعمل‌های رسمی هندبوک AISC ویرایش ۱۵ و ۱۶ (${designCode.codeTitle}) بررسی گردیده است.`,
      notesEn: `Designed in full conformance with AISC 360-16 Chapter J and AISC Steel Construction Manual Part 10 procedures.`
    };
  }

  // 3. BASE PLATES
  if (category === 'base_plate') {
    if (isEurocode) {
      return {
        codeName: 'Eurocode 3 (EN 1993-1-8)',
        codeStandardRef: 'EN 1993-1-8 Clause 6.2.8 & EN 1992-1-1',
        edition: 'EN 1993-1-8:2005 (Column Bases)',
        chapterOrClause: 'Clause 6.2.8: Column bases & Clause 6.2.6.9 (Concrete in compression)',
        appliedProvisions: [
          {
            titleFa: 'روش سطح معادل فشاری بتن (Flexible Base Plate Equivalent Rigid Area)',
            titleEn: 'Equivalent Rigid Plate Area & Concrete Bearing',
            clause: 'EN 1993-1-8 Clause 6.2.5 & 6.2.8.2',
            descFa: 'تعیین عرض مؤثر باربری (c) در اطراف مقطع ستون بر پایه مقاومت خمشی ورق کف ستون و مقاومت اتکایی بتن fjd.',
            descEn: 'Cantilever projection length c = t * sqrt(fy / (3 * fjd * γM0)) determining the equivalent rigid bearing zone.'
          },
          {
            titleFa: 'طراحی مهارهای فولادی و اصطکاک برش',
            titleEn: 'Anchor Bolts and Shear Transfer',
            clause: 'EN 1993-1-8 Clause 6.2.2 & CEN/TS 1992-4',
            descFa: 'انتقال برش از طریق اصطکاک تکیه‌گاهی (Cfd·NEd)، مقاومت برشی مهارهای اتصال یا تعبیه کلید برشی (Shear Lug).',
            descEn: 'Shear resistance by base plate friction, anchor bolt shear bending, and embedded shear key stubs.'
          }
        ],
        limitStates: [
          { stateFa: 'فشار اتکایی بتن و گروت (Concrete bearing fjd)', stateEn: 'Concrete & grout bearing resistance', reference: 'EN 1993-1-8 §6.2.5' },
          { stateFa: 'خمش الاستوپلاستیک ورق کف ستون', stateEn: 'Base plate bending resistance', reference: 'EN 1993-1-8 §6.2.8.2' },
          { stateFa: 'کشش میله مهارها (Anchor bolt tension)', stateEn: 'Anchor bolt tensile yielding', reference: 'EN 1993-1-8 §6.2.6.12' },
          { stateFa: 'برش و اصطکاک سطح تماس', stateEn: 'Frictional and shear key resistance', reference: 'EN 1993-1-8 §6.2.2' }
        ],
        notesFa: 'مقاومت اتکایی بتن بر مبنای طراحی اتکای موضعی EN 1992-1-1 همراه با ملات گروت پرمقاومت کنترل می‌شود.',
        notesEn: 'Concrete design bearing strength fjd evaluated using EN 1992-1-1 confinement and grout bedding parameters.'
      };
    }

    if (isINBC) {
      return {
        codeName: 'مبحث دهم مقررات ملی ساختمان (طرح و اجرای ساختمان‌های فولادی)',
        codeStandardRef: 'مبحث ۱۰ ویرایش ۱۳۹۲ / ۱۴۰۱ - بند ۱۰-۲-۹-۱۴ (صفحات زیر ستون)',
        edition: 'INBC Part 10 (1392 / 1401 Edition)',
        chapterOrClause: 'بند ۱۰-۲-۹-۱۴ (صفحات زیر ستون و مهارها)',
        appliedProvisions: [
          {
            titleFa: 'طراحی ضخامت صفحه زیر ستون در خمش',
            titleEn: 'Base Plate Thickness for Flexural Yielding',
            clause: 'مبحث دهم بند ۱۰-۲-۹-۱۴-۱ و راهنمای طرح اتصالات',
            descFa: 'محاسبه لنگر در مقاطع بحرانی (کنسول‌های m و n و n-prime) و تعیین حداقل ضخامت ورق زیر ستون.',
            descEn: 'Evaluation of cantilever moment arms (m, n, and λn\') under bearing pressures and uplift tensions.'
          },
          {
            titleFa: 'اتکای بتن فونداسیون و میله مهارها',
            titleEn: 'Concrete Bearing Capacity & Anchor Bolts',
            clause: 'مبحث دهم بند ۱۰-۲-۹-۱۴-۲ و مبحث نهم مقررات ملی',
            descFa: 'کنترل تنش اتکایی مجاز بتن فونداسیون (Pp = 0.85·fc·A1·√(A2/A1)) و مقاومت کششی و برشی بولت‌های مهاری.',
            descEn: 'Factored concrete bearing capacity under footing confinement and anchor bolt tension/shear interactions.'
          }
        ],
        limitStates: [
          { stateFa: 'اتکای بتن فونداسیون (Concrete Bearing)', stateEn: 'Concrete bearing capacity (φPp)', reference: 'INBC 10-2-9-14-2' },
          { stateFa: 'خمش مقاطع بحرانی ورق کف‌ستون', stateEn: 'Base plate bending yielding', reference: 'INBC 10-2-9-14-1' },
          { stateFa: 'کشش میله‌مهارها در پای‌ستون گیردار', stateEn: 'Anchor bolt tensile capacity', reference: 'INBC 10-2-9-2' },
          { stateFa: 'برش پایه و برش‌گیر زیر صفحه ستون', stateEn: 'Shear lug & friction resistance', reference: 'INBC 10-2-9-14-3' }
        ],
        notesFa: 'کنترل‌های طراحی منطبق بر راهنمای طراحی شماره ۱ مبحث دهم و نشریه ۵۵ تدوین شده است.',
        notesEn: 'Compliant with INBC Part 10 base plate provisions and related technical guidelines.'
      };
    }

    // Default AISC Design Guide 1 (2nd Edition) & AISC 360-16
    return {
      codeName: `${designCode.codeTitle} / AISC Design Guide 1`,
      codeStandardRef: 'AISC Design Guide 1 (2nd Ed) & AISC 360-16 Section J8',
      edition: 'AISC 360-16 Specification & AISC Steel Design Guide 1 (Base Plate and Anchor Rod Design)',
      chapterOrClause: 'AISC 360-16 Section J8 (Bearing Strength) & Design Guide 1 (Axial, Small & Large Moment Analysis)',
      appliedProvisions: [
        {
          titleFa: 'روش تحلیلی کانتور بحرانی (AISC DG1 Critical Sections)',
          titleEn: 'Critical Cantilever Dimensioning (m, n, λn\')',
          clause: 'AISC Design Guide 1 Chapter 3 & 4',
          descFa: 'محاسبه بازوهای کنسولی m و n در راستای بال و جان ستون و فاصله بحرانی n-prime برای مقاطع لوله‌ای، قوطی و I شکل.',
          descEn: 'Formulation of cantilever dimensions m, n, and λn\' providing rigorous base plate required thickness tp.'
        },
        {
          titleFa: 'مقاومت اتکایی بتن و اثر محصورشدگی فونداسیون',
          titleEn: 'Concrete Bearing Strength & Confinement Ratio',
          clause: 'AISC 360-16 Section J8 (Equation J8-2)',
          descFa: 'محاسبه مقاومت اتکایی بتن با ضریب افزایش هندسی √(A2/A1) تا حداکثر سقف مجاز ۲ برابر مقاومت اسمی.',
          descEn: 'Design bearing strength Pp = 0.85·f\'c·A1·sqrt(A2/A1) <= 1.7·f\'c·A1 per AISC 360-16 Eq. J8-2.'
        },
        {
          titleFa: 'تحلیل ورق در حضور لنگر خمشی بزرگ (Large Eccentricity / Uplift)',
          titleEn: 'Large Moment Base Plate / Anchor Rod Tension',
          clause: 'AISC Design Guide 1 Section 4.2',
          descFa: 'تحلیل الاستوپلاستیک تعادل نیروهای فشاری بتن و کشش آرماتورهای مهاری (Tension rod strain equilibrium).',
          descEn: 'Triangular pressure distribution analysis combined with anchor rod tension demand Tu.'
        }
      ],
      limitStates: [
        { stateFa: 'اتکای بتن فونداسیون (Concrete Bearing Limit)', stateEn: 'Concrete bearing capacity (φc·Pp)', reference: 'AISC 360 Eq. J8-2' },
        { stateFa: 'خمش الاستوپلاستیک ضخامت ورق (Base Plate Bending)', stateEn: 'Base plate required thickness tp', reference: 'AISC DG1 Eq. 3.3.13' },
        { stateFa: 'کشش میله مهارها (Anchor Rod Tension Yielding)', stateEn: 'Anchor rod tensile yield strength', reference: 'AISC 360 Eq. J3-1' },
        { stateFa: 'انتقال برش با اصطکاک و کلید برشی (Shear Lug Bearing)', stateEn: 'Shear lug bearing & anchor shear', reference: 'AISC DG1 Chapter 5' }
      ],
      notesFa: `این اتصال زیر ستون بر مبنای استاندارد جهانی ${designCode.codeTitle} و راهنمای تخصصی AISC Design Guide 1 طراحی شده است.`,
      notesEn: `Designed in complete conformance with AISC Design Guide 1 (2nd Edition) and AISC 360-16 Chapter J8.`
    };
  }

  // 4. BRACING & MEMBER SPLICE
  return {
    codeName: `${designCode.codeTitle} / AISC 360-16 Specifications`,
    codeStandardRef: isEurocode ? 'EN 1993-1-8 Section 3 & 6' : isINBC ? 'مبحث دهم بند ۱۰-۲-۹' : 'AISC 360-16 Chapter J & AISC Manual Part 13/14',
    edition: isEurocode ? 'EN 1993-1-8:2005' : isINBC ? 'INBC 10 (1392 / 1401)' : 'AISC 360-16 Specification',
    chapterOrClause: category === 'bracing_gusset' ? 'Bracing Connections & Gusset Plates (Uniform Force Method)' : 'Member Splices (Bolted & Welded Detailing)',
    appliedProvisions: [
      {
        titleFa: category === 'bracing_gusset' ? 'روش نیروهای یکنواخت (Uniform Force Method - UFM)' : 'طراحی وصله‌های پیچی و جوشی اعضا',
        titleEn: category === 'bracing_gusset' ? 'Uniform Force Method (UFM)' : 'Member Splice Design (Flange & Web Splice Plates)',
        clause: category === 'bracing_gusset' ? 'AISC Manual Part 13 (Bracing Connections)' : 'AISC Manual Part 14 & AISC 360-16 J4',
        descFa: category === 'bracing_gusset' ? 'توزیع نیروهای محوری بادبند بین ورق گاست، تیر و ستون بدون ایجاد لنگر ثانویه در خطوط اتصال.' : 'انتقال یکپارچه لنگر خمشی، نیروی محوری و برش از طریق ورق‌های جان و بال تیر یا ستون.',
        descEn: category === 'bracing_gusset' ? 'Statistically admissible distribution of brace axial loads to gusset, beam, and column without secondary moments.' : 'Full-strength force and moment transfer through web and flange splice cover plates.'
      },
      {
        titleFa: 'کنترل كمانش و پایداری ورق گاست (Whitmore Section & Thornton Buckling)',
        titleEn: 'Whitmore Effective Width & Plate Buckling',
        clause: 'AISC 360-16 J4 & Thornton Formulation',
        descFa: 'محاسبه عرض مؤثر ویتمور با زاویه ۳۰ درجه و کنترل کمانش الاستیک/غیرالاستیک ورق گاست در فشار.',
        descEn: 'Whitmore 30-degree effective section width and Thornton elastic/inelastic column buckling check of the unsupported gusset edge.'
      }
    ],
    limitStates: [
      { stateFa: 'تسلیم کششی مقطع ویتمور ورق گاست', stateEn: 'Whitmore section tensile yielding', reference: 'AISC 360 Eq. J4-1' },
      { stateFa: 'کمانش فشاری ورق گاست (Thornton Buckling)', stateEn: 'Gusset compression buckling', reference: 'AISC 360 Chapter E' },
      { stateFa: 'پارگی قالبی گروه پیچ‌های مهاربند', stateEn: 'Block shear rupture', reference: 'AISC 360 Eq. J4-5' },
      { stateFa: 'برش و کشش خطوط جوش گاست به ستون و تیر', stateEn: 'Gusset weld boundary capacity', reference: 'AISC 360 Eq. J2-4' }
    ],
    notesFa: `اتصال مطابق اصول آیین‌نامه‌ای ${designCode.codeTitle} به دقت مدلسازی و کنترل گردیده است.`,
    notesEn: `Designed in rigorous conformance with ${designCode.codeTitle} boundary connection specifications.`
  };
}
