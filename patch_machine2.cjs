const fs = require('fs');
let content = fs.readFileSync('src/components/MachineQrModal.tsx', 'utf-8');

// Remove Cabin QR Sticker tab button
content = content.replace(/          <button\n            onClick=\{\(\) => setActiveTab\('sticker'\)\}[\s\S]*?Cabin QR Sticker\n          <\/button>\n/g, "");

// Replace grid-cols-1 md:grid-cols-3 with just grid-cols-1 if we want to remove the QR card, or better just remove the QR block
content = content.replace(/              \{\/\* QR Code Card \*\/\}[\s\S]*?<\/button>\n              <\/div>\n\n/g, "");

// Remove the md:col-span-2 space-y-4 wrapper if possible, or just let it be (since it might mess up if grid is kept)
// Let's replace md:col-span-2 with md:col-span-3 or remove it
content = content.replace(/<div className="grid grid-cols-1 md:grid-cols-3 gap-6">/g, '<div className="grid grid-cols-1 gap-6">');
content = content.replace(/<div className="md:col-span-2 space-y-4">/g, '<div className="space-y-4">');

// Remove Cabin Sticker Printable View
content = content.replace(/          \{\/\* Cabin Sticker Printable View \*\/\}[\s\S]*?        <\/div>\n\n        \{\/\* Modal Footer \*\/\}/g, "        <\/div>\n\n        {\/* Modal Footer *\/}");

// Remove `import { QrCode, ...` maybe not needed to remove but `downloadQrPng` in getTranslation might be removed or unused, let's leave it.
// Replace `printCabinSticker` button with `printSpecs`?
content = content.replace(/'printCabinSticker'/g, "'printSpecs'");

fs.writeFileSync('src/components/MachineQrModal.tsx', content);
