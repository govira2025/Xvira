import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# I will replace `{connectionCategory === 'shear' && (` at 757 with `{connectionCategory === 'shear' && (<>`
content = content.replace("              {connectionCategory === 'shear' && (\n              <div>\n                <label className={labelClass}>\n                  {connectionFamily === 'double_angle' ? t('angleSection', lang) : t('plateSection', lang)}\n                </label>", "              {connectionCategory === 'shear' && (<>\n              <div>\n                <label className={labelClass}>\n                  {connectionFamily === 'double_angle' ? t('angleSection', lang) : t('plateSection', lang)}\n                </label>")


# Then find the end of the bolts/welds block around 895
content = content.replace("                  </div>\n                </>\n              )}\n              </div>\n              )}\n            </div>\n          </div>\n        </aside>", "                  </div>\n                </>\n              )}\n              </>\n              )}\n            </div>\n          </div>\n        </aside>")


# And in `fix_syntax.py`, I did this:
content = content.replace("""              {connectionCategory === 'shear' && (
              <div>
                <label className={labelClass}>
                  {fasteningMethod === 'bolted' ? t('bolts', lang) : t('welds', lang)}
                </label>
                {fasteningMethod === 'bolted' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">""", """              <div>
                <label className={labelClass}>
                  {fasteningMethod === 'bolted' ? t('bolts', lang) : t('welds', lang)}
                </label>
                {fasteningMethod === 'bolted' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">""")

with open('src/App.tsx', 'w') as f:
    f.write(content)
