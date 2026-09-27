import fs from 'fs';

let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

// 1. Add state variables
const stateInsertion = `
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const searchInputRef = useRef<HTMLDivElement>(null);

  const searchSuggestions = useMemo(() => {
    const suggestions = new Set<string>();
    ledger.forEach(tx => {
      if (tx.partyName) suggestions.add(tx.partyName);
      if (tx.category) suggestions.add(tx.category);
    });
    return Array.from(suggestions).filter(Boolean);
  }, [ledger]);

  const filteredSuggestions = useMemo(() => {
    if (!searchQuery) return searchSuggestions.slice(0, 10);
    const lowerQ = searchQuery.toLowerCase();
    return searchSuggestions.filter(s => s.toLowerCase().includes(lowerQ)).slice(0, 10);
  }, [searchQuery, searchSuggestions]);

  // Handle click outside to close suggestions
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchInputRef.current && !searchInputRef.current.contains(event.target as Node)) {
        setShowSearchSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
`;

code = code.replace("  const [searchQuery, setSearchQuery] = useState<string>('');", stateInsertion);

// 2. Replace Search Input
const oldSearchInput = `            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(lang, 'Search ledger...')}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 placeholder:text-slate-400 w-36 sm:w-44"
              />
            </div>`;

const newSearchInput = `            {/* Search Input */}
            <div className="relative" ref={searchInputRef}>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setShowSearchSuggestions(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchSuggestions(true);
                }}
                placeholder={t(lang, 'Search ledger...')}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 placeholder:text-slate-400 w-36 sm:w-44"
              />
              {showSearchSuggestions && filteredSuggestions.length > 0 && (
                <div className="absolute top-full left-0 mt-1 w-full sm:w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 max-h-64 overflow-y-auto">
                  <div className="p-1">
                    {filteredSuggestions.map((suggestion, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          setSearchQuery(suggestion);
                          setShowSearchSuggestions(false);
                        }}
                        className="px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer transition-colors"
                      >
                        {suggestion}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>`;

code = code.replace(oldSearchInput, newSearchInput);

fs.writeFileSync('src/components/MasterLedger.tsx', code);
console.log('Search Autocomplete implemented');
