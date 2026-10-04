import React from 'react';
import { Profile, CompositeSectionConfig } from '../types';
import { CompositeSectionRenderer } from '../core/cad/compositeSectionRenderer';

export interface ColumnCrossSectionProps {
  cx: number;
  cy: number;
  profile: Profile;
  sc: number;
  config?: CompositeSectionConfig;
  color?: string;
  stroke?: string;
  plateColor?: string;
  plateStroke?: string;
  showCenterlines?: boolean;
  showDimensions?: boolean;
  showWelds?: boolean;
  centerlineExtent?: number;
}

/**
 * ColumnCrossSection
 * Engineering cross-section renderer for structural steel columns & beams.
 * Leverages the parametric compositeSectionGeometry engine to realistically render:
 * 1. Single I-beams (IPE, IPB, HEB, W) with exact fillet radii (r)
 * 2. 2IPE touching (به هم چسبیده) with optional cover plates and longitudinal fillet welds
 * 3. 2IPE with gap (با فاصله آزاد 50-300mm) and batten plates (تسمه‌های قید)
 * 4. 3IPE triple beams with continuous cover plates and individual profile axes
 * 5. Built-up welded box or hollow structural sections (BOX / HSS)
 */
export const ColumnCrossSection: React.FC<ColumnCrossSectionProps> = ({
  cx,
  cy,
  profile,
  sc,
  config,
  color = '#2563eb',
  stroke = '#1d4ed8',
  plateColor = '#0284c7',
  plateStroke = '#0369a1',
  showCenterlines = true,
  showDimensions = false,
  showWelds = true,
}) => {
  const effectiveConfig = config || profile.compositeConfig;

  return (
    <CompositeSectionRenderer
      profile={profile}
      config={effectiveConfig}
      cx={cx}
      cy={cy}
      scale={sc}
      color={color}
      stroke={stroke}
      plateColor={plateColor}
      plateStroke={plateStroke}
      showCenterlines={showCenterlines}
      showDimensions={showDimensions}
      showWelds={showWelds}
    />
  );
};

export default ColumnCrossSection;
