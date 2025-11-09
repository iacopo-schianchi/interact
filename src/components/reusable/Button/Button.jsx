import { forwardRef } from 'react';
import './Button.css';

/**
 *
 * @param {string} type - "outline" | "light" | "dark" | "accent"
 * @param {string} bsIcon - bootstrap icon name
 * @param {img} icon - img component for icon
 * @param {string} size - "large" for larger button
 */
const Button = forwardRef(
    (
        {
            text,
            type = 'outline',
            onClick,
            bsIcon,
            icon,
            iconAlignment = 'left',
            size = '',
            customStyles,
            disabled = false,
        },
        ref
    ) => {
        let computedIcon = icon;
        if (bsIcon) {
            computedIcon = <i className={`bi bi-${bsIcon}`}></i>;
        }

        return (
            <button
                ref={ref}
                className={`button ${size} ${type}`}
                style={customStyles}
                onClick={onClick}
                disabled={disabled}
            >
                {iconAlignment === 'left' && computedIcon}
                {text}
                {iconAlignment === 'right' && computedIcon}
            </button>
        );
    }
);

export default Button;
