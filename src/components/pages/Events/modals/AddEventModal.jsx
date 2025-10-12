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
import ConfirmationModal from '../../../reusable/ConfirmationModal.jsx/ConfirmationModal';
import EditParticipationModal from './EditParticipationModal';
import { useToast } from '../../../../context/ToastContext';

export default function AddEventModal({
    meetingId,
    event = null,
    lastMeetingEvents,
}) {
    const [selectingDate, setSelectingDate] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [addingParticipant, setAddingParticipant] = useState(false);
    const { pushToast } = useToast();

    // restrictions state. ifNotIn: cannot be in prev event, ifIn: must be in prev event
    const [anyone, setAnyone] = useState(
        !event?.minEvents && !event?.ifNotIn && !event?.ifIn
    );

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
        ended: false,
        onlyBackup: true, // false = if they don't meet event/previous even requirements, they cannot sign up at all
        minEvents: 0,
        ifNotIn: null,
        ifIn: null,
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
            pushToast({
                title: 'Missing fields',
                body: `Please add ${requiredFieldsMissing.join(', ')}`,
                cancelMs: 10000,
                bsIcon: 'exclamation-circle-fill',
            });
            return;
        }

        const formattedEventData = {
            ...eventData,
            totalSpots: Number(eventData.totalSpots),
            eventCount: Number(eventData.eventCount),
            startDate: eventData.startDate.getTime(),
            endDate: eventData.endDate.getTime(),
            onlyBackup: anyone ? false : eventData.onlyBackup,
            minEvents: anyone ? 0 : Number(eventData.minEvents),
            ifNotIn: anyone ? null : eventData.ifNotIn,
            ifIn: anyone ? null : eventData.ifIn,
        };

        if (event) {
            const { success, message, code } = await editEvent(
                meetingId,
                formattedEventData,
                event.id
            );
            if (code == 'no_longer_exists') {
                // TODO: show toast with "message"
                closeModal();
            }
            if (!success) return;
        } else {
            const eventUUID = uuidv4();
            await createEvent(meetingId, formattedEventData, eventUUID);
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

    async function onDelete() {
        setConfirming(false);
        if (event) {
            await deleteEvent(meetingId, event.id);
        }
        closeModal();
        return;
    }

    if (confirming) {
        return (
            <ConfirmationModal
                onConfirm={onDelete}
                onCancel={() => setConfirming(false)}
            />
        );
    }

    function onUpdatedParticipants(participants, backups) {
        setEventData((prev) => ({
            ...prev,
            participants,
            backups,
        }));
    }

    if (addingParticipant) {
        return (
            <EditParticipationModal
                meetingId={meetingId}
                event={eventData}
                onClose={() => setAddingParticipant(false)}
                onUpdatedParticipants={onUpdatedParticipants}
            />
        );
    }

    const saveButton = <Button text="Save" onClick={onAdd} type="accent" />;
    const deleteButton = (
        <Button
            text="Delete"
            onClick={() => setConfirming(true)}
            type="outline"
            bsIcon="trash"
        />
    );

    return (
        <Modal
            title="Add event"
            actions={
                <>
                    {saveButton} {event && deleteButton}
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
                <hr></hr>
                <div className="participant-container"></div>
                <Button
                    text="Edit participants"
                    bsIcon="pencil-square"
                    type="dark"
                    onClick={() => setAddingParticipant(true)}
                />
                <div className="requirements-container">
                    <h4>Restrictions</h4>
                    <label>
                        <input
                            type="checkbox"
                            checked={anyone}
                            onChange={() => setAnyone((p) => !p)}
                        />
                        Anyone can sign up
                    </label>
                    {!anyone && (
                        <>
                            <label style={{ maxWidth: 400 }}>
                                <input
                                    type="checkbox"
                                    checked={eventData.onlyBackup}
                                    onChange={() =>
                                        setEventData((prev) => ({
                                            ...prev,
                                            onlyBackup: !prev.onlyBackup,
                                        }))
                                    }
                                />
                                Can sign up as backup otherwise
                            </label>
                            <Input
                                label="Required events"
                                placeholder="Minimum events to sign up"
                                type="number"
                                value={eventData.minEvents}
                                onChange={(e) =>
                                    handleChange('minEvents', e.target.value)
                                }
                            />
                            <label>
                                Must have done:{' '}
                                <select
                                    onChange={(e) =>
                                        handleChange(
                                            'ifIn',
                                            e.target.value !== 'none'
                                                ? e.target.value
                                                : null
                                        )
                                    }
                                    value={eventData.ifIn}
                                >
                                    <option value="none">Select event</option>
                                    {lastMeetingEvents &&
                                        lastMeetingEvents.map((e) => (
                                            <option value={e.id}>
                                                {e.name}
                                            </option>
                                        ))}
                                </select>{' '}
                                last week
                            </label>
                            <label>
                                Cannot have done:{' '}
                                <select
                                    onChange={(e) =>
                                        handleChange(
                                            'ifNotIn',
                                            e.target.value !== 'none'
                                                ? e.target.value
                                                : null
                                        )
                                    }
                                    value={eventData.ifNotIn}
                                >
                                    <option value="none">Select event</option>
                                    {lastMeetingEvents &&
                                        lastMeetingEvents.map((e) => (
                                            <option value={e.id}>
                                                {e.name}
                                            </option>
                                        ))}
                                </select>{' '}
                                last week
                            </label>
                        </>
                    )}
                </div>
            </div>
        </Modal>
    );
}
