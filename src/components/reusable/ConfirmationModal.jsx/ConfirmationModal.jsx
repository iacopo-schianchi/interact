import Button from '../Button/Button';
import Modal from '../Modal/Modal';
import './ConfirmationModal.css';

export default function ConfirmationModal({
    message = 'Are you sure?',
    bodyText = 'This action cannot be undone.',
    onConfirm,
    onCancel,
    confirmText = 'Yes',
}) {
    const confirmButton = (
        <Button text={confirmText} type="accent" onClick={onConfirm} />
    );

    return (
        <Modal
            title={message}
            actions={confirmButton}
            onClose={onCancel}
            alwaysClose={false}
        >
            <p>{bodyText}</p>
        </Modal>
    );
}
