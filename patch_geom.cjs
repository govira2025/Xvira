const fs = require('fs');
let content = fs.readFileSync('src/calculator.ts', 'utf-8');

const geomOld = `    const sPass = s >= minSpacing && s <= maxSpacing;
    const lePass = Le >= minEdge && Le <= maxEdge;
    const geomPass = sPass && lePass;
    
    if (!geomPass) {
       maxUtilization = Math.max(maxUtilization, 1.1); // Force fail
    }

    steps.push({
      title: translate('geometryChecks', lang),
      description: translate('descSpacingEdge', lang),
      formula: '\\\\begin{aligned} 2.67d &\\\\le s \\\\le \\\\min(24t, 305) \\\\ L_{e,min} &\\\\le L_e \\\\le \\\\min(12t, 150) \\\\end{aligned}',
      substitution: \`\\\\begin{aligned} \${(minSpacing).toFixed(1)} &\\\\le \${s} \\\\le \${maxSpacing.toFixed(1)} \\\\ \${(minEdge).toFixed(1)} &\\\\le \${Le} \\\\le \${maxEdge.toFixed(1)} \\\\end{aligned}\`,
      result: geomPass ? '\\\\text{OK}' : '\\\\text{NG}',
      isPass: geomPass,
      suggestion: geomPass ? undefined : translate("sugGeom", lang),
      codeReference: 'AISC 360-16 J3.3, J3.4, J3.5'
    });`;

const geomNew = `    const sPass = s >= minSpacing && s <= maxSpacing;
    const lePass = Le >= minEdge && Le <= maxEdge;
    
    // Coped Edge distance check
    let copeEdgePass = true;
    let minCopeEdge = 0;
    if (isCoped) {
      minCopeEdge = Math.max(50, 2 * bolt.diameter);
      const actualCopeEdge = (input.beamCopeType === 'top' || input.beamCopeType === 'both') && input.copeDetails ? Math.max(Le, input.copeDetails.depth + 10) : Le;
      copeEdgePass = actualCopeEdge >= minCopeEdge;
    }
    
    const geomPass = sPass && lePass && copeEdgePass;
    
    if (!geomPass) {
       maxUtilization = Math.max(maxUtilization, 1.1); // Force fail
    }

    steps.push({
      title: translate('geometryChecks', lang),
      description: translate('descSpacingEdge', lang),
      formula: '\\\\begin{aligned} 2.67d &\\\\le s \\\\le \\\\min(24t, 305) \\\\ L_{e,min} &\\\\le L_e \\\\le \\\\min(12t, 150)' + (isCoped ? ' \\\\ L_{cope} &\\\\ge \\\\max(50, 2d_b)' : '') + ' \\\\end{aligned}',
      substitution: \`\\\\begin{aligned} \${(minSpacing).toFixed(1)} &\\\\le \${s} \\\\le \${maxSpacing.toFixed(1)} \\\\ \${(minEdge).toFixed(1)} &\\\\le \${Le} \\\\le \${maxEdge.toFixed(1)}\` + (isCoped ? \` \\\\ \${minCopeEdge.toFixed(1)} &\\\\le \${Math.max(Le, (input.copeDetails?.depth || 0) + 10)}\` : '') + \` \\\\end{aligned}\`,
      result: geomPass ? '\\\\text{OK}' : '\\\\text{NG}',
      isPass: geomPass,
      suggestion: geomPass ? undefined : (copeEdgePass ? translate("sugGeom", lang) : (lang === 'fa' || lang === 'ar' ? 'فاصله پیچ تا لبه کفت‌زده (Cope) بسیار کم است.' : 'Bolt distance to coped edge is too small.')),
      codeReference: 'AISC 360-16 J3 / INBC 10'
    });`;

content = content.replace(geomOld, geomNew);
fs.writeFileSync('src/calculator.ts', content);
