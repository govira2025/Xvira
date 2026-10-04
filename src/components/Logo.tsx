import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
}

export const XviraLogo: React.FC<LogoProps> = ({ className = 'w-10 h-10', showText = false }) => {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox={showText ? "0 0 800 600" : "200 40 400 380"} 
        className="w-full h-full object-contain filter drop-shadow-md"
      >
        <defs>
          <linearGradient id="steelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D3D3D3" />
            <stop offset="50%" stopColor="#A9A9A9" />
            <stop offset="100%" stopColor="#707070" />
          </linearGradient>
          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F4E2A6" />
            <stop offset="50%" stopColor="#d6b659" />
            <stop offset="100%" stopColor="#A68832" />
          </linearGradient>
          <filter id="shadow3D" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="4" dy="8" stdDeviation="5" floodColor="#000000" floodOpacity="0.3"/>
          </filter>
          <filter id="textShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#000000" floodOpacity="0.2"/>
          </filter>
        </defs>

        <g transform="translate(400, 230)" filter="url(#shadow3D)">
          <g transform="rotate(45)">
            <rect x="-130" y="-25" width="260" height="50" fill="url(#steelGrad)" stroke="#555555" strokeWidth="2"/>
            <rect x="-140" y="-45" width="20" height="90" fill="url(#steelGrad)" stroke="#555555" strokeWidth="2"/>
            <rect x="120" y="-45" width="20" height="90" fill="url(#steelGrad)" stroke="#555555" strokeWidth="2"/>
          </g>
          <g transform="rotate(-45)">
            <rect x="-130" y="-25" width="260" height="50" fill="url(#steelGrad)" stroke="#555555" strokeWidth="2"/>
            <rect x="-140" y="-45" width="20" height="90" fill="url(#steelGrad)" stroke="#555555" strokeWidth="2"/>
            <rect x="120" y="-45" width="20" height="90" fill="url(#steelGrad)" stroke="#555555" strokeWidth="2"/>
          </g>

          <rect x="-55" y="-55" width="110" height="110" rx="8" fill="url(#goldGrad)" stroke="#8C7326" strokeWidth="3"/>

          <g fill="#222222">
            <circle cx="-30" cy="-30" r="6"/><circle cx="0" cy="-30" r="6"/><circle cx="30" cy="-30" r="6"/>
            <circle cx="-30" cy="0" r="6"/><circle cx="0" cy="0" r="6"/><circle cx="30" cy="0" r="6"/>
            <circle cx="-30" cy="30" r="6"/><circle cx="0" cy="30" r="6"/><circle cx="30" cy="30" r="6"/>
          </g>
        </g>

        {showText && (
          <text x="400" y="480" fontFamily="system-ui, -apple-system, sans-serif" fontSize="110" fontWeight="900" textAnchor="middle" filter="url(#textShadow)">
            <tspan fill="url(#steelGrad)">X</tspan><tspan fill="url(#goldGrad)">vira</tspan>
          </text>
        )}
      </svg>
    </div>
  );
};

export const FullXviraSVG: React.FC<{ className?: string }> = ({ className = 'w-full h-auto' }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 800 600" 
    width="100%" 
    height="100%"
    className={className}
  >
    <defs>
      <linearGradient id="fullSteelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#D3D3D3" />
        <stop offset="50%" stopColor="#A9A9A9" />
        <stop offset="100%" stopColor="#707070" />
      </linearGradient>
      <linearGradient id="fullGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F4E2A6" />
        <stop offset="50%" stopColor="#d6b659" />
        <stop offset="100%" stopColor="#A68832" />
      </linearGradient>
      <filter id="fullShadow3D" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="4" dy="8" stdDeviation="5" floodColor="#000000" floodOpacity="0.3"/>
      </filter>
      <filter id="fullTextShadow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#000000" floodOpacity="0.2"/>
      </filter>
    </defs>

    <g transform="translate(400, 230)" filter="url(#fullShadow3D)">
      <g transform="rotate(45)">
        <rect x="-130" y="-25" width="260" height="50" fill="url(#fullSteelGrad)" stroke="#555555" strokeWidth="2"/>
        <rect x="-140" y="-45" width="20" height="90" fill="url(#fullSteelGrad)" stroke="#555555" strokeWidth="2"/>
        <rect x="120" y="-45" width="20" height="90" fill="url(#fullSteelGrad)" stroke="#555555" strokeWidth="2"/>
      </g>
      <g transform="rotate(-45)">
        <rect x="-130" y="-25" width="260" height="50" fill="url(#fullSteelGrad)" stroke="#555555" strokeWidth="2"/>
        <rect x="-140" y="-45" width="20" height="90" fill="url(#fullSteelGrad)" stroke="#555555" strokeWidth="2"/>
        <rect x="120" y="-45" width="20" height="90" fill="url(#fullSteelGrad)" stroke="#555555" strokeWidth="2"/>
      </g>

      <rect x="-55" y="-55" width="110" height="110" rx="8" fill="url(#fullGoldGrad)" stroke="#8C7326" strokeWidth="3"/>

      <g fill="#222222">
        <circle cx="-30" cy="-30" r="6"/><circle cx="0" cy="-30" r="6"/><circle cx="30" cy="-30" r="6"/>
        <circle cx="-30" cy="0" r="6"/><circle cx="0" cy="0" r="6"/><circle cx="30" cy="0" r="6"/>
        <circle cx="-30" cy="30" r="6"/><circle cx="0" cy="30" r="6"/><circle cx="30" cy="30" r="6"/>
      </g>
    </g>

    <text x="400" y="480" fontFamily="system-ui, -apple-system, sans-serif" fontSize="110" fontWeight="900" textAnchor="middle" filter="url(#fullTextShadow)">
      <tspan fill="url(#fullSteelGrad)">X</tspan><tspan fill="url(#fullGoldGrad)">vira</tspan>
    </text>
  </svg>
);

export const Logo = XviraLogo;
export default XviraLogo;
