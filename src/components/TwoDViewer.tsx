import React from 'react';
import Connection2D from './Connection2D';
import { CalcInput, CalcResult, Language } from '../types';

export interface TwoDViewerProps {
  input: CalcInput;
  colors: {
    column: string;
    beam: string;
    angle: string;
    bolt: string;
  };
  lang: Language;
  result?: CalcResult | null;
}

/**
 * TwoDViewer: 2D Engineering CAD Schematic Component
 * Supports realistic beam coping detailing, re-entrant corner fillet rendering,
 * exposed web lines, and CAD dimensioning per AISC 360-16 / Manual Part 9.
 */
export const TwoDViewer: React.FC<TwoDViewerProps> = (props) => {
  return <Connection2D {...props} />;
};

export default TwoDViewer;
