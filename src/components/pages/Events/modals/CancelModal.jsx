import './CancelModal.css';
import Modal from '../../../reusable/Modal/Modal.jsx';
import Button from '../../../reusable/Button/Button.jsx';

export default function CancelModal({ event, onConfirm }) {
    const startDateObj = new Date(event.startDate);
    const now = new Date();
    const diffHours = (startDateObj - now) / (1000 * 60 * 60);
    const within48Hours = diffHours < 48;
    const started = diffHours < 0;
    const finished = event.ended;

    const displayName = `${event.name}${
        event.shiftEventId ? ` (shift ${event.shift})` : ''
    }`;

    if (started)
        return (
            <Modal title={`Cancel for ${displayName}?`}>
                <p>
                    {finished
                        ? "You can't cancel for this event. It has already finished."
                        : "You can't cancel for this event. It has already started."}
                </p>
            </Modal>
        );

    const confirmButton = (
        <Button text="Confirm" type="accent" onClick={onConfirm} />
    );

    return (
        <Modal title={`Cancel for ${displayName}?`} actions={confirmButton}>
            <p>
                {within48Hours
                    ? 'Since there are less than 48 hours remaining, you will get a negative event if someone does not substitute you'
                    : 'Since there are more than 48 hours remaining, you will not get a negative event'}
            </p>
        </Modal>
    );
}
