import './TagButtonGroup.css';

export default function TagButtonGroup({ options, selected, setSelected }) {
    return (
        <div className="tag-button-group">
            {options.map((option) => (
                <button
                    className={`tag-button ${
                        option.id == selected ? 'selected' : ''
                    }`}
                    onClick={() => setSelected(option.id)}
                >
                    {option.text}
                </button>
            ))}
        </div>
    );
}
