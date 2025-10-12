import './HCard.css';

/**
 * Horizontal card
 */
export default function HCard({ style, children, onClick = () => {} }) {
    return (
        <div className="h-card" style={style} onClick={onClick}>
            {children}
        </div>
    );
}
