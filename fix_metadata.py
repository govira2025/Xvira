import json

with open('metadata.json', 'r') as f:
    data = json.load(f)

# The app does NOT use Gemini API anywhere, so we should remove the majorCapability requirement
if 'majorCapabilities' in data:
    data['majorCapabilities'] = [cap for cap in data['majorCapabilities'] if cap != 'MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API']

with open('metadata.json', 'w') as f:
    json.dump(data, f, indent=2)
