import { useState } from 'react';
import './Calendar.css';

export default function Calendar({
    minDate = new Date(),
    maxDate,
    selectedDate,
    setSelectedDate,
}) {
    const [currentDate, setCurrentDate] = useState(selectedDate ?? new Date());

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const daysInMonth = lastDayOfMonth.getDate();

    const startDay = firstDayOfMonth.getDay(); // 0 = Sunday
    const weeks = [];
    let dayCounter = 1 - startDay;

    for (let week = 0; week < 6; week++) {
        const days = [];
        for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
            const date = new Date(year, month, dayCounter);
            const inThisMonth = dayCounter >= 1 && dayCounter <= daysInMonth;

            const beforeMin =
                minDate && date < new Date(minDate.setHours(0, 0, 0, 0));
            const afterMax =
                maxDate && date > new Date(maxDate.setHours(0, 0, 0, 0));
            const disabled = beforeMin || afterMax;

            days.push({ date, inThisMonth, disabled });
            dayCounter++;
        }
        weeks.push(days);
    }

    console.log(weeks);

    const changeMonth = (amount) => {
        setCurrentDate(new Date(year, month + amount, 1));
    };

    const handleSelect = (date, disabled) => {
        if (!disabled) {
            const newDate = new Date(date);
            if (selectedDate) {
                newDate.setHours(selectedDate.getHours());
                newDate.setMinutes(selectedDate.getMinutes());
            }
            setSelectedDate(newDate);
        }
    };

    const monthName = currentDate.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
    });

    const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return (
        <div className="calendar">
            <div className="calendar-header">
                <button onClick={() => changeMonth(-1)}>
                    <i
                        className="bi bi-chevron-left"
                        style={{ fontSize: 12 }}
                    ></i>
                </button>
                <div>{monthName}</div>
                <button onClick={() => changeMonth(1)}>
                    <i
                        className="bi bi-chevron-right"
                        style={{ fontSize: 12 }}
                    ></i>
                </button>
            </div>

            <table className="calendar-table">
                <thead>
                    <tr>
                        {weekdayNames.map((day) => (
                            <th key={day}>{day}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {weeks.map((week, weekIndex) => (
                        <tr key={weekIndex}>
                            {week.map((cell, dayIndex) => {
                                const isSelected =
                                    selectedDate &&
                                    cell.date.toDateString() ===
                                        selectedDate.toDateString();

                                return (
                                    <td key={dayIndex}>
                                        <button
                                            disabled={cell.disabled}
                                            className={[
                                                'calendar-day',
                                                cell.inThisMonth
                                                    ? ''
                                                    : 'outside',
                                                cell.disabled ? 'disabled' : '',
                                                isSelected ? 'selected' : '',
                                            ].join(' ')}
                                            onClick={() =>
                                                handleSelect(
                                                    cell.date,
                                                    cell.disabled
                                                )
                                            }
                                        >
                                            {cell.date.getDate()}
                                        </button>
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
