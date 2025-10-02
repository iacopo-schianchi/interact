import { useState } from 'react';
import Input from '../../../reusable/Input/Input';
import Modal from '../../../reusable/Modal/Modal';
import './AddEventModal.css';
import Button from '../../../reusable/Button/Button';
import DateSelector from '../../../reusable/DateSelector/DateSelector';
import TimeSelector from '../../../reusable/DateSelector/TimeSelector';
import {
    createEvent,
    deleteEvent,
    editEvent,
} from '../../../../requests/meetingRequests';
import { v4 as uuidv4 } from 'uuid';
import { useModal } from '../../../../context/ModalContext';
import { useMeeting } from '../../../../context/MeetingContext';
import { useUser } from '../../../../context/UserContext';

export default function AddEventModal({ meetingId, event = null }) {
    const [selectingDate, setSelectingDate] = useState(false);

    // edit event if != null
    let defaultValues = {
        name: '',
        totalSpots: '',
        description: '',
        address: '',
        supervisors: '',
        eventCount: '1',
        startDate: null,
        endDate: null,
    };

    if (event != null) {
        defaultValues = {
            ...event,
            totalSpots: String(event.totalSpots),
            eventCount: String(event.eventCount),
            startDate: new Date(event.startDate),
            endDate: new Date(event.endDate),
        };
    }

    const [eventData, setEventData] = useState(defaultValues);
    const { closeModal } = useModal();
    const { setMeetings } = useMeeting();
    const { setUser } = useUser();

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
                eventData[requiredField.key] == '' ||
                eventData[requiredField.key] == null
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

        if (event) {
            const { success, message, code } = await editEvent(
                meetingId,
                formattedEventData,
                event.id
            );
            if (code == 'no_longer_exists') {
                // TODO: show toast with "message"
                deleteEventCache();
                closeModal();
            }
            if (!success) return;
            // Change meeting cache
            const cacheEventData = {
                ...formattedEventData,
                id: event.id,
                participants: event.participants,
                cancelled: event.cancelled,
                backups: event.backups,
            };

            setMeetings((prevMeetings) =>
                prevMeetings.map((pm) =>
                    pm.id === meetingId
                        ? {
                              ...pm,
                              events: pm.events
                                  .map((e) =>
                                      e.id === event.id ? cacheEventData : e
                                  )
                                  .sort((a, b) => a.startDate - b.startDate),
                          }
                        : pm
                )
            );
        } else {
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
        }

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

    function deleteEventCache() {
        // remove from meetings
        setMeetings((prevMeetings) =>
            prevMeetings.map((pm) =>
                pm.id === meetingId
                    ? {
                          ...pm,
                          events: pm.events.filter((e) => e.id !== event.id),
                      }
                    : pm
            )
        );

        // remove from user
        setUser((prevUser) => {
            const prevMeetings = prevUser.meetings || {};
            const meetingEntry = prevMeetings[meetingId] || {};
            const events = { ...(meetingEntry.events || {}) };
            delete events[event.id];
            return {
                ...prevUser,
                meetings: {
                    ...prevMeetings,
                    [meetingId]: {
                        ...meetingEntry,
                        events,
                    },
                },
            };
        });
    }

    async function onDelete() {
        if (event) {
            await deleteEvent(meetingId, event.id);

            deleteEventCache();
        }
        closeModal();
        return;
    }

    const saveButton = <Button text="Save" onClick={onAdd} type="accent" />;
    const deleteButton = (
        <Button
            text="Delete"
            onClick={onDelete}
            type="outline"
            bsIcon="trash"
        />
    );

    return (
        <Modal
            title="Add event"
            actions={
                <>
                    {saveButton} {deleteButton}
                </>
            }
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
