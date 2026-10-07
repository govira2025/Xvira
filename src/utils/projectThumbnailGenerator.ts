/**
 * High-performance SVG Thumbnail Generator for Steel Connection Projects
 * Produces crisp, lightweight vector blueprints for rapid visual identification in project modals.
 */

export interface ThumbnailOptions {
  width?: number;
  height?: number;
  showCategoryLabel?: boolean;
}

/**
 * Generates an SVG string representing the steel connection geometry.
 */
export function generateConnectionThumbnailSvg(inputData: any, options: ThumbnailOptions = {}): string {
  const category = inputData?.connectionCategory || 'shear';
  const fastening = inputData?.fasteningMethod || 'bolted';
  const family = inputData?.connectionFamily || 'double_web_angle';
  const momentType = inputData?.momentConnectionType || 'BFP';
  
  const colName = inputData?.columnProfile?.name || (typeof inputData?.columnProfileId === 'string' ? inputData.columnProfileId : '');
  const beamName = inputData?.beamProfile?.name || (typeof inputData?.beamProfileId === 'string' ? inputData.beamProfileId : '');
  const boltRows = Math.min(Math.max(Number(inputData?.boltRows) || 3, 1), 6);

  const w = options.width || 180;
  const h = options.height || 120;

  // Stable pattern ID per thumbnail
  const gridId = 'grid-' + Math.random().toString(36).substring(2, 9);

  // Technical blueprint dark background & structural millimeter grid
  const bg = `
    <rect width="${w}" height="${h}" rx="8" fill="#090d16"/>
    <defs>
      <pattern id="${gridId}" width="12" height="12" patternUnits="userSpaceOnUse">
        <path d="M 12 0 L 0 0 0 12" fill="none" stroke="#1e293b" stroke-width="0.6"/>
      </pattern>
    </defs>
    <rect width="${w}" height="${h}" rx="8" fill="url(#${gridId})"/>
    <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="7.5" fill="none" stroke="#334155" stroke-width="0.8" stroke-dasharray="4,3"/>
  `;

  let content = '';

  if (category === 'base_plate') {
    // 1. BASE PLATE & PEDESTAL BLUEPRINT
    const bpWidth = 110;
    const bpLeft = 35;
    content = `
      <!-- Concrete Pedestal -->
      <rect x="25" y="86" width="130" height="26" rx="2" fill="#1e293b" stroke="#475569" stroke-width="1"/>
      <line x1="35" y1="86" x2="45" y2="112" stroke="#334155" stroke-width="0.8"/>
      <line x1="55" y1="86" x2="65" y2="112" stroke="#334155" stroke-width="0.8"/>
      <line x1="115" y1="86" x2="125" y2="112" stroke="#334155" stroke-width="0.8"/>
      <line x1="135" y1="86" x2="145" y2="112" stroke="#334155" stroke-width="0.8"/>
      
      <!-- Grout Bed Layer -->
      <rect x="${bpLeft}" y="82" width="${bpWidth}" height="4" fill="#64748b" opacity="0.6"/>

      <!-- Steel Base Plate -->
      <rect x="${bpLeft}" y="74" width="${bpWidth}" height="8" rx="1.5" fill="#10b981" stroke="#059669" stroke-width="1.2"/>
      
      <!-- Column Section (Vertical) -->
      <rect x="72" y="16" width="36" height="58" fill="#38bdf8" fill-opacity="0.25" stroke="#38bdf8" stroke-width="1.5"/>
      <!-- Column Flanges -->
      <rect x="72" y="16" width="6" height="58" fill="#38bdf8"/>
      <rect x="102" y="16" width="6" height="58" fill="#38bdf8"/>
      <!-- Column Web line -->
      <line x1="90" y1="16" x2="90" y2="74" stroke="#38bdf8" stroke-width="2.5"/>

      <!-- Stiffener Gussets -->
      <polygon points="62,74 72,46 72,74" fill="#f59e0b" fill-opacity="0.8" stroke="#d97706" stroke-width="1"/>
      <polygon points="118,74 108,46 108,74" fill="#f59e0b" fill-opacity="0.8" stroke="#d97706" stroke-width="1"/>

      <!-- Anchor Bolts & Nuts -->
      <line x1="48" y1="68" x2="48" y2="98" stroke="#f8fafc" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="44" y="69" width="8" height="4" rx="1" fill="#f8fafc" stroke="#0f172a" stroke-width="0.5"/>
      <line x1="132" y1="68" x2="132" y2="98" stroke="#f8fafc" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="128" y="69" width="8" height="4" rx="1" fill="#f8fafc" stroke="#0f172a" stroke-width="0.5"/>
    `;
  } else if (category === 'moment') {
    // 2. MOMENT CONNECTION BLUEPRINT (BFP, EndPlate, WUF-W, RBS)
    content = `
      <!-- Column Member (Left vertical) -->
      <rect x="22" y="14" width="22" height="92" rx="1" fill="#38bdf8" fill-opacity="0.2" stroke="#38bdf8" stroke-width="1.5"/>
      <rect x="22" y="14" width="5" height="92" fill="#38bdf8"/>
      <rect x="39" y="14" width="5" height="92" fill="#38bdf8"/>
      <line x1="33" y1="14" x2="33" y2="106" stroke="#38bdf8" stroke-width="2"/>

      <!-- Continuity Stiffeners inside Column -->
      <rect x="27" y="32" width="12" height="4" fill="#f59e0b"/>
      <rect x="27" y="80" width="12" height="4" fill="#f59e0b"/>

      <!-- Beam Member (Horizontal right) -->
      <rect x="48" y="34" width="115" height="48" fill="#fbbf24" fill-opacity="0.15" stroke="#fbbf24" stroke-width="1.2"/>
      <!-- Top & Bottom Flanges -->
      <rect x="48" y="34" width="115" height="5" fill="#fbbf24"/>
      <rect x="48" y="77" width="115" height="5" fill="#fbbf24"/>
      <!-- Beam Web center line -->
      <line x1="48" y1="58" x2="163" y2="58" stroke="#fbbf24" stroke-width="1" stroke-dasharray="3,2"/>

      <!-- Moment Flange Plates (BFP) or Welds -->
      <rect x="42" y="27" width="60" height="6" rx="1" fill="#10b981" stroke="#059669" stroke-width="1"/>
      <rect x="42" y="83" width="60" height="6" rx="1" fill="#10b981" stroke="#059669" stroke-width="1"/>
      
      <!-- Flange Plate Bolts -->
      <circle cx="62" cy="30" r="2.2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
      <circle cx="76" cy="30" r="2.2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
      <circle cx="90" cy="30" r="2.2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
      <circle cx="62" cy="86" r="2.2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
      <circle cx="76" cy="86" r="2.2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
      <circle cx="90" cy="86" r="2.2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>

      <!-- Web Shear Tab Plate & Bolts -->
      <rect x="46" y="44" width="18" height="28" rx="1" fill="#10b981" fill-opacity="0.85"/>
      <circle cx="55" cy="50" r="2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
      <circle cx="55" cy="58" r="2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
      <circle cx="55" cy="66" r="2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
    `;
  } else if (category === 'bracing_gusset') {
    // 3. BRACING GUSSET BLUEPRINT
    content = `
      <!-- Column (Left) -->
      <rect x="18" y="12" width="20" height="96" fill="#38bdf8" fill-opacity="0.3" stroke="#38bdf8" stroke-width="1.4"/>
      <!-- Beam (Top) -->
      <rect x="38" y="12" width="128" height="20" fill="#fbbf24" fill-opacity="0.3" stroke="#fbbf24" stroke-width="1.4"/>

      <!-- Gusset Plate (Angular) -->
      <polygon points="38,32 120,32 120,65 72,98 38,98" fill="#a855f7" fill-opacity="0.4" stroke="#a855f7" stroke-width="1.8"/>

      <!-- Diagonal Brace Member -->
      <polygon points="86,68 155,116 163,106 96,58" fill="#ec4899" fill-opacity="0.75" stroke="#db2777" stroke-width="1.2"/>

      <!-- Brace Fasteners -->
      <circle cx="102" cy="74" r="2.2" fill="#ffffff" stroke="#0f172a" stroke-width="0.6"/>
      <circle cx="114" cy="83" r="2.2" fill="#ffffff" stroke="#0f172a" stroke-width="0.6"/>
      <circle cx="126" cy="92" r="2.2" fill="#ffffff" stroke="#0f172a" stroke-width="0.6"/>

      <!-- Gusset Welds / Interface -->
      <line x1="38" y1="32" x2="120" y2="32" stroke="#06b6d4" stroke-width="2.5" stroke-dasharray="4,2"/>
      <line x1="38" y1="32" x2="38" y2="98" stroke="#06b6d4" stroke-width="2.5" stroke-dasharray="4,2"/>
    `;
  } else if (category === 'member_splice') {
    // 4. BEAM / COLUMN SPLICE BLUEPRINT
    content = `
      <!-- Left Member -->
      <rect x="18" y="32" width="68" height="54" fill="#38bdf8" fill-opacity="0.25" stroke="#38bdf8" stroke-width="1.2"/>
      <rect x="18" y="32" width="68" height="5" fill="#38bdf8"/>
      <rect x="18" y="81" width="68" height="5" fill="#38bdf8"/>

      <!-- Right Member -->
      <rect x="94" y="32" width="68" height="54" fill="#fbbf24" fill-opacity="0.25" stroke="#fbbf24" stroke-width="1.2"/>
      <rect x="94" y="32" width="68" height="5" fill="#fbbf24"/>
      <rect x="94" y="81" width="68" height="5" fill="#fbbf24"/>

      <!-- Splice Center Gap -->
      <line x1="90" y1="20" x2="90" y2="98" stroke="#f43f5e" stroke-width="1.2" stroke-dasharray="3,2"/>

      <!-- Web Splice Plate -->
      <rect x="70" y="42" width="40" height="34" rx="1.5" fill="#10b981" fill-opacity="0.85" stroke="#059669" stroke-width="1"/>
      <!-- Web Bolts -->
      <circle cx="79" cy="50" r="2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
      <circle cx="79" cy="68" r="2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
      <circle cx="101" cy="50" r="2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
      <circle cx="101" cy="68" r="2" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>

      <!-- Top & Bottom Flange Splice Plates -->
      <rect x="66" y="27" width="48" height="4.5" rx="1" fill="#10b981" stroke="#059669" stroke-width="1"/>
      <rect x="66" y="86.5" width="48" height="4.5" rx="1" fill="#10b981" stroke="#059669" stroke-width="1"/>
      <circle cx="76" cy="29.2" r="1.5" fill="#ffffff"/>
      <circle cx="104" cy="29.2" r="1.5" fill="#ffffff"/>
      <circle cx="76" cy="88.7" r="1.5" fill="#ffffff"/>
      <circle cx="104" cy="88.7" r="1.5" fill="#ffffff"/>
    `;
  } else {
    // 5. STANDARD SHEAR CONNECTION (Fin Plate, Double Angle, End Plate)
    const isWelded = fastening === 'welded';
    
    // Dynamic bolt circles calculation based on boltRows
    let boltsSvg = '';
    if (!isWelded) {
      const topBoltY = 46;
      const spacing = boltRows > 1 ? 30 / (boltRows - 1) : 0;
      for (let i = 0; i < boltRows; i++) {
        const yPos = boltRows === 1 ? 60 : topBoltY + (i * spacing);
        boltsSvg += `<circle cx="62" cy="${yPos.toFixed(1)}" r="2.2" fill="#ffffff" stroke="#0f172a" stroke-width="0.8"/>`;
      }
    }

    content = `
      <!-- Column Member (Vertical Left) -->
      <rect x="22" y="14" width="22" height="92" rx="1" fill="#38bdf8" fill-opacity="0.2" stroke="#38bdf8" stroke-width="1.5"/>
      <rect x="22" y="14" width="5" height="92" fill="#38bdf8"/>
      <rect x="39" y="14" width="5" height="92" fill="#38bdf8"/>
      <line x1="33" y1="14" x2="33" y2="106" stroke="#38bdf8" stroke-width="2"/>

      <!-- Beam Member (Horizontal Right) -->
      <rect x="52" y="30" width="112" height="60" fill="#fbbf24" fill-opacity="0.15" stroke="#fbbf24" stroke-width="1.2"/>
      <rect x="52" y="30" width="112" height="5" fill="#fbbf24"/>
      <rect x="52" y="85" width="112" height="5" fill="#fbbf24"/>
      <line x1="52" y1="60" x2="164" y2="60" stroke="#fbbf24" stroke-width="1" stroke-dasharray="3,2"/>

      <!-- Shear Connector (Cleat Angle / Shear Tab) -->
      <rect x="46" y="40" width="28" height="40" rx="1.5" fill="#10b981" fill-opacity="0.9" stroke="#059669" stroke-width="1.2"/>

      <!-- Fasteners: Bolts or Welds -->
      ${isWelded ? `
        <!-- Fillet Welds -->
        <line x1="45" y1="40" x2="45" y2="80" stroke="#06b6d4" stroke-width="3" stroke-linecap="round"/>
        <line x1="74" y1="40" x2="74" y2="80" stroke="#06b6d4" stroke-width="3" stroke-linecap="round"/>
      ` : boltsSvg}
    `;
  }

  // Category Tag badge
  const categoryLabel = category.toUpperCase().replace('_', ' ');
  const badgeColor = 
    category === 'base_plate' ? '#059669' :
    category === 'moment' ? '#d97706' :
    category === 'bracing_gusset' ? '#7c3aed' :
    category === 'member_splice' ? '#e11d48' : '#0284c7';

  const badge = `
    <g transform="translate(10, 8)">
      <rect width="56" height="14" rx="3.5" fill="${badgeColor}" fill-opacity="0.25" stroke="${badgeColor}" stroke-width="0.8"/>
      <text x="28" y="10" font-family="system-ui, -apple-system, sans-serif" font-size="7.5" font-weight="700" fill="#f8fafc" text-anchor="middle" letter-spacing="0.5">
        ${categoryLabel}
      </text>
    </g>
  `;

  // Profile text sub-label if available
  const profileLabel = (colName || beamName) 
    ? `${colName || ''}${colName && beamName ? ' / ' : ''}${beamName || ''}`
    : '';

  const profileBadge = profileLabel ? `
    <g transform="translate(10, ${h - 16})">
      <rect width="${Math.min(profileLabel.length * 6 + 12, w - 20)}" height="12" rx="3" fill="#0f172a" fill-opacity="0.85" stroke="#334155" stroke-width="0.5"/>
      <text x="6" y="8.5" font-family="monospace, monospace" font-size="6.5" font-weight="600" fill="#94a3b8">
        ${profileLabel.length > 22 ? profileLabel.substring(0, 20) + '..' : profileLabel}
      </text>
    </g>
  ` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" class="rounded-lg overflow-hidden shadow-inner">
    ${bg}
    ${content}
    ${badge}
    ${profileBadge}
  </svg>`.replace(/\s+/g, ' ').trim();
}

