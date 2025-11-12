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
    onKeyDown = () => {},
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
                    onKeyDown={onKeyDown}
                />
            ) : bsIcon ? (
                <div className="icon-input-container" style={style}>
                    <i
                        className={`bi bi-${bsIcon}`}
                        style={{ display: 'flex', alignItems: 'center' }}
                    ></i>
                    <input
                        value={value}
                        onWheel={(e) => {
                            if (type == 'number') e.target.blur();
                        }}
                        type={type}
                        placeholder={placeholder}
                        className="icon-input"
                        onKeyDown={onKeyDown}
                        onChange={onChange}
                    />
                </div>
            ) : (
                <input
                    style={style}
                    value={value}
                    onWheel={(e) => {
                        if (type == 'number') e.target.blur();
                    }}
                    type={type}
                    placeholder={placeholder}
                    className="input"
                    onChange={onChange}
                    onKeyDown={onKeyDown}
                />
            )}
        </div>
    );
}
