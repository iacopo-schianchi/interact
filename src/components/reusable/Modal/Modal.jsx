import { useModal } from '../../../context/ModalContext';
import './styles/Modal.css';

export default function Modal({ title, children, actions, onClose }) {
    const { closeModal } = useModal();

    function handleClose() {
        closeModal();
        onClose?.();
    }

    return (
        <div className="modal-overlay" onClick={handleClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <header className="modal-header">
                    <h2>{title}</h2>
                    <button className="close-button" onClick={handleClose}>
                        <i className="bi bi-x-lg"></i>
                    </button>
                </header>
                <main className="modal-content">{children}</main>
                <footer className="modal-footer">{actions}</footer>
            </div>
        </div>
    );
}
