import React from 'react';
import { useAppStore } from '../store';
import { Step4BoltedEndPlate } from './Step4BoltedEndPlate';
import { Step4FastenersWelds, Step4FastenersWeldsProps } from './Step4FastenersWelds';

export interface Step4_BoltsWeldsPlatesProps extends Step4FastenersWeldsProps {
  inputClass?: string;
  labelClass?: string;
}

export const Step4_BoltsWeldsPlates: React.FC<Step4_BoltsWeldsPlatesProps> = (props) => {
  const connectionCategory = useAppStore(state => state.connectionCategory);
  const momentConnectionType = useAppStore(state => state.momentConnectionType);
  const connectionFamily = useAppStore(state => state.connectionFamily);
  const lang = useAppStore(state => state.lang) || props.lang || 'fa';

  const isBoltedEndPlate = (connectionCategory === 'moment' && momentConnectionType === 'EndPlate') || connectionFamily === 'end_plate';

  if (isBoltedEndPlate) {
    return (
      <Step4BoltedEndPlate 
        lang={lang} 
        inputClass={props.inputClass} 
        labelClass={props.labelClass} 
      />
    );
  }

  return <Step4FastenersWelds {...props} />;
};

export default Step4_BoltsWeldsPlates;
