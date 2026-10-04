#!/bin/bash
sed -i '/handleAutoDesign();/a\
      if (spacingMode !== "auto") setSpacingMode("auto");' src/App.tsx
