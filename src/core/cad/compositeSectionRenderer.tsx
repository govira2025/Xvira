/**
 * AZUvira PRO - Parametric Drawing Component for Composite and Built-up Steel Sections
 * 
 * Renders high-fidelity engineering vector graphics for:
 * - 2D CAD canvas
 * - Base plate plans
 * - PDF calculation reports
 * - Interactive profile inspector
 */

import React from 'react';
import { Profile, CompositeSectionConfig } from '../../types';
import {
  calculateCompositeSectionGeometry,
  detectSectionArchetype,
  CompositeSectionResult,
} from './compositeSectionGeometry';

export {
  calculateCompositeSectionGeometry,
  detectSectionArchetype,
  type CompositeSectionResult,
};

export interface CompositeSectionRendererProps {
  profile: Profile;
  config?: CompositeSectionConfig;
  cx?: number;
  cy?: number;
  scale?: number;
  color?: string;
  stroke?: string;
  plateColor?: string;
  plateStroke?: string;
  showCenterlines?: boolean;
  showDimensions?: boolean;
  showWelds?: boolean;
  className?: string;
}

export const CompositeSectionRenderer: React.FC<CompositeSectionRendererProps> = ({
  profile,
  config,
  cx = 0,
  cy = 0,
  scale = 1.0,
  color = '#3b82f6',
  stroke = '#1d4ed8',
  plateColor = '#0284c7',
  plateStroke = '#0369a1',
  showCenterlines = true,
  showDimensions = false,
  showWelds = true,
  className = '',
}) => {
  const geom = React.useMemo(() => {
    return calculateCompositeSectionGeometry({
      profile,
      config,
      cx,
      cy,
      scale,
      includeCenterlines: showCenterlines,
      includeDimensions: showDimensions,
    });
  }, [profile, config, cx, cy, scale, showCenterlines, showDimensions]);

  return (
    <g className={`composite-section-render ${className}`} id={`comp-sec-${profile.id}`}>
      {/* 1. Base Profiles (I-beams or Hollow box) */}
      <g id="profiles-layer">
        {geom.profiles.map((p) => (
          <path
            key={p.id}
            d={p.svgPath}
            fill={color}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
            fillRule="evenodd"
          >
            <title>{p.name}</title>
          </path>
        ))}
      </g>

      {/* 2. Cover Plates (ورق‌های تقویتی سراسری بال) */}
      {geom.coverPlates.length > 0 && (
        <g id="cover-plates-layer">
          {geom.coverPlates.map((cp) => (
            <g key={cp.id}>
              <rect
                x={cp.x}
                y={cp.y}
                width={cp.width}
                height={cp.height}
                fill={plateColor}
                stroke={plateStroke}
                strokeWidth="1.8"
                rx="1"
              />
              <title>{cp.label}</title>
            </g>
          ))}
        </g>
      )}

      {/* 3. Batten Plates (تسمه‌های قید / تسمه وصل‌کننده در مقاطع با فاصله) */}
      {geom.battenPlates.length > 0 && (
        <g id="batten-plates-layer">
          {geom.battenPlates.map((bp) => (
            <g key={bp.id}>
              <rect
                x={bp.x}
                y={bp.y}
                width={bp.width}
                height={bp.height}
                fill="#f59e0b"
                stroke="#d97706"
                strokeWidth="1.5"
                opacity={0.85}
              />
              <title>{bp.label}</title>
            </g>
          ))}
        </g>
      )}

      {/* 4. Longitudinal Welds (خطوط جوش طولی ورق تقویتی به بال‌ها) */}
      {showWelds && geom.welds.length > 0 && (
        <g id="welds-layer">
          {geom.welds.map((w) => (
            <g key={w.id}>
              <line
                x1={w.x1}
                y1={w.y1}
                x2={w.x2}
                y2={w.y2}
                stroke="#ef4444"
                strokeWidth="2.8"
                strokeDasharray="5,3"
                strokeLinecap="round"
              />
              {/* Fillet symbol triangle */}
              <polygon
                points={`${(w.x1 + w.x2) / 2},${w.y1} ${(w.x1 + w.x2) / 2 + 5},${w.y1 - 5} ${(w.x1 + w.x2) / 2 - 5},${w.y1 - 5}`}
                fill="#ef4444"
              />
            </g>
          ))}
        </g>
      )}

      {/* 5. Centerlines (آکس‌ها و خطوط تقارن) */}
      {showCenterlines && geom.centerlines.length > 0 && (
        <g id="centerlines-layer" stroke="#dc2626" strokeWidth="1" strokeDasharray="8,3,2,3">
          {geom.centerlines.map((cl, idx) => (
            <line
              key={`cl-${idx}`}
              x1={cl.x1}
              y1={cl.y1}
              x2={cl.x2}
              y2={cl.y2}
              opacity={cl.type === 'element' ? 0.7 : 0.9}
            />
          ))}
        </g>
      )}

      {/* 6. CAD Dimensions */}
      {showDimensions && geom.dimensions.length > 0 && (
        <g id="dimensions-layer">
          {geom.dimensions.map((dim) => (
            <g key={dim.id}>
              {/* Auxiliary extension lines */}
              <line
                x1={dim.x1}
                y1={dim.y1}
                x2={dim.dimX1}
                y2={dim.dimY1}
                stroke="#64748b"
                strokeWidth="1"
                strokeDasharray="2,2"
              />
              <line
                x1={dim.x2}
                y1={dim.y2}
                x2={dim.dimX2}
                y2={dim.dimY2}
                stroke="#64748b"
                strokeWidth="1"
                strokeDasharray="2,2"
              />
              {/* Main dimension line */}
              <line
                x1={dim.dimX1}
                y1={dim.dimY1}
                x2={dim.dimX2}
                y2={dim.dimY2}
                stroke="#0f172a"
                strokeWidth="1.2"
              />
              {/* Architectural ticks */}
              <line
                x1={dim.dimX1 - 3}
                y1={dim.dimY1 - 3}
                x2={dim.dimX1 + 3}
                y2={dim.dimY1 + 3}
                stroke="#0f172a"
                strokeWidth="1.5"
              />
              <line
                x1={dim.dimX2 - 3}
                y1={dim.dimY2 - 3}
                x2={dim.dimX2 + 3}
                y2={dim.dimY2 + 3}
                stroke="#0f172a"
                strokeWidth="1.5"
              />
              {/* Text label */}
              <text
                x={(dim.dimX1 + dim.dimX2) / 2}
                y={(dim.dimY1 + dim.dimY2) / 2 - 4}
                fill="#0f172a"
                fontSize="10"
                fontFamily="monospace"
                fontWeight="bold"
                textAnchor="middle"
              >
                {dim.text}
              </text>
            </g>
          ))}
        </g>
      )}
    </g>
  );
};

export default CompositeSectionRenderer;
