import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

dxf_btn = """            </button>
            <button 
              onClick={handleDownloadDXF}
              className="px-4 py-2 text-sm font-medium transition-colors bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-2 border-l border-slate-300"
            >
              <Download className="w-4 h-4" /> DXF
            </button>
          </div>"""

content = content.replace("            </button>\n          </div>", dxf_btn)

# Ensure lucide-react Download is imported
if "Download" not in content[:1000]:
    content = content.replace("import { Settings, Save, FolderOpen, AlertCircle, CheckCircle2, ChevronRight, Calculator, Sliders, LayoutTemplate, Zap, FileJson, X, Palette", "import { Settings, Save, FolderOpen, AlertCircle, CheckCircle2, ChevronRight, Calculator, Sliders, LayoutTemplate, Zap, FileJson, X, Palette, Download")

with open('src/App.tsx', 'w') as f:
    f.write(content)
