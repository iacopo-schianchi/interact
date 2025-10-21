import './Spinner.css';

export default function Spinner({ text, size = 50 }) {
    return (
        <div className="loading-container">
            <div className="loading-wrapper">
                <div
                    className="loading-spinner"
                    style={{
                        width: size,
                        height: size,
                    }}
                />
                {text && <p className="loading-text">{text}</p>}
            </div>
        </div>
    );
}
