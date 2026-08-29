import React, { useState } from 'react';
import { ERPState, Language } from '../types/erp';
import { Sparkles, Send, X, Bot, User, Loader2, Lightbulb } from 'lucide-react';

interface Props {
  data: ERPState;
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export const FleetAdvisorModal: React.FC<Props> = ({ data, isOpen, onClose, lang }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `Namaste! I am your **ARGO 4000 Gemini Fleet Advisor**. I have real-time access to your fleet telemetry, ${data.machines.length} heavy equipment assets, cashbook ledger, loan schedules, and staff roster. How can I assist your fleet operations today?`,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const quickPrompts = [
    'Analyze my fleet fuel efficiency and flag high consumption anomalies.',
    'What are my urgent RTO fitness, insurance, or service tasks due this month?',
    'Review my profit margin and partner dividend distributions.',
    'Suggest recommended rental rate for a new ARGO 4000 6-month highway project.',
  ];

  const handleSend = async (textToSend?: string) => {
    const prompt = textToSend || inputText;
    if (!prompt.trim() || isLoading) return;

    const newMsgs: Message[] = [...messages, { role: 'user', content: prompt }];
    setMessages(newMsgs);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/fleet-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          erpContext: data,
          language: lang,
        }),
      });

      const json = await response.json();
      if (json.reply) {
        setMessages([...newMsgs, { role: 'assistant', content: json.reply }]);
      } else {
        setMessages([
          ...newMsgs,
          {
            role: 'assistant',
            content:
              '⚠️ Fleet Advisor is currently working in local diagnostic mode. Make sure your GEMINI_API_KEY is configured in your project settings.',
          },
        ]);
      }
    } catch (err) {
      setMessages([
        ...newMsgs,
        {
          role: 'assistant',
          content:
            '⚠️ Failed to connect with the Fleet Advisor server. Please check your network or server status.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col h-[85vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-slate-900 text-white border-b border-slate-800">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold shadow shrink-0">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h3 className="text-xs sm:text-sm font-bold text-white truncate">Gemini Fleet AI Advisor</h3>
                <span className="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono font-semibold border border-blue-500/30 shrink-0">
                  Gemini 2.5 Flash
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-slate-400 truncate">
                Grounding against {data.machines.length} machines • {data.ledger.length} ledger txs
              </p>
            </div>
          </div>

          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chat History */}
        <div className="flex-1 p-3 sm:p-6 overflow-y-auto space-y-4 bg-slate-50">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 font-bold text-xs mt-1 shadow-sm">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl p-4 text-xs leading-relaxed shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white font-medium'
                    : 'bg-white border border-slate-200 text-slate-800 whitespace-pre-wrap'
                }`}
              >
                {msg.content}
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-slate-800 text-white flex items-center justify-center shrink-0 font-bold text-xs mt-1 border border-slate-700">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 text-slate-600 text-xs py-2">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span>Analyzing machinery telemetry & computing diagnostics...</span>
            </div>
          )}
        </div>

        {/* Quick Suggested Prompts */}
        <div className="px-6 py-2.5 bg-white border-t border-slate-200 flex items-center gap-2 overflow-x-auto">
          <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span className="text-[11px] font-semibold text-slate-500 shrink-0">Try asking:</span>
          {quickPrompts.map((qp, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(qp)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 whitespace-nowrap border border-slate-200 transition font-medium"
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 bg-white border-t border-slate-200 flex items-center gap-3"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask about machinery efficiency, EMI burdens, contract pricing, or maintenance..."
            className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={isLoading || !inputText.trim()}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
