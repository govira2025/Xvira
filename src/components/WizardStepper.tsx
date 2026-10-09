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
    <div className="flex items-center bg-[#181b22] p-1 sm:p-1.5 rounded-xl border border-[#3a404d] shadow-inner max-w-full overflow-x-auto no-scrollbar select-none wizard-stepper-container">
      {steps.map((step, idx) => {
        const isActive = activeStep === step.number;
        return (
          <React.Fragment key={step.number}>
            {idx > 0 && (
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 mx-0.5 rtl:rotate-180 shrink-0 opacity-70" />
            )}
            <button
              type="button"
              onClick={() => setActiveStep(step.number)}
              title={t(step.titleKey as any, lang)}
              className={`flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 md:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all shrink-0 cursor-pointer wizard-stepper-btn ${
                isActive
                  ? 'btn-tactile-gold text-[#222222] shadow-sm'
                  : 'text-slate-300 hover:text-white bg-[#222731]/60 hover:bg-[#2b313e]'
              }`}
            >
              <span className="w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-full bg-black/30 flex items-center justify-center text-[10px] font-mono shrink-0">
                {step.number}
              </span>
              <span className="whitespace-nowrap truncate">{t(step.titleKey as any, lang)}</span>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default WizardStepper;
