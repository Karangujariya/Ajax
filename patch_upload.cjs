const fs = require('fs');
let content = fs.readFileSync('src/components/VoucherUploadZone.tsx', 'utf-8');

// Remove the import
content = content.replace("import { uploadDocument } from '../lib/storageService';\n", "");

// Replace the try/catch block with just using the dataUrl
content = content.replace(/      try \{\n        const response = await fetch\(processed\.dataUrl\);\n        const blob = await response\.blob\(\);\n        const uploadFile = new File\(\[blob\], processed\.fileName, \{ type: processed\.fileType \}\);\n        finalUrl = await uploadDocument\(uploadFile, 'vouchers'\);\n      \} catch \(err\) \{\n        console\.warn\('Firebase upload failed, using local Data URL', err\);\n      \}\n/g, "");

fs.writeFileSync('src/components/VoucherUploadZone.tsx', content);
