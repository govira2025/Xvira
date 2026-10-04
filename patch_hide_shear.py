import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Hide angle/plate selection
content = content.replace("<div>\n                <label className={labelClass}>\n                  {connectionFamily === 'double_angle' ? t('angleSection', lang) : t('plateSection', lang)}\n                </label>", "{connectionCategory === 'shear' && (\n              <div>\n                <label className={labelClass}>\n                  {connectionFamily === 'double_angle' ? t('angleSection', lang) : t('plateSection', lang)}\n                </label>")

content = content.replace("                </select>\n              </div>\n\n              <div>\n                <label className={labelClass}>{t('materialStandard', lang)}</label>", "                </select>\n              </div>\n              )}\n\n              <div>\n                <label className={labelClass}>{t('materialStandard', lang)}</label>")


# Hide bolts/welds
content = content.replace("              <div>\n                <label className={labelClass}>\n                  {fasteningMethod === 'bolted' ? t('bolts', lang) : t('welds', lang)}\n                </label>", "              {connectionCategory === 'shear' && (\n              <div>\n                <label className={labelClass}>\n                  {fasteningMethod === 'bolted' ? t('bolts', lang) : t('welds', lang)}\n                </label>")


content = content.replace("                  )}\n                </div>\n              </div>\n\n            </div>\n          </div>\n        </aside>", "                  )}\n                </div>\n              </div>\n              )}\n\n            </div>\n          </div>\n        </aside>")


with open('src/App.tsx', 'w') as f:
    f.write(content)

