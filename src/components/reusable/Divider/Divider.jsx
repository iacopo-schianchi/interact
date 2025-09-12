import './Divider.css';

export default function Divider({ text }) {
    return text ? (
        <div className="divider-container">
            <div className="divider"></div>
            <p className="large">{text}</p>
            <div className="divider"></div>
        </div>
    ) : (
        <div className="divider"></div>
    );
}
