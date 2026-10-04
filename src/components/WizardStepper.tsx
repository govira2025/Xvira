import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Language } from '../types';
import { t } from '../locales';

export interface WizardStepperProps {
  activeStep: 1 | 2 | 3 | 4;
  setActiveStep: (step: 1 | 2 | 3 | 4) => void;
  lang: Language;
}

export const WizardStepper: React.FC<WizardStepperProps> = ({
  activeStep,
  setActiveStep,
  lang,
}) => {
  const steps: Array<{ number: 1 | 2 | 3 | 4; titleKey: string }> = [
    { number: 1, titleKey: 'step1Title' },
    { number: 2, titleKey: 'step2Title' },
    { number: 3, titleKey: 'step3Title' },
    { number: 4, titleKey: 'step4Title' },
  ];

  return (
    <div className="flex items-center bg-[#181b22] p-1.5 rounded-xl border border-[#3a404d] shadow-inner overflow-x-auto">
      {steps.map((step, idx) => {
        const isActive = activeStep === step.number;
        return (
          <React.Fragment key={step.number}>
            {idx > 0 && (
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 mx-0.5 rtl:rotate-180 shrink-0" />
            )}
            <button
              type="button"
              onClick={() => setActiveStep(step.number)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                isActive
                  ? 'btn-tactile-gold text-[#222222] shadow-sm'
                  : 'text-slate-300 hover:text-white bg-[#222731]/60 hover:bg-[#2b313e]'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-black/30 flex items-center justify-center text-[10px] font-mono">
                {step.number}
              </span>
              <span>{t(step.titleKey as any, lang)}</span>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default WizardStepper;
