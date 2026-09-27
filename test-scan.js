const fs = require('fs');
fetch('http://127.0.0.1:3000/api/scan-receipt', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    imageBase64: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z/C/HgAGgwJ/lK3Q6wAAAABJRU5ErkJggg==",
    mimeType: "image/png"
  })
}).then(res => res.json()).then(console.log).catch(console.error);
