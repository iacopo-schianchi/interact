import './Button.css';

/**
 *
 * @param {string} type - "outline" | "light" | "dark" | "accent"
 * @param {string} bsIcon - bootstrap icon name
 * @param {img} icon - img component for icon
 * @param {string} size - "large" for larger button
 */
export default function Button({
    text,
    type = 'outline',
    onClick,
    bsIcon,
    icon,
    iconAlignment = 'left',
    size = '',
    customStyles,
}) {
    let computedIcon = icon;
    if (bsIcon) {
        computedIcon = <i class={`bi bi-${bsIcon}`}></i>;
    }

    return (
        <button
            className={`button ${size} ${type}`}
            style={customStyles}
            onClick={onClick}
        >
            {iconAlignment === 'left' && computedIcon}
            {text}
            {iconAlignment === 'right' && computedIcon}
        </button>
    );
}
