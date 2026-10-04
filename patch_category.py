import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

toggle_code = """
              <div>
                <label className={labelClass}>Design Category</label>
                <div className="grid grid-cols-2 gap-1 mb-2">
                  <button 
                    onClick={() => setConnectionCategory('shear')}
                    className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, connectionCategory === 'shear')}`}
                  >
                    Shear
                  </button>
                  <button 
                    onClick={() => setConnectionCategory('moment')}
                    className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, connectionCategory === 'moment')}`}
                  >
                    Moment
                  </button>
                </div>
              </div>
"""

content = content.replace("              <div>\n                <label className={labelClass}>{t('connectionSupport', lang)}</label>", toggle_code + "\n              <div>\n                <label className={labelClass}>{t('connectionSupport', lang)}</label>")

with open('src/App.tsx', 'w') as f:
    f.write(content)
