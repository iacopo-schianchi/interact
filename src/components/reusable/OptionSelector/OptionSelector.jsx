import './OptionSelector.css';

/**
 * A reusable option selector component.
 * @param {array} options - Array of objects with id and content (rendered in the button) properties
 */

export default function OptionSelector({ options, selectedId, setSelectedId }) {
    return (
        <div className="option-selector">
            {options.map(({ id, children }) => (
                <button
                    key={id}
                    className={`option-button ${
                        selectedId == id ? 'selected' : ''
                    }`}
                    onClick={() => setSelectedId(id)}
                >
                    {children}
                </button>
            ))}
        </div>
    );
}
