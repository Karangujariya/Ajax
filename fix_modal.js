import fs from 'fs';
let code = fs.readFileSync('src/components/SecurityBrandingModal.tsx', 'utf8');

const badChunk = `                  
                  {/* Theme Sync Toggle */}
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                        <Monitor className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">Cloud Theme Sync</h4>
                        <p className="text-xs text-slate-500">Force-persist this theme preference across all devices</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.syncThemeToCloud || false}
                        onChange={(e) => setFormData({ ...formData, syncThemeToCloud: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-12 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500 shadow-inner"></div>
                    </label>
                  </div>`;

code = code.replace(badChunk, "");

// Add it correctly after the grid
const gridEnd = `                    })}
                  </div>`;
                  
const replacement = `                    })}
                  </div>
                  
                  {/* Theme Sync Toggle */}
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                        <Monitor className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">Cloud Theme Sync</h4>
                        <p className="text-xs text-slate-500">Force-persist this theme preference across all devices</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.syncThemeToCloud || false}
                        onChange={(e) => setFormData({ ...formData, syncThemeToCloud: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-12 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500 shadow-inner"></div>
                    </label>
                  </div>`;

code = code.replace(gridEnd, replacement);
fs.writeFileSync('src/components/SecurityBrandingModal.tsx', code);
console.log('Fixed SecurityBrandingModal.tsx');
