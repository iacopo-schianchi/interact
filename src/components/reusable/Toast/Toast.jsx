import { useEffect, useState } from 'react';
import { useToast } from '../../../context/ToastContext';
import './Toast.css';

export default function Toast({ toastInfo }) {
    const { title, body, cancelMs, id, bsIcon } = toastInfo;
    const { consumeToast } = useToast();
    const [isFading, setIsFading] = useState(false);

    useEffect(() => {
        if (!cancelMs) return;

        const fadeDuration = 500;
        const fadeTimer = setTimeout(
            () => setIsFading(true),
            cancelMs - fadeDuration
        );

        const removeTimer = setTimeout(() => {
            consumeToast(id);
        }, cancelMs);

        return () => {
            clearTimeout(fadeTimer);
            clearTimeout(removeTimer);
        };
    }, [cancelMs, id, consumeToast]);

    return (
        <div className={`toast ${isFading ? 'fade-out' : ''}`}>
            <div className="header">
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    {bsIcon && <i className={`bi bi-${bsIcon}`}></i>}
                    <h4>{title}</h4>
                </div>
                <button
                    className="close-button"
                    onClick={() => consumeToast(id)}
                >
                    <i className="bi bi-x-lg"></i>
                </button>
            </div>
            <hr />
            <div className="body">
                <p>{body}</p>
            </div>
        </div>
    );
}
