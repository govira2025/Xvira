import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

loads_block = """
                   <tr className="border-b border-slate-200">
                     <td className="py-1.5 text-slate-500">{t('shearForce', lang)}</td>
                     <td className="py-1.5 font-mono text-right font-medium">{shearForce} kN</td>
                   </tr>
                   {connectionCategory === 'moment' && (
                   <tr className="border-b border-slate-200">
                     <td className="py-1.5 text-slate-500">Moment (M_u)</td>
                     <td className="py-1.5 font-mono text-right font-medium">{momentForce} kN.m</td>
                   </tr>
                   )}
"""

content = re.sub(
    r'<tr className="border-b border-slate-200">\s*<td className="py-1\.5 text-slate-500">\{t\(\'shearForce\', lang\)\}<\/td>\s*<td className="py-1\.5 font-mono text-right font-medium">\{shearForce\} kN<\/td>\s*<\/tr>',
    loads_block.strip(),
    content
)

with open('src/App.tsx', 'w') as f:
    f.write(content)
