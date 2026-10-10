import re
import os
import json

with open('src/locales/en.ts', 'r', encoding='utf-8') as f:
    en_dict = dict(re.findall(r"'([a-zA-Z0-9_.]+)':\s*'([^']*)'", f.read()))

with open('src/locales/fa.ts', 'r', encoding='utf-8') as f:
    fa_dict = dict(re.findall(r"'([a-zA-Z0-9_.]+)':\s*'([^']*)'", f.read()))

with open('src/locales/tr.ts', 'r', encoding='utf-8') as f:
    tr_dict = dict(re.findall(r"'([a-zA-Z0-9_.]+)':\s*'([^']*)'", f.read()))

with open('src/locales/ar.ts', 'r', encoding='utf-8') as f:
    ar_dict = dict(re.findall(r"'([a-zA-Z0-9_.]+)':\s*'([^']*)'", f.read()))

with open('src/locales/ru.ts', 'r', encoding='utf-8') as f:
    ru_dict = dict(re.findall(r"'([a-zA-Z0-9_.]+)':\s*'([^']*)'", f.read()))

all_keys = sorted(en_dict.keys())
print(f"Total keys to map: {len(all_keys)}")
