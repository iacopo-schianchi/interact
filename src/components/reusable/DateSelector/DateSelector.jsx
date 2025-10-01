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
    minDate,
}) {
    const { closeModal } = useModal();
    const [selectedDate, setSelectedDate] = useState(defaultDate);

    function handleSelected() {
        onSelected?.(selectedDate);
        closeModal();
    }

    const saveButton = (
        <Button text="Save" type="accent" onClick={handleSelected} />
    );

    return (
        <Modal title={title} actions={saveButton}>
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
