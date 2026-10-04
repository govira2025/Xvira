import re

with open('old_aside.txt', 'r') as f:
    text = f.read()

# We need to manually construct the new aside
# I'll just write a custom script to inject the Accordion component and wrap the content.
