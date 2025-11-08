import { useState } from 'react';
import Input from '../Input/Input';
import './Autocomplete.css';

export default function Autocomplete({
    options,
    placeholder,
    onSelect,
    bsIcon,
}) {
    const [query, setQuery] = useState('');
    const [filtered, setFiltered] = useState([]);

    const handleChange = (val) => {
        setQuery(val);

        if (!val.trim()) {
            setFiltered([]);
            return;
        }

        const lowerVal = val.toLowerCase();
        const matches = options.filter((opt) =>
            opt.searchTerms.some((term) =>
                term?.toLowerCase()?.includes(lowerVal)
            )
        );
        setFiltered(matches.slice(0, 4));
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && filtered.length > 0) {
            onSelect(filtered[0]);
            setQuery('');
            setFiltered([]);
            e.preventDefault();
        }
    };

    return (
        <div className="autocomplete">
            <Input
                value={query}
                onChange={(e) => handleChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                bsIcon={bsIcon}
            />
            {filtered.length > 0 && (
                <ul className="autocomplete-list">
                    {filtered.map((opt, idx) => (
                        <li
                            key={idx}
                            className="autocomplete-item"
                            onClick={() => {
                                onSelect(opt);
                                setQuery('');
                                setFiltered([]);
                            }}
                        >
                            {opt.content}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
