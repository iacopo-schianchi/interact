import './Input.css';

/**
 * Input component
 */
export default function Input({
    label,
    placeholder,
    value,
    onChange,
    bsIcon,
    multiline = false,
    type = 'text',
}) {
    return (
        <div className="input-container">
            {label && <p>{label}</p>}
            {multiline ? (
                <textarea
                    placeholder={placeholder}
                    onChange={onChange}
                    className="input"
                >
                    {value}
                </textarea>
            ) : bsIcon ? (
                <div className="icon-input-container">
                    <i
                        className={`bi bi-${bsIcon}`}
                        style={{ display: 'flex', alignItems: 'center' }}
                    ></i>
                    <input
                        value={value}
                        type={type}
                        placeholder={placeholder}
                        className="icon-input"
                        onChange={onChange}
                    />
                </div>
            ) : (
                <input
                    value={value}
                    type={type}
                    placeholder={placeholder}
                    className="input"
                    onChange={onChange}
                />
            )}
        </div>
    );
}
