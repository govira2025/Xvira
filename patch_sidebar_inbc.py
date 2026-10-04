import re

with open('src/components/Sidebar.tsx', 'r') as f:
    content = f.read()

# Add designCode to useAppStore destructing
if "designCode, setDesignCode" not in content:
    content = content.replace("designMethod, setDesignMethod", "designCode, setDesignCode, designMethod, setDesignMethod")

# Add the UI toggle in the General Settings accordion
toggle_ui = """
        <div>
          <label className={labelClass}>{lang === 'fa' || lang === 'ar' ? 'آیین‌نامه طراحی' : 'Design Code'}</label>
          <div className="grid grid-cols-2 gap-1 mb-2">
            <button onClick={() => setDesignCode('AISC')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, designCode === 'AISC')}`}>AISC 360</button>
            <button onClick={() => setDesignCode('INBC')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, designCode === 'INBC')}`}>INBC (مبحث 10)</button>
          </div>
        </div>
"""

# Insert before designMethod
if "setDesignCode('AISC')" not in content:
    content = content.replace("<div>\n          <label className={labelClass}>{t('designMethod', lang)}</label>", toggle_ui + "        <div>\n          <label className={labelClass}>{t('designMethod', lang)}</label>")

# We also need to filter materials if INBC is selected.
# Actually, just showing them all is fine, or we can sort/filter. Let's just leave them as they are in the list.

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(content)

