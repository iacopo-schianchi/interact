import { useMemo, useState, useEffect } from 'react';
import './CalendarEvents.css';
import { useModal } from '../../../context/ModalContext';
import { usePreferences } from '../../../context/PreferenceContext';
import EventModal from './modals/EventModal';

export default function CalendarEvents({
    events = {},
    minDate,
    maxDate,
    initialDate = new Date(),
}) {
    const [currentDate, setCurrentDate] = useState(
        new Date(
            initialDate.getFullYear(),
            initialDate.getMonth(),
            initialDate.getDate()
        )
    );
    const { openModal } = useModal();
    const { preferences } = usePreferences();
    const [view, setView] = useState('week'); // 'month' | 'week'
    const [isMobile, setIsMobile] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth < 1070 : false
    );

    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 1070);
        onResize();
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const daysInMonth = lastDayOfMonth.getDate();

    const startDay = firstDayOfMonth.getDay(); // 0 = Sunday

    const getKey = (d) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };

    const monthWeeks = useMemo(() => {
        const weeks = [];
        let dayCounter = 1 - startDay;
        for (let week = 0; week < 6; week++) {
            const days = [];
            for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
                const date = new Date(year, month, dayCounter);
                const inThisMonth =
                    dayCounter >= 1 && dayCounter <= daysInMonth;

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
        return weeks;
    }, [year, month, daysInMonth, startDay, minDate, maxDate]);

    const weekDays = useMemo(() => {
        const d = new Date(currentDate);
        const sunday = new Date(
            d.getFullYear(),
            d.getMonth(),
            d.getDate() - d.getDay()
        );
        const days = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date(
                sunday.getFullYear(),
                sunday.getMonth(),
                sunday.getDate() + i
            );
            const beforeMin =
                minDate && date < new Date(minDate.setHours(0, 0, 0, 0));
            const afterMax =
                maxDate && date > new Date(maxDate.setHours(0, 0, 0, 0));
            const disabled = beforeMin || afterMax;
            const inThisMonth = date.getMonth() === month;
            days.push({ date, inThisMonth, disabled });
        }
        return days;
    }, [currentDate, month, minDate, maxDate]);

    const weekRange = useMemo(() => {
        const start = weekDays[0]?.date;
        const end = weekDays[6]?.date;
        return start && end
            ? `${start.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
              })} - ${end.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
              })}`
            : currentDate.toDateString();
    }, [weekDays, currentDate]);

    const changeMonth = (amount) => {
        setCurrentDate(new Date(year, month + amount, 1));
    };

    const changeWeek = (amount) => {
        const d = new Date(currentDate);
        d.setDate(d.getDate() + amount * 7);
        setCurrentDate(new Date(d.getFullYear(), d.getMonth(), d.getDate()));
    };

    const monthName = currentDate.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
    });

    const weekdayNames = [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
    ];

    const eventsByDate = useMemo(() => {
        if (!events) return {};

        const map = {};

        if (Array.isArray(events)) {
            events.forEach((ev) => {
                console.log(ev);
                const d = ev.startDate ? new Date(ev.startDate) : null;
                if (!d || isNaN(d.getTime())) return;
                const key = getKey(d);
                if (!map[key]) map[key] = [];
                const pref = preferences?.find((p) => p.eventId === ev.id);
                map[key].push({
                    id: ev.id,
                    label: ev.name,
                    shift: ev.shift,
                    original: ev,
                    onClick: () => openModal(<EventModal event={ev} />),
                    prefRank: pref?.rank,
                });
            });
            return map;
        }

        Object.keys(events).forEach((key) => {
            let normalizedKey = key;
            const parsed = new Date(key);
            if (!isNaN(parsed.getTime())) normalizedKey = getKey(parsed);

            map[normalizedKey] = (events[key] || []).map((ev) => {
                const id = ev.id ?? ev.eventId;
                const label = ev.label ?? ev.name;
                const pref = preferences?.find((p) => p.eventId === id);
                return {
                    id,
                    label,
                    shift: ev.shift,
                    original: ev,
                    onClick: ev.onClick
                        ? ev.onClick
                        : () => openModal(<EventModal event={ev} />),
                    prefRank: pref?.rank,
                };
            });
        });

        return map;
    }, [events, preferences, openModal]);

    function renderDayCell(cell) {
        const key = getKey(cell.date);
        const dayNum = cell.date.getDate();
        const dayEvents = eventsByDate[key] || [];

        return (
            <td key={key} className={cell.inThisMonth ? '' : 'outside'}>
                <div
                    className={[
                        'calendar-day',
                        cell.disabled ? 'disabled' : '',
                    ].join(' ')}
                >
                    <div className="date-label">{dayNum}</div>
                    <div className="day-events">
                        {dayEvents.map((ev) => (
                            <button
                                key={ev.id}
                                className="event-btn"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    ev.onClick && ev.onClick(ev.original ?? ev);
                                }}
                            >
                                {ev.label}
                                <b>
                                    {ev.prefRank
                                        ? ` (${
                                              ev.prefRank > 0
                                                  ? ev.prefRank
                                                  : 'backup'
                                          })`
                                        : ''}
                                </b>
                                {ev.shift ? ` - shift ${ev.shift}` : ''}
                            </button>
                        ))}
                    </div>
                </div>
            </td>
        );
    }

    if (isMobile) {
        return (
            <MobileCalendarEvents
                weekDays={weekDays}
                eventsByDate={eventsByDate}
                changeWeek={changeWeek}
                currentDate={currentDate}
                getKey={getKey}
            />
        );
    }

    return (
        <div className="calendar-events">
            <div className="calendar-header">
                <div className="left-controls">
                    {view === 'month' ? (
                        <>
                            <button
                                onClick={() => changeMonth(-1)}
                                className="nav-btn"
                            >
                                <i className="bi bi-chevron-left"></i>
                            </button>
                            <button
                                onClick={() => changeMonth(1)}
                                className="nav-btn"
                            >
                                <i className="bi bi-chevron-right"></i>
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={() => changeWeek(-1)}
                                className="nav-btn"
                            >
                                <i className="bi bi-chevron-left"></i>
                            </button>
                            <button
                                onClick={() => changeWeek(1)}
                                className="nav-btn"
                            >
                                <i className="bi bi-chevron-right"></i>
                            </button>
                        </>
                    )}
                </div>

                <div className="title">
                    {view === 'month' ? monthName : weekRange}
                </div>

                <div className="right-controls">
                    <div className="view-toggle">
                        <button
                            className={view === 'month' ? 'active' : ''}
                            onClick={() => setView('month')}
                        >
                            Month
                        </button>
                        <button
                            className={view === 'week' ? 'active' : ''}
                            onClick={() => {
                                setView('week');
                                setCurrentDate(new Date());
                            }}
                        >
                            Week
                        </button>
                    </div>
                </div>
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
                    {view === 'month' ? (
                        monthWeeks.map((week, wi) => (
                            <tr key={wi}>
                                {week.map((cell) => renderDayCell(cell))}
                            </tr>
                        ))
                    ) : (
                        <tr className="week">
                            {weekDays.map((cell) => renderDayCell(cell))}
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

function MobileCalendarEvents({
    weekDays = [],
    eventsByDate = {},
    changeWeek,
    currentDate,
    getKey,
}) {
    const start = weekDays[0]?.date;
    const end = weekDays[6]?.date;

    const weekRange =
        start && end
            ? `${start.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
              })} - ${end.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
              })}`
            : currentDate.toDateString();

    return (
        <div className="mobile-calendar calendar-events">
            <div className="calendar-header">
                <div className="left-controls">
                    <button onClick={() => changeWeek(-1)} className="nav-btn">
                        <i className="bi bi-chevron-left"></i>
                    </button>
                </div>

                <div className="title">{weekRange}</div>

                <div className="right-controls">
                    <button onClick={() => changeWeek(1)} className="nav-btn">
                        <i className="bi bi-chevron-right"></i>
                    </button>
                </div>
            </div>

            <div
                className="mobile-week"
                style={{ display: 'flex', overflowX: 'auto' }}
            >
                {weekDays.map((cell) => {
                    const key = getKey(cell.date);
                    const dayNum = cell.date.getDate();
                    const dayLabel = cell.date.toLocaleDateString('en-US', {
                        weekday: 'short',
                    });
                    const dayEvents = eventsByDate[key] || [];

                    return (
                        <div
                            key={key}
                            className={[
                                'mobile-day',
                                cell.disabled ? 'disabled' : '',
                                cell.inThisMonth ? '' : 'outside',
                            ].join(' ')}
                            style={{
                                minWidth: 160,
                                padding: 8,
                                borderRight: '1px solid var(--muted)',
                            }}
                        >
                            <div className="mobile-day-header">
                                <div className="mobile-day-label">
                                    <strong>{dayLabel}</strong>
                                </div>
                                <div className="mobile-day-num">{dayNum}</div>
                            </div>

                            <div className="mobile-day-events">
                                {dayEvents.map((ev) => (
                                    <button
                                        key={ev.id}
                                        className="event-btn"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            ev.onClick &&
                                                ev.onClick(ev.original ?? ev);
                                        }}
                                        style={{
                                            display: 'block',
                                            marginBottom: 6,
                                            textAlign: 'left',
                                        }}
                                    >
                                        {`${ev.label}${
                                            ev.prefRank
                                                ? ` (${
                                                      ev.prefRank > 0
                                                          ? ev.prefRank
                                                          : 'backup'
                                                  })`
                                                : ''
                                        }${
                                            ev.shift
                                                ? ` - shift ${ev.shift}`
                                                : ''
                                        }`}
                                    </button>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
