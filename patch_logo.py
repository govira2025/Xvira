import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

old_logo = """        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-900 rounded-lg flex items-center justify-center shadow-inner relative overflow-hidden">
          <svg viewBox="0 0 24 24" className="w-6 h-6 text-blue-500 absolute" style={{ opacity: 0.2 }}>
            <path d="M0 0h24v24H0z" fill="none"/>
            <path d="M3 3v18h18V3H3zm16 16H5V5h14v14z" fill="currentColor"/>
          </svg>
          <svg viewBox="0 0 24 24" className="w-6 h-6 text-white z-10 drop-shadow-md">
            <path d="M6 6h12v2H6zm0 10h12v2H6z" fill="currentColor"/>
            <rect x="10" y="6" width="4" height="12" fill="currentColor"/>
            <circle cx="10" cy="10" r="1.2" fill="white"/>
            <circle cx="10" cy="14" r="1.2" fill="white"/>
            <circle cx="14" cy="10" r="1.2" fill="white"/>
            <circle cx="14" cy="14" r="1.2" fill="white"/>
          </svg>
          </div>
          <h1 className="text-xl font-bold tracking-tight uppercase flex items-center">
            <span style={{color: '#2F4F4F'}}>X</span><span style={{color: '#caa14c'}}>vira</span>
            <span className="text-blue-400 font-normal text-xs ml-2">v3.5</span>
          </h1>
        </div>"""

new_logo = """        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white shadow-sm border border-slate-200 relative overflow-hidden">
            <svg viewBox="0 0 40 40" className="w-8 h-8">
              {/* Concept 2/3: Structural X Node */}
              <path d="M 8 8 L 32 32" stroke="#2F4F4F" strokeWidth="6" strokeLinecap="square" />
              <path d="M 32 8 L 8 32" stroke="#caa14c" strokeWidth="4" strokeLinecap="square" />
              {/* Center Plate/Bolt detail */}
              <circle cx="20" cy="20" r="4" fill="#2F4F4F" />
              <circle cx="20" cy="20" r="1.5" fill="white" />
            </svg>
          </div>
          <h1 className="text-xl font-bold tracking-tight uppercase flex items-center">
            <span style={{color: '#2F4F4F'}}>X</span><span style={{color: '#caa14c'}}>vira</span>
            <span className="text-blue-400 font-normal text-xs ml-2">v3.5</span>
          </h1>
        </div>"""

content = content.replace(old_logo, new_logo)

with open('src/App.tsx', 'w') as f:
    f.write(content)
