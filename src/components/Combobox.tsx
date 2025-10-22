import { LoaderCircle } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface ComboboxProps<T> {
  placeholder: string;
  fetchOptions: (query: string, signal: AbortSignal) => Promise<T[]>;
  renderOption: (option: T, isSelected: boolean) => React.ReactNode;
  getOptionKey: (option: T) => string | number;
  onSelect: (option: T) => void;
  minQueryLength?: number;
  debounceDelay?: number;
  maxResults?: number;
  emptyMessage?: string;
  errorMessage?: string;
}

export default function Combobox<T>({
  placeholder,
  fetchOptions,
  renderOption,
  getOptionKey,
  onSelect,
  minQueryLength = 3,
  debounceDelay = 300,
  maxResults = 50,
  emptyMessage = 'No results found.',
  errorMessage = 'Failed to fetch results',
}: ComboboxProps<T>) {
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState<T[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const optionsRef = useRef<HTMLUListElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const cache = useRef(new Map<string, T[]>());

  const searchOptions = async (searchQuery: string) => {
    if (searchQuery.length < minQueryLength) {
      setOptions([]);
      setIsOpen(false);
      return;
    }

    if (cache.current.has(searchQuery)) {
      const cachedOptions = cache.current.get(searchQuery)!;
      setOptions(cachedOptions);
      setIsOpen(true);
      setIsLoading(false);
      setError(null);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setIsLoading(true);
    setError(null);
    setOptions([]);
    setSelectedIndex(-1);

    try {
      const results = await fetchOptions(
        searchQuery,
        abortControllerRef.current.signal
      );
      const limitedResults = results.slice(0, maxResults);

      cache.current.set(searchQuery, limitedResults);
      setOptions(limitedResults);
      setIsOpen(true);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        console.error(err);
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      searchOptions(query);
    }, debounceDelay);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (item: T) => {
    onSelect(item);
    setIsOpen(false);
    setSelectedIndex(-1);
  };

  useEffect(() => {
    if (selectedIndex >= 0 && optionsRef.current) {
      const selectedElement = optionsRef.current.children[
        selectedIndex
      ] as HTMLElement;
      selectedElement?.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < options.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && options[selectedIndex]) {
          handleSelect(options[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  };

  return (
    <div className="relative w-[320px]">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => query.length >= minQueryLength && setIsOpen(true)}
        onBlur={() => setTimeout(() => setIsOpen(false), 150)}
        type="text"
        className="border h-10 p-2 w-full rounded-lg bg-zinc-700 text-white"
        placeholder={placeholder}
        role="combobox"
        aria-autocomplete="list"
        aria-controls="options-list"
        aria-expanded={isOpen}
      />

      {isLoading && (
        <div className="absolute mt-1 w-full bg-zinc-700 rounded-lg h-16 flex items-center justify-center">
          <LoaderCircle className="animate-spin text-white" />
        </div>
      )}

      {error && (
        <div className="absolute mt-1 w-full bg-zinc-700 rounded-lg h-16 p-6 flex items-center justify-center text-white">
          {error}
        </div>
      )}

      {!error &&
        !isLoading &&
        options.length === 0 &&
        query.length >= minQueryLength &&
        isOpen && (
          <div className="absolute mt-1 w-full bg-zinc-700 rounded-lg h-16 p-6 flex items-center justify-center text-white">
            {emptyMessage}
          </div>
        )}

      {isOpen && options.length > 0 && (
        <ul
          ref={optionsRef}
          className="absolute mt-1 max-h-80 w-full overflow-y-auto rounded-lg bg-zinc-700 border border-zinc-600"
          role="listbox"
          id="options-list"
        >
          {options.map((option, index) => (
            <li
              key={getOptionKey(option)}
              onClick={() => handleSelect(option)}
              className={`w-full cursor-pointer transition-colors ${
                index === selectedIndex ? 'bg-zinc-800' : 'hover:bg-zinc-800'
              }`}
              role="option"
              aria-selected={index === selectedIndex}
            >
              {renderOption(option, index === selectedIndex)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}