import { useModal } from '../../../context/ModalContext';
import './styles/Modal.css';

export default function Modal({
    title,
    children,
    actions,
    onClose,
    closeByClickingOverlay = true,
    alwaysClose = true,
    cancellable = true,
}) {
    const { closeModal } = useModal();

    function handleClose() {
        if (!cancellable) return;
        if (onClose && !alwaysClose) {
            onClose();
        } else if (onClose && alwaysClose) {
            closeModal();
            onClose();
        } else {
            closeModal();
        }
    }

    return (
        <div
            className="modal-overlay"
            onClick={() => {
                if (closeByClickingOverlay) handleClose();
            }}
        >
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <header className="modal-header">
                    <h2>{title}</h2>
                    {cancellable && (
                        <button className="close-button" onClick={handleClose}>
                            <i className="bi bi-x-lg"></i>
                        </button>
                    )}
                </header>
                <main className="modal-content">{children}</main>
                <footer className="modal-footer">{actions}</footer>
            </div>
        </div>
    );
}
