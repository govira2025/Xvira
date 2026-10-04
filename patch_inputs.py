import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Replace the connectionFamily select block to depend on category
old_family_block = """
              <div>
                <label className={labelClass}>{t('connectionType', lang)}</label>
                <select 
                  value={connectionFamily} 
                  onChange={(e) => setConnectionFamily(e.target.value as ConnectionFamily)}
                  className={inputClass}
                >
                  <option value="double_angle">{t('doubleAngleWeb', lang)}</option>
                  <option value="single_plate">{t('singlePlateFin', lang)}</option>
                  <option value="end_plate">{t('shearEndPlate', lang)}</option>
                </select>
              </div>
"""

new_family_block = """
              {connectionCategory === 'shear' ? (
                <div>
                  <label className={labelClass}>{t('connectionType', lang)}</label>
                  <select 
                    value={connectionFamily} 
                    onChange={(e) => setConnectionFamily(e.target.value as ConnectionFamily)}
                    className={inputClass}
                  >
                    <option value="double_angle">{t('doubleAngleWeb', lang)}</option>
                    <option value="single_plate">{t('singlePlateFin', lang)}</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className={labelClass}>Moment Connection Type</label>
                  <select 
                    value={momentConnectionType} 
                    onChange={(e) => setMomentConnectionType(e.target.value as 'BFP' | 'WUF-W' | 'EndPlate')}
                    className={inputClass}
                  >
                    <option value="WUF-W">WUF-W (Welded Unreinforced Flange)</option>
                    <option value="BFP">BFP (Bolted Flange Plate)</option>
                    <option value="EndPlate">End Plate Moment</option>
                  </select>
                </div>
              )}
"""
content = content.replace(old_family_block.strip(), new_family_block.strip())

# Hide fasteningMethod for Moment connection for now
old_fastening = """
              <div>
                <label className={labelClass}>{t('fasteningMethod', lang)}</label>
                <div className="grid grid-cols-2 gap-1">
                  <button 
"""
new_fastening = """
              {connectionCategory === 'shear' && (
              <div>
                <label className={labelClass}>{t('fasteningMethod', lang)}</label>
                <div className="grid grid-cols-2 gap-1">
                  <button 
"""
content = content.replace(old_fastening.strip(), new_fastening.strip())

# Close the condition after fastening method block
content = content.replace("                </div>\n              </div>\n\n              <div>\n                <label className={labelClass}>{t('shearForce', lang)}", "                </div>\n              </div>\n              )}\n\n              <div>\n                <label className={labelClass}>{t('shearForce', lang)}")


# Add Moment force input
shear_input_block = """
              <div>
                <label className={labelClass}>{t('shearForce', lang)} V_u (kN)</label>
                <input 
                  type="number" 
                  value={shearForce} 
                  onChange={(e) => setShearForce(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
"""
moment_input_block = shear_input_block + """
              {connectionCategory === 'moment' && (
                <div>
                  <label className={labelClass}>Bending Moment M_u (kN.m)</label>
                  <input 
                    type="number" 
                    value={momentForce} 
                    onChange={(e) => setMomentForce(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
              )}
"""
content = content.replace(shear_input_block.strip(), moment_input_block.strip())

with open('src/App.tsx', 'w') as f:
    f.write(content)
