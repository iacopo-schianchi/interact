import { useState } from 'react';
import './TimeSelector.css';

export default function TimeSelector({ time, setTime }) {
    time = time ?? new Date();
    const hours24 = time.getHours();
    const minutes = time.getMinutes();
    const period = hours24 >= 12 ? 'PM' : 'AM';
    const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;

    const [hourInput, setHourInput] = useState('');
    const [minuteInput, setMinuteInput] = useState('');
    const [isEditingHour, setIsEditingHour] = useState(false);
    const [isEditingMinute, setIsEditingMinute] = useState(false);

    const handleHourFocus = (e) => {
        e.target.select();
        setIsEditingHour(true);
        setHourInput(String(hours12).padStart(2, '0'));
    };

    const handleMinuteFocus = (e) => {
        e.target.select();
        setIsEditingMinute(true);
        setMinuteInput(String(minutes).padStart(2, '0'));
    };

    const handleHourChange = (e) => {
        const value = e.target.value;
        if (value === '' || /^\d{0,2}$/.test(value)) {
            setHourInput(value);
        }
    };

    const handleMinuteChange = (e) => {
        const value = e.target.value;
        if (value === '' || /^\d{0,2}$/.test(value)) {
            setMinuteInput(value);
        }
    };

    const handleHourBlur = () => {
        setIsEditingHour(false);
        let num = Number(hourInput);

        if (isNaN(num) || num < 1) num = 1;
        if (num > 12) num = 12;

        let newHours = num % 12;
        if (period === 'PM') newHours += 12;
        const updated = new Date(time);
        updated.setHours(newHours);
        setTime(updated);
    };

    const handleMinuteBlur = () => {
        setIsEditingMinute(false);
        let num = Number(minuteInput);

        if (isNaN(num) || num < 0) num = 0;
        if (num > 59) num = 59;

        const updated = new Date(time);
        updated.setMinutes(num);
        setTime(updated);
    };

    const handlePeriodChange = (newPeriod) => {
        let updated = new Date(time);
        let currentHours = updated.getHours();

        if (newPeriod === 'AM' && currentHours >= 12) {
            updated.setHours(currentHours - 12);
        } else if (newPeriod === 'PM' && currentHours < 12) {
            updated.setHours(currentHours + 12);
        }

        setTime(updated);
    };

    const displayHour = isEditingHour
        ? hourInput
        : String(hours12).padStart(2, '0');
    const displayMinute = isEditingMinute
        ? minuteInput
        : String(minutes).padStart(2, '0');

    return (
        <div className="timepicker">
            <input
                type="text"
                value={displayHour}
                onChange={handleHourChange}
                onFocus={handleHourFocus}
                onBlur={handleHourBlur}
                maxLength={2}
                className="time-input"
            />
            <span className="colon">:</span>
            <input
                type="text"
                value={displayMinute}
                onChange={handleMinuteChange}
                onFocus={handleMinuteFocus}
                onBlur={handleMinuteBlur}
                maxLength={2}
                className="time-input"
            />
            <div className="period-toggle">
                <button
                    className={`period-button ${
                        period === 'AM' ? 'active' : ''
                    }`}
                    onClick={() => handlePeriodChange('AM')}
                >
                    AM
                </button>
                <button
                    className={`period-button ${
                        period === 'PM' ? 'active' : ''
                    }`}
                    onClick={() => handlePeriodChange('PM')}
                >
                    PM
                </button>
            </div>
        </div>
    );
}
