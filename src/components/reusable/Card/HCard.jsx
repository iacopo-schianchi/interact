import './HCard.css';

/**
 * Horizontal card
 */
export default function HCard({
    style,
    children,
    onClick = () => {},
    classNames = '',
}) {
    return (
        <div className={`h-card ${classNames}`} style={style} onClick={onClick}>
            {children}
        </div>
    );
}
