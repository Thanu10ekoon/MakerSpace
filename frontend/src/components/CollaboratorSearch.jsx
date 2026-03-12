import { useState, useRef, useEffect } from 'react';
import api from '../api';

export default function CollaboratorSearch({ selected, onSelect, onRemove }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null);
  const timeoutRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (value) => {
    setQuery(value);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    if (value.length < 2) {
      setResults([]);
      setShowResults(false);
      return;
    }

    timeoutRef.current = setTimeout(async () => {
      try {
        const res = await api.get(
          `/users/search?q=${encodeURIComponent(value)}`
        );
        setResults(
          res.data.filter((u) => !selected.find((s) => s.id === u.id))
        );
        setShowResults(true);
      } catch {
        setResults([]);
      }
    }, 300);
  };

  return (
    <div ref={searchRef} className="collab-search">
      <input
        type="text"
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
        placeholder="Search users by name, email, or registration number..."
      />

      {showResults && results.length > 0 && (
        <div className="collab-search-results">
          {results.map((user) => (
            <div
              key={user.id}
              className="collab-search-item"
              onClick={() => {
                onSelect(user);
                setQuery('');
                setShowResults(false);
              }}
            >
              {user.first_name} {user.last_name} ({user.registration_number})
              &mdash; {user.department}
            </div>
          ))}
        </div>
      )}

      {selected.length > 0 && (
        <div className="chips mt-1">
          {selected.map((user) => (
            <span key={user.id} className="chip chip-removable">
              {user.first_name} {user.last_name}
              <span
                className="chip-remove"
                onClick={() => onRemove(user.id)}
              >
                &times;
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
