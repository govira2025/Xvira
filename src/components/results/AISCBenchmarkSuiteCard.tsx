import React from 'react';
import { AISCBenchmarkCard } from '../AISCBenchmarkCard';
import { Language } from '../../types';

export interface AISCBenchmarkSuiteCardProps {
  lang?: Language;
}

export const AISCBenchmarkSuiteCard: React.FC<AISCBenchmarkSuiteCardProps> = ({ lang }) => {
  return <AISCBenchmarkCard lang={lang} />;
};

export default AISCBenchmarkSuiteCard;
