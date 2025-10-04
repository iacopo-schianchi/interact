import './Events.css';
import { useMeeting } from '../../../context/MeetingContext';
import { auth } from '../../../firebase';
import { useEffect, useState } from 'react';
import Button from '../../reusable/Button/Button';
import EventCard from './EventCard';
import { usePreferences } from '../../../context/PreferenceContext';
import { isEqual } from 'lodash';
import { useModal } from '../../../context/ModalContext';
import ReorderEventModal from './modals/ReorderEventModal';
import CancelModal from './modals/CancelModal';
import NotifyModal from './modals/NotifyModal';
import { useUser } from '../../../context/UserContext';
import SignUpModal from './modals/SignUpModal';
import EditFriendsModal from './modals/EditFriendsModal';

export default function MemberEvents() {
    const { meetings, setMeetings, loading, error } = useMeeting();
    const { user } = useUser();
    const [pageContent, setPageContent] = useState();

    useEffect(() => {
        if (!meetings || !meetings?.[0] || !user.meetings) return;
        const events = meetings[0].events;

        if (meetings[0].ended) {
            setPageContent(
                <>
                    <h1 style={{ marginBottom: 20 }}>Your events</h1>
                    {(events?.length ?? 0) > 0 ? (
                        <YourEvents
                            events={events}
                            userEvents={user.meetings[meetings[0].id].events}
                            setMeetings={setMeetings}
                            meetingId={meetings[0].id}
                        />
                    ) : (
                        <p>No events for this meeting</p>
                    )}
                    <h1 style={{ marginBottom: 20, marginTop: 40 }}>
                        Open events
                    </h1>
                    {(events?.length ?? 0) > 0 && (
                        <OpenEvents events={events} setMeetings={setMeetings} />
                    )}
                </>
            );
            return;
        }
        setPageContent(
            <>
                <h1 style={{ marginBottom: 20 }}>Choose your events</h1>
                {(events?.length ?? 0) > 0 ? (
                    <WeeklyEvents events={events} setMeetings={setMeetings} />
                ) : (
                    <p>No events for this meeting</p>
                )}
            </>
        );
        // TODO: show in-meeting events
    }, [meetings]);

    return (
        <div className="page">
            {loading && <p>Loading events...</p>}
            {meetings && pageContent}
            {error && <p>Error: {error}</p>}
        </div>
    );
}

/**
 * Shows events signed up
 *
 * TODO: show cancelled events
 */
function YourEvents({ events, userEvents, meetingId }) {
    const { openModal, closeModal } = useModal();

    function onCancel(event) {
        closeModal();
        openModal(<NotifyModal event={event} meetingId={meetingId} />);
    }

    function cancelEvent(event) {
        openModal(
            <CancelModal event={event} onConfirm={() => onCancel(event)} />
        );
    }

    const renderedEvents = events
        .filter(
            (event) =>
                userEvents?.[event.id] &&
                userEvents[event.id].cancelled == false &&
                userEvents[event.id].backup == false
        )
        .map((event) => (
            <EventCard
                key={event.id}
                event={event}
                actions={
                    <Button
                        text="Cancel"
                        bsIcon="dash-circle"
                        type="dark"
                        onClick={() => cancelEvent(event)}
                    />
                }
            />
        ));

    return (
        <div className="event-container">
            {renderedEvents.length > 0 ? (
                renderedEvents
            ) : (
                <p>You have no events.</p>
            )}
        </div>
    );
}

/**
 * Shows open events
 */
function OpenEvents({ events }) {
    const { openModal } = useModal();

    function signUp(event) {
        // TODO: show modal to send message to officers, P/VP, sponsor
        openModal(<SignUpModal event={event} />);
    }

    const renderedEvents = events
        .filter((event) => {
            if (
                event.participants.some(
                    (participant) => participant.id == auth.currentUser.uid
                )
            ) {
                return false;
            }
            if (
                event.backups.some(
                    (backups) => backups.id === auth.currentUser.uid
                ) &&
                event.participants.length < event.totalSpots
            ) {
                return true;
            }
            if (
                event.participants.length + event.backups.length <
                event.totalSpots
            ) {
                return true;
            }
        })
        .map((event) => (
            <EventCard
                key={event.id}
                event={{
                    ...event,
                    name: `${event.name} (${
                        event.totalSpots - event.participants.length
                    } open spot)`,
                }}
                actions={
                    <Button
                        text="Sign up"
                        bsIcon="person-plus"
                        type="dark"
                        onClick={() => signUp(event)}
                    />
                }
            />
        ));

    return (
        <div className="event-container">
            {renderedEvents.length > 0 ? (
                renderedEvents
            ) : (
                <p>No open events.</p>
            )}
        </div>
    );
}

/**
 * Shows weekly events to be selected
 */
function WeeklyEvents({ events }) {
    const { preferences, setPreferences, updatePreferences, lastSave } =
        usePreferences();
    const { openModal } = useModal();

    useEffect(() => {
        const handleBeforeUnload = (event) => {
            if (!isEqual(preferences, lastSave)) {
                event.preventDefault();
                return (event.returnValue =
                    'Leaving now will lose your changes to your preferences. Save before leaving');
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, []);

    function addEvent(eventId) {
        setPreferences((prev) => [
            ...prev,
            {
                eventId,
                rank: preferences.length + 1,
                friends: [],
                email: auth.currentUser.email,
                name: auth.currentUser.displayName,
            },
        ]);
    }

    function removeEvent(eventId) {
        setPreferences((prev) => {
            const updated = prev.filter(
                (preference) => preference.eventId !== eventId
            );

            const ranked = updated.map((pref, idx) => ({
                ...pref,
                rank: idx + 1,
            }));

            return ranked;
        });
    }

    function undoChanges() {
        setPreferences(lastSave);
    }

    return (
        <div className="event-container">
            {!isEqual(preferences, lastSave) && (
                <>
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                        <Button
                            text="Save preferences"
                            bsIcon="floppy"
                            type="dark"
                            onClick={updatePreferences}
                            customStyles={{ width: 'fit-content' }}
                        />

                        <Button
                            text="Undo changes"
                            bsIcon="arrow-counterclockwise"
                            type="outline"
                            onClick={undoChanges}
                            customStyles={{ width: 'fit-content' }}
                        />
                    </div>
                    <p style={{ marginBottom: 20 }}>
                        * You must save your preferences to apply changes.
                    </p>
                </>
            )}

            {events.map((event) => {
                const eventPref = preferences?.find(
                    (preference) => preference.eventId === event.id
                );

                return (
                    <EventCard
                        key={event.id}
                        event={event}
                        actions={
                            eventPref ? (
                                [
                                    <Button
                                        text="Remove"
                                        bsIcon="dash-circle"
                                        type="dark"
                                        onClick={() => removeEvent(event.id)}
                                    />,
                                    <Button
                                        text={`Reorder (${eventPref.rank})`}
                                        bsIcon="list-ol"
                                        type="outline"
                                        onClick={() =>
                                            openModal(
                                                <ReorderEventModal
                                                    preferences={preferences}
                                                    setPreferences={
                                                        setPreferences
                                                    }
                                                    events={events}
                                                />
                                            )
                                        }
                                    />,

                                    <Button
                                        text="Edit friends"
                                        bsIcon="pencil-square"
                                        type="outline"
                                        onClick={() =>
                                            openModal(
                                                <EditFriendsModal
                                                    eventId={event.id}
                                                    preferences={preferences}
                                                    setPreferences={
                                                        setPreferences
                                                    }
                                                />
                                            )
                                        }
                                    />,
                                ]
                            ) : (
                                <Button
                                    text="Select"
                                    bsIcon="circle"
                                    type="outline"
                                    onClick={() => addEvent(event.id)}
                                />
                            )
                        }
                    />
                );
            })}
        </div>
    );
}
