const fs = require('fs');

let calc = fs.readFileSync('src/calculator.ts', 'utf8');

// Update import
if(!calc.includes("import { Language }")) {
    calc = calc.replace("import { CalcInput, CalcResult } from './types';", "import { CalcInput, CalcResult, Language } from './types';\nimport { t } from './locales';");
}

// Update function signature
calc = calc.replace("export const calculateConnection = (input: CalcInput): CalcResult => {", "export const calculateConnection = (input: CalcInput, lang: Language): CalcResult => {");

// Replace all hardcoded titles/descriptions
const replacements = [
    ["title: 'Seismic Amplified Forces (AISC 341)'", "title: t('seismicForces', lang)"],
    ["description: `Applying Overstrength Factor (\\\\Omega_0 = ${Omega0}) for ${input.seismicSystem}.`", "description: `${t('descSeismic', lang)} (\\\\Omega_0 = ${Omega0}) for ${input.seismicSystem}.`"],
    
    ["title: 'Required Shear Force (Beam Max Capacity)'", "title: t('reqShearMax', lang)"],
    ["description: `Using LRFD method to determine the maximum shear capacity of the beam web.${isSeismic ? ' (Expected Yield R_y for Seismic)' : ''}`", "description: `${t('descLRFDWeb', lang)} ${isSeismic ? '(Expected Yield R_y)' : ''}`"],
    ["description: 'Using ASD method to determine the maximum shear capacity of the beam web.'", "description: t('descASDWeb', lang)"],
    
    ["title: 'Required Shear Force (Manual Input)'", "title: t('reqShearManual', lang)"],
    ["description: `User defined shear force for ${designMethod} design.`", "description: `${t('descManualShear', lang)} (${designMethod})`"],
    
    ["title: 'Angle Protrusion Check'", "title: t('angleProtrusion', lang)"],
    ["description: 'Verify if the double angles fit within the column flange width without protruding.'", "description: t('descProtrusion', lang)"],
    
    ["title: 'Shear Yielding of Angles'", "title: t('shearYieldingAngles', lang)"],
    ["description: 'Evaluating the shear yielding strength of the connection elements.'", "description: t('descShearYieldAngle', lang)"],
    
    ["title: isCoped ? 'Shear Yielding of Coped Beam Web' : 'Shear Yielding of Beam Web'", "title: isCoped ? t('shearYieldingCopedWeb', lang) : t('shearYieldingWeb', lang)"],
    ["description: isCoped ? 'Evaluating the shear yielding strength of the remaining beam web at the cope (h_o).' : 'Evaluating the shear yielding strength of the beam web at the connection.'", "description: isCoped ? t('descShearYieldCoped', lang) : t('descShearYieldUncoped', lang)"],
    
    ["title: 'Local Web Bending at Coped Section'", "title: t('localWebBending', lang)"],
    ["description: 'Evaluating flexural yielding of the coped web due to reaction eccentricity (AISC Manual Part 9).'", "description: t('descLocalWebBending', lang)"],
    
    ["title: 'Geometry Checks (Spacing & Edge Distances)'", "title: t('geometryChecks', lang)"],
    ["description: 'Verify minimum and maximum bolt spacing and edge distance per AISC requirements.'", "description: t('descSpacingEdge', lang)"],
    
    ["title: 'Bolt Shear Capacity'", "title: t('boltShearCapacityTitle', lang)"],
    ["description: 'Evaluating the shear strength of the bolt group ${isDoubleAngle ? \"(double shear)\" : \"(single shear)\"}.'", "description: isDoubleAngle ? t('descBoltShearDb', lang) : t('descBoltShearSg', lang)"],
    
    ["title: 'Bearing & Tear-out Capacity on Angles'", "title: t('bearingAngles', lang)"],
    ["description: 'Evaluating bearing and tear-out strength at bolt holes on the angle legs.'", "description: t('descBearingAngle', lang)"],
    
    ["title: 'Bearing & Tear-out Capacity on Beam Web'", "title: t('bearingWeb', lang)"],
    ["description: 'Evaluating bearing and tear-out strength at bolt holes on the beam web.'", "description: t('descBearingWeb', lang)"],
    
    ["title: 'Bearing & Tear-out Capacity on Column Flange'", "title: t('bearingColumn', lang)"],
    ["description: 'Evaluating bearing and tear-out strength at bolt holes on the column flange.'", "description: t('descBearingCol', lang)"],
    
    ["title: 'Block Shear Capacity on Angles'", "title: t('blockShearAngles', lang)"],
    ["description: 'Evaluating block shear rupture strength on the angles.'", "description: t('descBlockAngle', lang)"],
    
    ["title: 'Block Shear Capacity on Beam Web'", "title: t('blockShearWeb', lang)"],
    ["description: `Evaluating block shear rupture on the beam web${hasTopCope ? ' (considering top cope)' : ''}. The bolts tear upward through the web.`", "description: hasTopCope ? t('descBlockWebCope', lang) : t('descBlockWeb', lang)"],
    
    ["title: 'Prying Action & Bolt Tension (AISC Part 9)'", "title: t('pryingAction', lang)"],
    ["description: `Evaluating prying forces due to axial tension (N_req = ${N_req.toFixed(1)} kN).`", "description: `${t('descPrying', lang)} (N = ${N_req.toFixed(1)} kN).`"],
    
    ["title: 'Weld Size Limits'", "title: t('weldSizeLimits', lang)"],
    ["description: 'Check minimum and maximum allowable fillet weld sizes based on part thicknesses.'", "description: t('descWeldLimits', lang)"],
    
    ["title: 'Base Metal Thickness (Weld Match)'", "title: t('baseMetalThk', lang)"],
    ["description: 'Ensure base metal is thick enough to develop the weld capacity (AISC J2.4 rupture).'", "description: t('descBaseMetalThk', lang)"],
    
    ["title: 'Weld to Beam Web (Torsion & Interaction)'", "title: t('weldToWeb', lang)"],
    ["description: 'Evaluate weld stress under combined vertical shear and torsional moment, with AISC directional strength increase.'", "description: t('descWeldTorsion', lang)"],
    
    ["title: 'Weld to Support (Direct Shear)'", "title: t('weldToSupport', lang)"],
    ["description: 'Evaluate weld stress on the support side. Assuming a flexible connection, eccentricity is taken by the angle leg deformation.'", "description: t('descWeldSupport', lang)"],
    
    ["title: 'Weld Return Length (End Returns)'", "title: t('weldReturn', lang)"],
    ["description: 'Minimum required return length at the top corners of the angle to resist tearing.'", "description: t('descWeldReturn', lang)"],
];

for(const [target, replacement] of replacements) {
    calc = calc.replace(target, replacement);
}

fs.writeFileSync('src/calculator.ts', calc, 'utf8');

