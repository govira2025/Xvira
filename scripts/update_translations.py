import re
import urllib.request
import urllib.parse
import json
import time
import sys

ENGINEERING_EXCLUSIONS = {
    "XVIRA", "PDF", "DXF", "DWG", "CSV", "Excel", "AISC", "LRFD", "ASD",
    "mm", "kN", "MPa", "API", "SMF", "IMF", "OMF", "SCBF", "OCBF", "BRBF",
    "EBF", "BFP", "WUF-W", "RBS", "SHA-256", "3D", "2D"
}

def load_ts_dict(path):
    with open(path, "r", encoding="utf-8") as f:
        content = f.read()
    matches = re.findall(r"'([a-zA-Z0-9_.]+)':\s*'([^']*)'", content)
    return dict(matches), [k for k, _ in matches]

def translate_chunk(texts, target_lang):
    text_blob = "\n###\n".join(texts)
    url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl={target_lang}&dt=t&q=" + urllib.parse.quote(text_blob)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        full_text = "".join([seg[0] for seg in data[0] if seg[0]])
        parts = [p.strip() for p in full_text.split("###")]
        # Handle count mismatch if any
        if len(parts) == len(texts):
            return parts
        else:
            print(f"Warning: split count mismatch ({len(parts)} vs {len(texts)}), translating individually...")
            individual = []
            for t in texts:
                u = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl={target_lang}&dt=t&q=" + urllib.parse.quote(t)
                r = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(r, timeout=10) as s:
                    d = json.loads(s.read().decode("utf-8"))
                    res = "".join([seg[0] for seg in d[0] if seg[0]]).strip()
                    individual.append(res)
                time.sleep(0.05)
            return individual

def build_language(lang_code):
    print(f"\n=======================================================")
    print(f"Translating & Updating Language: {lang_code.upper()}")
    print(f"=======================================================")

    en_dict, en_keys = load_ts_dict("src/locales/en.ts")
    curr_dict, _ = load_ts_dict(f"src/locales/{lang_code}.ts")

    # Determine untranslated keys
    to_translate = []
    for k in en_keys:
        val = curr_dict.get(k, "")
        en_val = en_dict.get(k, "")
        # If value is equal to English, or missing, and not an engineering exclusion
        if (not val or val == en_val) and en_val not in ENGINEERING_EXCLUSIONS and len(en_val) > 2:
            to_translate.append((k, en_val))

    print(f"Found {len(to_translate)} keys to translate for {lang_code}.")

    # Translate in chunks of 25
    chunk_size = 20
    translated_map = {}
    for i in range(0, len(to_translate), chunk_size):
        chunk = to_translate[i:i + chunk_size]
        keys = [item[0] for item in chunk]
        texts = [item[1] for item in chunk]
        print(f"Translating {i + 1} to {min(i + chunk_size, len(to_translate))} of {len(to_translate)}...")
        try:
            translations = translate_chunk(texts, lang_code)
            for k, trans in zip(keys, translations):
                # Clean up quotes
                clean_trans = trans.replace("'", "’").replace('"', '”').strip()
                translated_map[k] = clean_trans
        except Exception as e:
            print(f"Error translating chunk: {e}")
            for k, txt in zip(keys, texts):
                translated_map[k] = txt
        time.sleep(0.2)

    # Merge into complete dictionary
    final_dict = {}
    for k in en_keys:
        if k in translated_map and translated_map[k]:
            final_dict[k] = translated_map[k]
        elif k in curr_dict and curr_dict[k]:
            final_dict[k] = curr_dict[k].replace("'", "’")
        else:
            final_dict[k] = en_dict.get(k, k).replace("'", "’")

    # Generate TypeScript file
    out_lines = [
        f"// {lang_code.upper()} Localized Strings Dictionary",
        "// Auto-generated & audited structural engineering localization",
        "",
        "export default {",
    ]
    for k in en_keys:
        val = final_dict[k]
        out_lines.append(f"  '{k}': '{val}',")
    out_lines.append("};\n")

    with open(f"src/locales/{lang_code}.ts", "w", encoding="utf-8") as out:
        out.write("\n".join(out_lines))

    print(f"Successfully wrote {len(final_dict)} keys to src/locales/{lang_code}.ts!")

if __name__ == "__main__":
    for code in ["de", "fr", "it"]:
        build_language(code)
