import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '20mb' }));

// Lazy Gemini Client initialization to prevent crashes on startup if GEMINI_API_KEY is not immediately provided
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please set the Gemini API Key in the Settings/Secrets panel.');
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// API Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.post('/api/scan-receipt', async (req, res) => {
  try {
    const { imageBase64, mimeType } = req.body;
    if (!imageBase64 || !mimeType) {
      return res.status(400).json({ error: 'Missing imageBase64 or mimeType' });
    }

    const ai = getGeminiClient();

    const imagePart = {
      inlineData: {
        mimeType: mimeType,
        data: imageBase64.replace(/^data:image\/\w+;base64,/, ""),
      },
    };

    const textPart = {
      text: `Analyze this receipt or bill. Extract the date (YYYY-MM-DD), the total amount as a number, the vendor/party name, the transaction reference (e.g. UTR/Cheque/Invoice No) if present, and the likely category (e.g., 'FUEL', 'MAINTENANCE', 'PARTS', 'MISC'). 
      Return only JSON matching the schema.`,
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            date: {
              type: Type.STRING,
              description: "Date in YYYY-MM-DD format",
            },
            amount: {
              type: Type.NUMBER,
              description: "Total amount billed/paid",
            },
            partyName: {
              type: Type.STRING,
              description: "Vendor or Party Name",
            },
            referenceNo: {
              type: Type.STRING,
              description: "Invoice, bill, or payment reference number",
            },
            category: {
              type: Type.STRING,
              description: "Category of expense. Must be FUEL, MAINTENANCE, PARTS, or MISC",
            },
            narration: {
              type: Type.STRING,
              description: "A short description of the purchase",
            }
          },
          required: ["date", "amount", "partyName", "category", "narration"],
        },
      },
    });

    const data = JSON.parse(response.text || "{}");
    res.json(data);
  } catch (error: any) {
    console.error("Error scanning receipt:", error);
    res.status(500).json({ error: error?.message || "Failed to scan receipt" });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ARGO 4000 Fleet ERP server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
