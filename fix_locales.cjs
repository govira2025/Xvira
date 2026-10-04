const fs = require('fs');
let text = fs.readFileSync('src/locales.ts', 'utf8');

const lastPart = `
  };
};

  return dictionary[key]?.[lang] || key;
};
`;

const correctPart = `
  };

  return dictionary[key]?.[lang] || key;
};
`;

text = text.replace(lastPart.trim(), correctPart.trim());
// Or just do a regex replace for multiple "};" blocks
text = text.replace(/};\n};\n\n  return dictionary\[key\]\?\.\[lang\] \|\| key;\n};/g, '};\n\n  return dictionary[key]?.[lang] || key;\n};');

fs.writeFileSync('src/locales.ts', text);
