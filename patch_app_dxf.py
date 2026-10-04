import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Add import for generateDXF
if "import { generateDXF }" not in content:
    content = content.replace("import { calculateConnection } from './calculator';", "import { calculateConnection } from './calculator';\nimport { generateDXF } from './dxfExport';")

# Add download function
download_func = """
  const handleDownloadDXF = () => {
    if (!results) return;
    try {
        const dxfString = generateDXF(calcInput, results);
        const blob = new Blob([dxfString], { type: 'application/dxf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `connection_detail_${Date.now()}.dxf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (e) {
        console.error("DXF Generation Error:", e);
        alert("Failed to generate DXF");
    }
  };
"""

if "handleDownloadDXF" not in content:
    content = content.replace("const handleAutoDesign = () => {", download_func + "\n  const handleAutoDesign = () => {")


# Add DXF button next to PDF button
dxf_btn = """
                  <button onClick={handleDownloadDXF} className={`${getPrimaryBadgeClasses(themeColor)} px-3 py-1.5 rounded-md text-xs font-bold uppercase flex items-center gap-2 transition-colors`}>
                    <Download className="w-3.5 h-3.5" /> DXF (CAD)
                  </button>
"""

content = re.sub(
    r'<button onClick=\{generatePDF\} className=\{`\$\{getPrimaryBadgeClasses\(themeColor\)\} px-3 py-1\.5 rounded-md text-xs font-bold uppercase flex items-center gap-2 transition-colors`\}>\s*<Download className="w-3\.5 h-3\.5" /> PDF\s*</button>',
    '<button onClick={generatePDF} className={`${getPrimaryBadgeClasses(themeColor)} px-3 py-1.5 rounded-md text-xs font-bold uppercase flex items-center gap-2 transition-colors`}>\n                    <Download className="w-3.5 h-3.5" /> PDF\n                  </button>\n' + dxf_btn,
    content
)

with open('src/App.tsx', 'w') as f:
    f.write(content)

