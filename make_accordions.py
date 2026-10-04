import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# We need to replace the entire <aside> block with a new accordion-based sidebar.
# Let's extract the aside block exactly.

start_tag = '<aside className="w-80'
end_tag = '</aside>'

start_idx = content.find(start_tag)
end_idx = content.find(end_tag, start_idx) + len(end_tag)

aside_content = content[start_idx:end_idx]

with open('old_aside.txt', 'w') as f:
    f.write(aside_content)
