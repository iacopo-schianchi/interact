import { useMeeting } from '../../../context/MeetingContext';
import { useModal } from '../../../context/ModalContext';
import { useUser } from '../../../context/UserContext';
import { auth } from '../../../firebase';
import {
    createMeeting,
    deleteMeeting,
    editMeetingDate,
    endMeeting,
} from '../../../requests/meetingRequests';
import { removeOfficer, signUpForEvent } from '../../../requests/userRequests';
import Button from '../../reusable/Button/Button';
import DateSelector from '../../reusable/DateSelector/DateSelector';
import EventCard from './EventCard';
import { v4 as uuidv4 } from 'uuid';
import './Events.css';
import AddEventModal from './modals/AddEventModal';

export default function OfficerEvents() {
    const {
        meetings,
        setMeetings,
        loading: loadingMeeting,
        error,
    } = useMeeting();
    const { user, loading: loadingUser } = useUser();

    if (loadingUser || loadingMeeting) return <p>Loading...</p>; // TODO: loading spinner
    if (error) return <p>Error: {error}</p>; // TODO: error modal
    if (!user) return <p>User not found</p>;
    if (!meetings) return <p>No meetings found</p>;

    return (
        <div className="page officer-events">
            <h1>Meetings</h1>
            <p>Add events under the meetings you want them to be visible in</p>
            {meetings?.map((meeting, i) => (
                <Meeting
                    meeting={meeting}
                    lastMeetingDate={i === 0 ? null : meetings[i - 1].date}
                    key={meeting.id}
                />
            ))}
            <CreateMeeting />
        </div>
    );
}

function Meeting({ meeting, lastMeetingDate }) {
    const { meetings, setMeetings } = useMeeting();
    const { user, setUser } = useUser();
    const { openModal, closeModal } = useModal();

    console.log(meetings);

    const dateObject = new Date(meeting.date);
    const meetingString = dateObject.toLocaleString('en-US', {
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    async function attend(event) {
        // add event to officer events list
        await signUpForEvent(meeting.id, event.id, auth.currentUser.uid, null);

        // add event to officer participation list in cache
        setUser((prevUser) => ({
            ...prevUser,
            meetings: {
                ...prevUser.meetings,
                [meeting.id]: {
                    ...prevUser.meetings[meeting.id],
                    events: {
                        ...prevUser.meetings[meeting.id].events,
                        [event.id]: { backup: false, cancelled: false },
                    },
                },
            },
        }));

        // add officer to participant list in cache
        setMeetings((prevMeetings) =>
            prevMeetings.map((pm) => {
                if (pm.id !== meeting.id) return pm;
                return {
                    ...pm,
                    events: pm.events.map((e) => {
                        if (e.id !== event.id) return e;
                        return {
                            ...e,
                            participants: e.participants.map((p) =>
                                p.id === user.id
                                    ? {
                                          ...p,
                                          name: auth.currentUser.displayName,
                                          officer: true,
                                      }
                                    : p
                            ),
                        };
                    }),
                };
            })
        );
    }

    async function cancel(event) {
        // removes in db
        await removeOfficer(meeting.id, event.id, auth.currentUser.uid);

        // remove event from officer participation list in cache
        setUser((prevUser) => {
            const prevMeetings = prevUser.meetings || {};
            const meetingEntry = prevMeetings[meeting.id] || {};
            const events = { ...(meetingEntry.events || {}) };
            delete events[event.id];
            return {
                ...prevUser,
                meetings: {
                    ...prevMeetings,
                    [meeting.id]: {
                        ...meetingEntry,
                        events,
                    },
                },
            };
        });

        // remove officer from participant list in cache
        setMeetings((prevMeetings) =>
            prevMeetings.map((pm) => {
                if (pm.id !== meeting.id) return pm;
                return {
                    ...pm,
                    events: pm.events.map((e) => {
                        if (e.id !== event.id) return e;
                        return {
                            ...e,
                            participants: e.participants.filter(
                                (p) => p.id !== auth.currentUser.uid
                            ),
                        };
                    }),
                };
            })
        );
    }

    function addEvent() {
        openModal(<AddEventModal meetingId={meeting.id} />);
    }

    function editEvent(event) {
        openModal(<AddEventModal meetingId={meeting.id} event={event} />);
    }

    async function onDeleteMeeting() {
        const success = await deleteMeeting(meeting.id);
        if (!success) alert('Error deleting meeting'); // TODO: error toasts

        deleteMeetingCache();
    }

    function deleteMeetingCache() {
        // remove meeting from cache
        setMeetings((prevMeetings) =>
            prevMeetings.filter((pm) => pm.id !== meeting.id)
        );

        setUser((prevUser) => {
            const { [meeting.id]: _, ...rest } = prevUser.meetings;
            console.log(meeting.id, rest);
            return {
                ...prevUser,
                meetings: rest,
            };
        });
    }

    function changeMeetingDate() {
        openModal(
            <DateSelector
                title="Choose a new date"
                defaultDate={new Date(meeting.date)}
                minDate={lastMeetingDate ? new Date(lastMeetingDate) : null}
                onSelected={async (newDate) => {
                    const { success, message, code } = await editMeetingDate(
                        meeting.id,
                        newDate.getTime()
                    );

                    if (code == 'no_longer_exists') {
                        // TODO: show toast error with msg
                        deleteMeetingCache();
                        closeModal();
                    }
                    if (!success) return;

                    setMeetings((prevMeetings) =>
                        prevMeetings.map((pm) =>
                            pm.id === meeting.id
                                ? { ...pm, date: newDate.getTime() }
                                : pm
                        )
                    );
                }}
            />
        );
    }

    async function onEndMeeting() {
        const { success, message, code } = await endMeeting(meeting.id);

        if (!success && code === 'no_longer_exists') {
            deleteMeetingCache();
            console.error(message);
            return;
        }

        setMeetings((prevMeetings) =>
            prevMeetings.map((pm) =>
                pm.id !== meeting.id ? pm : { ...pm, ended: true }
            )
        );
    }

    const notInProgressButtons = (
        <>
            <Button
                text="Change date"
                bsIcon="calendar"
                type="outline"
                onClick={changeMeetingDate}
            />
            <Button
                text="Delete meeting"
                bsIcon="trash"
                type="accent"
                onClick={onDeleteMeeting}
            />
        </>
    );

    const inProgressButtons = (
        <>
            <Button text="End meeting" type="dark" onClick={onEndMeeting} />
            <p>Meeting in progress...</p>
        </>
    );

    return (
        <div className="meeting-container">
            <h3>{meetingString}</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                {new Date(meeting.date) <= new Date() && !meeting.ended
                    ? inProgressButtons
                    : notInProgressButtons}
            </div>
            <div className="event-container">
                {meeting.events.map((event) => (
                    <EventCard
                        key={event.id}
                        event={event}
                        actions={
                            <>
                                {event.participants.find(
                                    (p) => p.id == auth.currentUser.uid
                                ) ? (
                                    <Button
                                        text="Don't attend"
                                        bsIcon="dash-circle"
                                        type="dark"
                                        onClick={() => cancel(event)}
                                    />
                                ) : (
                                    <Button
                                        text="Attend"
                                        bsIcon="circle"
                                        type="outline"
                                        onClick={() => attend(event)}
                                    />
                                )}
                                <Button
                                    text="Edit"
                                    bsIcon="pencil-square"
                                    type="outline"
                                    onClick={() => editEvent(event)}
                                />
                            </>
                        }
                    />
                ))}
                <Button
                    text="Add event"
                    bsIcon="plus"
                    type="outline"
                    onClick={addEvent}
                    customStyles={{ width: 'fit-content' }}
                />

                <hr></hr>
            </div>
        </div>
    );
}

function CreateMeeting() {
    const { meetings, setMeetings } = useMeeting();
    const { user, setUser } = useUser();
    const { openModal } = useModal();

    console.log(user);

    function addMeeting() {
        const lastMeeting = meetings[meetings.length - 1]
            ? new Date(meetings[meetings.length - 1].date)
            : new Date();
        const today = lastMeeting.getDay();

        let daysUntilTuesday = (2 - today + 7) % 7;
        if (daysUntilTuesday === 0) {
            daysUntilTuesday = 7;
        }

        const nextTuesday = new Date(lastMeeting);
        nextTuesday.setDate(lastMeeting.getDate() + daysUntilTuesday);
        nextTuesday.setHours(15, 20, 0, 0);
        openModal(
            <DateSelector
                title="Select a meeting date"
                onSelected={async (date) => {
                    const newUUID = uuidv4();
                    const success = await createMeeting(
                        date.getTime(),
                        newUUID
                    );

                    if (!success) {
                        alert('An error occurred while creating this meeting'); // TODO: error toasts
                        return;
                    }

                    setMeetings((prev) => [
                        ...prev,
                        {
                            id: newUUID,
                            date: date.getTime(),
                            ended: false,
                            events: [],
                        },
                    ]);

                    setUser((prev) => ({
                        ...prev,
                        meetings: {
                            ...prev.meetings,
                            [newUUID]: {
                                events: {},
                                preferences: [],
                            },
                        },
                    }));
                }}
                defaultDate={nextTuesday}
                minDate={lastMeeting}
            />
        );
    }

    return (
        <Button
            onClick={addMeeting}
            type="dark"
            bsIcon="plus"
            text="Add meeting"
        />
    );
}
