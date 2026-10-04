with open('src/components/Sidebar.tsx', 'r') as f:
    content = f.read()

# Fix imports
content = content.replace("weldSizes, columnProfiles", "columnProfiles")

# Fix weld size input
old_weld = "<select value={weldSize} onChange={e => setWeldSize(Number(e.target.value))} className={inputClass}>{weldSizes.map(s => <option key={s} value={s}>{s} mm</option>)}</select>"
new_weld = '<input type="number" min="3" max="25" value={weldSize} onChange={e => setWeldSize(Number(e.target.value))} className={inputClass} />'

content = content.replace(old_weld, new_weld)

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(content)
