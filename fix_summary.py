import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Add moment connection steps if any
# Find where results.steps.map is

content = content.replace("                {results.steps.map((step, idx) => (", "                {results.steps.map((step, idx) => (")
