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
    style = {},
}) {
    return (
        <div className="input-container" style={style}>
            {label && <p>{label}</p>}
            {multiline ? (
                <textarea
                    value={value}
                    placeholder={placeholder}
                    onChange={onChange}
                    className="input"
                />
            ) : bsIcon ? (
                <div className="icon-input-container" style={style}>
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
                    style={style}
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
