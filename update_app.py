import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# 1. Fix the logo and direction
old_logo_block = """        <div className="flex items-center gap-3">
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

new_logo_block = """        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-gradient-to-br from-[#2F4F4F] to-slate-900 flex items-center justify-center shadow-md relative overflow-hidden border border-slate-800">
            {/* Modern Architectural X */}
            <svg viewBox="0 0 40 40" className="w-full h-full drop-shadow-lg">
              <defs>
                <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#caa14c" />
                  <stop offset="100%" stopColor="#e3c77d" />
                </linearGradient>
                <linearGradient id="darkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.2"/>
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0"/>
                </linearGradient>
              </defs>
              {/* Abstract 3D intersecting beams */}
              <path d="M12 6 L28 34 L32 34 L16 6 Z" fill="url(#darkGrad)" />
              <path d="M10 8 L26 36 L30 36 L14 8 Z" fill="#ffffff" fillOpacity="0.9"/>
              <path d="M28 6 L12 34 L8 34 L24 6 Z" fill="url(#goldGrad)" />
              {/* Bolts/Rivets */}
              <circle cx="20" cy="20" r="1.5" fill="#2F4F4F" />
              <circle cx="15" cy="12" r="1" fill="#2F4F4F" fillOpacity="0.5" />
              <circle cx="25" cy="28" r="1" fill="#2F4F4F" fillOpacity="0.5" />
            </svg>
          </div>
          <h1 className="text-xl font-bold tracking-tight uppercase flex items-center" dir="ltr">
            <span style={{color: '#2F4F4F'}}>X</span><span style={{color: '#caa14c'}}>vira</span>
            <span className="text-blue-400 font-normal text-xs ml-2">v3.5</span>
          </h1>
        </div>"""

content = content.replace(old_logo_block, new_logo_block)

with open('src/App.tsx', 'w') as f:
    f.write(content)
