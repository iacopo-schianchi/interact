import { useState } from 'react';
import { useModal } from '../../../context/ModalContext';
import Button from '../Button/Button';
import Modal from '../Modal/Modal';
import Calendar from './Calendar';
import './DateSelector.css';
import TimeSelector from './TimeSelector';

/**
 * Date selector with date and optional time prop
 */
export default function DateSelector({
    title = 'Select a date',
    onSelected,
    defaultDate = new Date(),
    selectTime = true,
    alwaysClose = true,
    minDate,
    onClose,
}) {
    const { closeModal } = useModal();
    const [selectedDate, setSelectedDate] = useState(defaultDate);

    function handleSelected() {
        onSelected?.(selectedDate);
        const closeAction = onClose ?? closeModal;
        closeAction();
    }

    function handleClose() {
        const action = onClose ?? closeModal;
        action();
    }

    const saveButton = (
        <Button text="Save" type="accent" onClick={handleSelected} />
    );

    return (
        <Modal
            title={title}
            actions={saveButton}
            onClose={handleClose}
            alwaysClose={alwaysClose}
        >
            <div className="date-picker-container">
                <Calendar
                    selectedDate={selectedDate}
                    setSelectedDate={setSelectedDate}
                    minDate={minDate}
                />
                {selectTime && (
                    <TimeSelector
                        time={selectedDate}
                        setTime={setSelectedDate}
                    />
                )}
            </div>
        </Modal>
    );
}
