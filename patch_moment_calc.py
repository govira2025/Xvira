import re

with open('src/calculator_moment.ts', 'r') as f:
    content = f.read()

# Add logic to populate messages from steps before returning
new_logic = """
  steps.forEach((step, idx) => {
    messages.push({
      id: `step_${idx}`,
      text: `${step.title}: ${step.isPass ? 'OK' : 'FAILED'}`,
      isPass: step.isPass,
      suggestion: step.suggestion
    });
  });

  const isPass = maxUtilization <= 1.0 && maxUtilization > 0;
"""

if "steps.forEach(" not in content:
    content = content.replace("  const isPass = maxUtilization <= 1.0 && maxUtilization > 0;", new_logic)

with open('src/calculator_moment.ts', 'w') as f:
    f.write(content)

