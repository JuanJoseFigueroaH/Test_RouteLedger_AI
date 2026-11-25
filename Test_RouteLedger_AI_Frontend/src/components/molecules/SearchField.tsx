import { useState, type FormEvent } from 'react';
import { Button } from '../atoms/Button';

interface SearchFieldProps {
  onSearch: (query: string) => void;
  placeholder?: string;
  isLoading?: boolean;
  minLength?: number;
}

export function SearchField({
  onSearch,
  placeholder = 'Buscar...',
  isLoading = false,
  minLength = 2,
}: SearchFieldProps) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < minLength) {
      setError(`Mínimo ${minLength} caracteres`);
      return;
    }
    setError('');
    onSearch(trimmed);
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 items-start">
      <div className="flex-1">
        <input
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setError(''); }}
          placeholder={placeholder}
          className={`block w-full px-3 py-2 border rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm ${
            error ? 'border-red-300' : 'border-gray-300'
          }`}
          aria-label="Término de búsqueda"
          maxLength={100}
        />
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>
      <Button type="submit" size="md" isLoading={isLoading} disabled={isLoading}>
        Buscar
      </Button>
    </form>
  );
}
