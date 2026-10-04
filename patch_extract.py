import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

store_vars = """
  const { lang, setLang, themeColor, setThemeColor, fontFamily, setFontFamily, showSettings, setShowSettings, showLoadModal, setShowLoadModal, viewTab, setViewTab, appMode, setAppMode, connectionType, setConnectionType, connectionFamily, setConnectionFamily, fasteningMethod, setFasteningMethod, designMethod, setDesignMethod, shearForceMode, setShearForceMode, shearForce, setShearForce, axialForce, setAxialForce, seismicSystem, setSeismicSystem, colCategory, setColCategory, colFamily, setColFamily, colType, setColType, columnProfileId, setColumnProfileId, colBuiltUp, setColBuiltUp, beamCategory, setBeamCategory, beamFamily, setBeamFamily, beamType, setBeamType, beamProfileId, setBeamProfileId, beamBuiltUp, setBeamBuiltUp, angleFamily, setAngleFamily, angleProfileId, setAngleProfileId, plateProfileId, setPlateProfileId, materialId, setMaterialId, electrodeId, setElectrodeId, boltStandard, setBoltStandard, boltGrade, setBoltGrade, boltDiameter, setBoltDiameter, boltId, setBoltId, boltRows, setBoltRows, boltCols, setBoltCols, spacingMode, setSpacingMode, boltSpacing, setBoltSpacing, edgeDistance, setEdgeDistance, weldSize, setWeldSize, weldLength, setWeldLength, threadsCondition, setThreadsCondition, beamCopeType, setBeamCopeType, copeDetails, setCopeDetails, colors, setColors, connectionCategory, setConnectionCategory, momentConnectionType, setMomentConnectionType, momentForce, setMomentForce } = useAppStore();
"""

content = re.sub(r'const \{ lang,.*?\} = useAppStore\(\);', store_vars.strip(), content)

with open('src/App.tsx', 'w') as f:
    f.write(content)
