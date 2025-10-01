import { useState } from 'react';
import Input from '../../../reusable/Input/Input';
import Modal from '../../../reusable/Modal/Modal';
import './AddEventModal.css';
import Button from '../../../reusable/Button/Button';
import DateSelector from '../../../reusable/DateSelector/DateSelector';
import TimeSelector from '../../../reusable/DateSelector/TimeSelector';
import { createEvent } from '../../../../requests/meetingRequests';
import { v4 as uuidv4 } from 'uuid';
import { useModal } from '../../../../context/ModalContext';
import { useMeeting } from '../../../../context/MeetingContext';

export default function AddEventModal({ meetingId }) {
    const [selectingDate, setSelectingDate] = useState(false);
    const defaultValues = {
        name: '',
        totalSpots: '',
        description: '',
        address: '',
        supervisors: '',
        eventCount: '1',
        startDate: null,
        endDate: null,
    };
    const [eventData, setEventData] = useState(defaultValues);
    const { closeModal } = useModal();
    const { meetings, setMeetings } = useMeeting();

    function onDateSelected(date) {
        handleChange('startDate', date);
        setSelectingDate(true);
    }

    async function onAdd() {
        const requiredFieldsMissing = [];
        const requiredFields = [
            { key: 'name', name: 'event name' },
            { key: 'totalSpots', name: 'total spots' },
            { key: 'address', name: 'location' },
            { key: 'startDate', name: 'start date' },
            { key: 'endDate', name: 'end time' },
        ];

        for (const requiredField of requiredFields) {
            if (
                eventData[requiredField.key] == defaultValues[requiredField.key]
            ) {
                requiredFieldsMissing.push(requiredField.name);
            }
        }

        if (eventData.eventCount == '')
            requiredFieldsMissing.push('event count');

        if (requiredFieldsMissing.length != 0) {
            // TODO: Add error toasts
            alert('Missing: ' + requiredFieldsMissing.join(', '));
            return;
        }

        const formattedEventData = {
            ...eventData,
            totalSpots: Number(eventData.totalSpots),
            eventCount: Number(eventData.eventCount),
            startDate: eventData.startDate.getTime(),
            endDate: eventData.endDate.getTime(),
        };

        const eventUUID = uuidv4();
        await createEvent(meetingId, formattedEventData, eventUUID);

        // Add to meeting cache
        const cacheEventData = {
            ...formattedEventData,
            id: eventUUID,
            participants: [],
            cancelled: [],
            backups: [],
        };

        setMeetings((prevMeetings) =>
            prevMeetings.map((pm) =>
                pm.id === meetingId
                    ? {
                          ...pm,
                          events: [...pm.events, cacheEventData].sort(
                              (a, b) => a.startDate - b.startDate
                          ),
                      }
                    : pm
            )
        );

        closeModal();
    }

    function handleChange(field, value) {
        if (field == 'startDate' && eventData.startDate != null) {
            const hours = eventData.endDate.getHours();
            const minutes = eventData.endDate.getMinutes();
            const newEnd = new Date(eventData.startDate.getTime());
            newEnd.setHours(hours);
            newEnd.setMinutes(minutes);

            setEventData((prev) => ({ ...prev, endDate: newEnd }));
        } else if (field == 'startDate') {
            setEventData((prev) => ({ ...prev, endDate: value }));
        }
        setEventData((prev) => ({ ...prev, [field]: value }));
    }

    if (selectingDate) {
        return (
            <DateSelector
                alwaysClose={false}
                title="When is the event?"
                onSelected={onDateSelected}
                onClose={() => setSelectingDate(false)}
                selectTime={false}
                defaultDate={eventData.startDate ?? new Date()}
            />
        );
    }

    const saveButton = <Button text="Save" onClick={onAdd} type="accent" />;

    return (
        <Modal
            title="Add event"
            actions={saveButton}
            closeByClickingOverlay={false}
        >
            <div className="add-meeting-container">
                <div className="input-row">
                    <Input
                        label="Name"
                        placeholder="Event name"
                        value={eventData.name}
                        onChange={(e) => handleChange('name', e.target.value)}
                    />
                    <Input
                        label="Spots"
                        placeholder="Total spots"
                        type="number"
                        value={eventData.totalSpots}
                        onChange={(e) =>
                            handleChange('totalSpots', e.target.value)
                        }
                    />
                </div>
                <div className="input-container">
                    <p>Date</p>
                    <button
                        className={`input-button ${
                            eventData.startDate ? 'selected' : ''
                        }`}
                        onClick={() => setSelectingDate(true)}
                    >
                        <i
                            className="bi bi-calendar"
                            style={{ paddingRight: 12 }}
                        ></i>
                        {eventData.startDate
                            ? eventData.startDate.toDateString()
                            : 'Select date'}
                    </button>
                </div>
                <div className="input-container">
                    <p>Time</p>
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                        }}
                    >
                        <TimeSelector
                            time={eventData.startDate}
                            setTime={(newTime) =>
                                handleChange('startDate', newTime)
                            }
                        />
                        <p>to</p>
                        <TimeSelector
                            time={eventData.endDate}
                            setTime={(newTime) =>
                                handleChange('endDate', newTime)
                            }
                        />
                    </div>
                </div>
                <Input
                    label="Description"
                    placeholder="Describe event"
                    multiline={true}
                    value={eventData.description}
                    onChange={(e) =>
                        handleChange('description', e.target.value)
                    }
                />
                <Input
                    label="Location"
                    bsIcon="geo-alt-fill"
                    placeholder="Event address"
                    value={eventData.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                />
                <Input
                    label="Supervisor"
                    placeholder="Event supervisor"
                    bsIcon="person"
                    value={eventData.supervisors}
                    onChange={(e) =>
                        handleChange('supervisors', e.target.value)
                    }
                />

                <Input
                    label="Event count"
                    placeholder="Events awarded"
                    value={eventData.eventCount}
                    type="number"
                    onChange={(e) => handleChange('eventCount', e.target.value)}
                />
            </div>
        </Modal>
    );
}
