const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

const targetStr = `            </div>
        </section>`;

const replaceStr = `            </div>
          </div>
        </div>
      </div>
        </section>`;

code = code.replace(targetStr, replaceStr);
fs.writeFileSync('src/App.tsx', code);
