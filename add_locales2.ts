import fs from 'fs';

let content = fs.readFileSync('src/locales.ts', 'utf8');

const newTranslations = `
    signIn: { fa: 'ورود', en: 'Sign In', tr: 'Giriş Yap', ar: 'تسجيل الدخول' },
    designCategory: { fa: 'دسته‌بندی طراحی', en: 'Design Category', tr: 'Tasarım Kategorisi', ar: 'فئة التصميم' },
    designSummary: { fa: 'خلاصه طراحی', en: 'Design Summary', tr: 'Tasarım Özeti', ar: 'ملخص التصميم' },
    load: { fa: 'بارگذاری', en: 'Load', tr: 'Yükle', ar: 'تحميل' },
`;

content = content.replace('};', newTranslations + '  };');
fs.writeFileSync('src/locales.ts', content);
