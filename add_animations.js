import fs from 'fs';

let code = fs.readFileSync('src/App.tsx', 'utf8');

if (!code.includes("import { motion, AnimatePresence } from 'motion/react';")) {
  code = code.replace(
    /import React, { useState, useEffect, useRef } from 'react';/,
    `import React, { useState, useEffect, useRef } from 'react';\nimport { motion, AnimatePresence } from 'motion/react';`
  );
}

const mainStartRegex = /<main[\s\S]*?<div className="w-full max-w-\[1600px\] mx-auto p-3 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 text-slate-800 dark:text-slate-200 min-w-0">/;
const mainStartReplacement = `<main
          onScroll={handleMainScroll}
          className="flex-1 w-full max-w-full bg-slate-50 dark:bg-slate-950 overflow-y-auto overflow-x-hidden transition-colors pb-24 md:pb-6 min-w-0"
        >
          <div className="w-full max-w-[1600px] mx-auto p-3 sm:p-6 lg:p-8 text-slate-800 dark:text-slate-200 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="w-full space-y-5 sm:space-y-6"
              >`;

code = code.replace(mainStartRegex, mainStartReplacement);

const mainEndRegex = /          \)\}\n        <\/div><\/main>/;
const mainEndReplacement = `          )}
              </motion.div>
            </AnimatePresence>
        </div></main>`;

code = code.replace(mainEndRegex, mainEndReplacement);

fs.writeFileSync('src/App.tsx', code);
console.log('App.tsx updated for animations');
