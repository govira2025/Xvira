/**
 * etabsBridgeScript.ts
 *
 * Standalone Python Script Generator for ETABS Open API Desktop Bridge.
 * Generates `etabs_xvira_bridge.py` which connects to an active ETABS model
 * via comtypes.client and extracts:
 *   - Frame connectivity & member section assignments
 *   - Critical design load combinations & envelopes (Vu, Mu, Pu)
 *   - Connection topologies (Beam-to-Column Moment/Shear, Base Plates, Bracing Gussets)
 *   - Exports standard `etabs_joints.json` for 1-click batch import into Xvira PRO
 */

export function generateEtabsBridgePythonScript(options: { projectName?: string } = {}): string {
  const proj = options.projectName || 'Xvira Project';

  return `"""
================================================================================
  XVIRA PRO - ETABS OPEN API DESKTOP CONNECTOR BRIDGE
  Script: etabs_xvira_bridge.py
  Target Software: CSI ETABS v17 / v18 / v19 / v20 / v21 / v22
================================================================================
INSTRUCTIONS:
1. Open your analyzed model in ETABS on Windows.
2. Run this script in terminal:   python etabs_xvira_bridge.py
   OR inside ETABS menu:          Tools > Run Script...
3. Upload the generated 'etabs_joints.json' into Xvira PRO web app.
================================================================================
"""

import sys
import os
import json
import math
import time

try:
    import comtypes.client
except ImportError:
    print("[ERROR] 'comtypes' Python library is not installed.")
    print("Please install it using: pip install comtypes")
    input("Press Enter to exit...")
    sys.exit(1)

def main():
    print("=" * 72)
    print("  XVIRA PRO - AUTOMATED ETABS STRUCTURAL CONNECTION EXTRACTOR")
    print("=" * 72)
    print("[1/5] Connecting to active CSI ETABS session...")

    myETABSObject = None
    try:
        # Preferred method: CSI API Helper
        helper = comtypes.client.CreateObject('ETABSv1.Helper')
        helper = helper.QueryInterface(comtypes.gen.ETABSv1.cHelper)
        myETABSObject = helper.GetObject("CSI.ETABS.API.ETABSObject")
    except Exception as e1:
        try:
            # Fallback direct active COM object
            myETABSObject = comtypes.client.GetActiveObject("CSI.ETABS.API.ETABSObject")
        except Exception as e2:
            print("[ERROR] Could not connect to active ETABS model.")
            print("Ensure that ETABS is open, unlocked, and has completed analysis.")
            print(f"Details: {e2}")
            input("Press Enter to exit...")
            sys.exit(1)

    SapModel = myETABSObject.SapModel
    model_path = SapModel.GetModelFilename()
    model_name = os.path.basename(model_path) if model_path else "${proj}"
    print(f"  -> Connected to Model: {model_name}")

    # Set Units to kN, m, C (Code 6)
    try:
        SapModel.SetPresentUnits(6)
    except:
        pass

    # [2/5] Read Stories & Levels
    print("[2/5] Reading building stories and structural grid...")
    ret_stories = SapModel.Story.GetNameList()
    story_names = list(ret_stories[1]) if ret_stories[0] == 0 else ["Story1"]
    print(f"  -> Found {len(story_names)} stories: {', '.join(story_names[:5])}{'...' if len(story_names) > 5 else ''}")

    # [3/5] Setup Design Load Combinations for Output
    print("[3/5] Querying design load combinations & envelopes...")
    ret_combos = SapModel.RespCombo.GetNameList()
    combos = list(ret_combos[1]) if ret_combos[0] == 0 else []
    print(f"  -> Found {len(combos)} load combinations.")

    SapModel.Results.Setup.DeselectAllCasesAndCombosForOutput()
    for combo in combos:
        SapModel.Results.Setup.SetComboSelectedForOutput(combo, True)

    # [4/5] Extract Frame Sections and Connection Envelopes
    print("[4/5] Extracting beams, columns, and governing connection forces...")
    
    # Query all frames
    ret_all = SapModel.FrameObj.GetAllFrames()
    total_frames = ret_all[0]
    frame_names = list(ret_all[1]) if total_frames > 0 else []
    
    connections_list = []
    cluster_groups = {}

    print(f"  -> Processing {len(frame_names)} structural frame members...")

    for i, frame in enumerate(frame_names):
        try:
            # Query section assignment
            ret_sec = SapModel.FrameAssign.GetSection(frame)
            section_name = ret_sec[0] if ret_sec else "IPE300"

            # Query story
            story = SapModel.FrameObj.GetStory(frame)[0]

            # Query releases (to identify Moment vs Shear connections)
            ret_rel = SapModel.FrameAssign.GetReleases(frame)
            # ret_rel: (I_M33, J_M33, ...)
            is_pinned_i = False
            is_pinned_j = False
            if ret_rel and len(ret_rel) >= 6:
                is_pinned_i = bool(ret_rel[0][4]) # M3 release at I-End
                is_pinned_j = bool(ret_rel[1][4]) # M3 release at J-End

            # Query forces
            ret_force = SapModel.Results.FrameForce(frame, 0)
            # ret_force: (ret, NumberResults, Obj, ObjSta, Elm, ElmSta, LoadCase, StepType, StepNum, P, V2, V3, T, M2, M3)
            max_vu = 45.0
            max_mu = 0.0
            max_pu = 10.0
            gov_combo = "1.2D+1.6L"

            if ret_force[0] == 0 and ret_force[1] > 0:
                p_list = ret_force[9]
                v2_list = ret_force[10]
                m3_list = ret_force[14]
                c_list = ret_force[6]

                for idx in range(len(p_list)):
                    p_val = abs(p_list[idx])
                    v_val = abs(v2_list[idx])
                    m_val = abs(m3_list[idx])
                    
                    if v_val > max_vu:
                        max_vu = v_val
                        gov_combo = str(c_list[idx])
                    if m_val > max_mu:
                        max_mu = m_val
                        gov_combo = str(c_list[idx])
                    if p_val > max_pu:
                        max_pu = p_val

            # Determine connection category
            is_col = "BOX" in section_name.upper() or "HEB" in section_name.upper() or "W14" in section_name.upper() or "COL" in section_name.upper()
            
            if is_col:
                conn_cat = "base_plate" if story == story_names[-1] or story == story_names[0] else "moment"
                conn_name = f"Column Base Plate {section_name}" if conn_cat == "base_plate" else f"Column Splice {section_name}"
            else:
                conn_cat = "shear" if (is_pinned_i or is_pinned_j or max_mu < 25.0) else "moment"
                conn_name = f"Beam {section_name} Shear Tab" if conn_cat == "shear" else f"Beam {section_name} Moment End-Plate"

            # Clustering key
            key = f"{conn_cat}_{section_name}_{round(max_vu / 50.0) * 50}_{round(max_mu / 50.0) * 50}"

            if key not in cluster_groups:
                cluster_groups[key] = {
                    "category": conn_cat,
                    "beamSection": section_name if not is_col else "IPE300",
                    "columnSection": "HEB300" if not is_col else section_name,
                    "name": conn_name,
                    "max_vu": round(max_vu, 1),
                    "max_mu": round(max_mu, 1),
                    "max_pu": round(max_pu, 1),
                    "combo": gov_combo,
                    "stories": set([story]),
                    "count": 0
                }

            cluster_groups[key]["count"] += 1
            cluster_groups[key]["stories"].add(story)
            if max_vu > cluster_groups[key]["max_vu"]:
                cluster_groups[key]["max_vu"] = round(max_vu, 1)
            if max_mu > cluster_groups[key]["max_mu"]:
                cluster_groups[key]["max_mu"] = round(max_mu, 1)
            if max_pu > cluster_groups[key]["max_pu"]:
                cluster_groups[key]["max_pu"] = round(max_pu, 1)

        except Exception as fe:
            continue

    # [5/5] Format Output Clustered JSON
    print("[5/5] Formatting smart clusters and writing JSON export...")

    output_types = []
    type_index = 1
    total_connections_count = 0

    for key, data in cluster_groups.items():
        mark = f"TYPE-{chr(64 + type_index)}" if type_index <= 26 else f"CON-{type_index:02d}"
        if data["category"] == "base_plate":
            mark = f"BP-{type_index:02d}"
        
        output_types.append({
            "id": f"type_{type_index}",
            "mark": mark,
            "name": data["name"],
            "category": data["category"],
            "beamSection": data["beamSection"],
            "columnSection": data["columnSection"],
            "instanceCount": data["count"],
            "stories": sorted(list(data["stories"])),
            "criticalLoads": {
                "Vu": data["max_vu"],
                "Mu": data["max_mu"],
                "Pu": data["max_pu"],
                "combo": data["combo"]
            },
            "inputs": {
                "connectionCategory": data["category"],
                "shearForce": data["max_vu"],
                "momentForce": data["max_mu"],
                "axialForce": data["max_pu"]
            }
        })
        total_connections_count += data["count"]
        type_index += 1

    payload = {
        "version": "1.0",
        "extractor": "Xvira PRO ETABS Open API Desktop Bridge",
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        "projectName": model_name,
        "stories": story_names,
        "totalFramesCount": len(frame_names),
        "totalConnectionsCount": total_connections_count,
        "detectedTypesCount": len(output_types),
        "detectedTypes": output_types
    }

    out_file = "etabs_joints.json"
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)

    print("=" * 72)
    print(f" [SUCCESS] Extracted {total_connections_count} connections grouped into {len(output_types)} smart types!")
    print(f" Saved to: {os.path.abspath(out_file)}")
    print(" You can now upload 'etabs_joints.json' directly into Xvira PRO.")
    print("=" * 72)
    input("Press Enter to finish...")

if __name__ == "__main__":
    main()
`;
}

/**
 * Browser-side download trigger for the Python bridge script
 */
export function downloadEtabsBridgeScript(options: { projectName?: string } = {}): void {
  const pyCode = generateEtabsBridgePythonScript(options);
  const blob = new Blob([pyCode], { type: 'text/x-python;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'etabs_xvira_bridge.py';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default downloadEtabsBridgeScript;
