import './HCard.css';

/**
 * Horizontal card
 */
export default function HCard({ style, children }) {
    return (
        <div className="h-card" style={style}>
            {children}
        </div>
    );
}
