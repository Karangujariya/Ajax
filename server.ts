import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '20mb' }));

// Lazy Google GenAI Client
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return genAIClient;
}

// API Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Gemini Fleet & Financial Advisor Endpoints
const handleFleetAdvisor = async (req: express.Request, res: express.Response) => {
  try {
    const { prompt, fleetSummary, erpContext, language } = req.body;
    const ai = getGenAI();

    if (!ai) {
      const fallbackText = `[Offline Diagnostic Mode]\n• Fleet Assets: Monitoring active fleet machines & telemetry.\n• Diesel & HMR: Track L/hr to catch idling before diesel wastage exceeds budget.\n• Maintenance: Verify 250hr/500hr oil & filter replacements before heavy pouring schedules.\n• Receivables: Reconcile client invoices and advance deductions before disbursing monthly driver payroll.`;
      return res.status(200).json({
        fallback: true,
        text: fallbackText,
        reply: fallbackText,
      });
    }

    const langInstruction = language === 'gu'
      ? 'Respond in clear Gujarati (ગુજરાતી).'
      : language === 'hi'
      ? 'Respond in clear Hindi (हिन्दी).'
      : 'Respond in professional English.';

    const systemInstruction = `You are the chief fleet operations & financial controller AI for ARGO 4000 Heavy Machinery & Construction Fleet ERP.
${langInstruction}
Provide sharp, quantitative, professional advice tailored for concrete self-loading mixers, excavators, transit mixers, hydra cranes, and heavy construction equipment.
Address fuel efficiency (Liters/Hour or km/L), preventive maintenance schedules (oil/filter/hydraulic/tyres), contract profitability, driver payroll/advance deductions, EMI loan amortization, and partner equity dividends.
Be structured, clear, and actionable. Use bullet points and bold numbers.`;

    const contextPayload = erpContext || fleetSummary || {};
    const fullPrompt = `${systemInstruction}\n\nLive ERP Context Data:\n${JSON.stringify(contextPayload, null, 2)}\n\nUser Question/Request: ${prompt || 'Analyze current fleet status, fuel logs, upcoming maintenance, and revenue.'}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: fullPrompt,
    });

    const outputText = response.text || 'No response received from fleet advisor.';
    return res.json({ text: outputText, reply: outputText, fallback: false });
  } catch (error: any) {
    console.error('Error in fleet advisor API:', error);
    const errFallback = `[Fleet Diagnostic Summary]\n• Operational Efficiency: All tracked machines (ARGO 4000, Excavators, Cranes) are monitored.\n• Action Item: Review fuel entries and upcoming RTO fitness/insurance renewals.\n• Cashflow: Balance master ledger cash in hand against pending supplier & diesel payouts.`;
    return res.status(200).json({
      fallback: true,
      text: errFallback,
      reply: errFallback,
    });
  }
};

app.post('/api/gemini/advisor', handleFleetAdvisor);
app.post('/api/ai/fleet-advisor', handleFleetAdvisor);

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
