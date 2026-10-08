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
import { meetsEventRequirements } from '../../../utils/helpers';
import AssignmentModal from '../EventAssignment/AssignmentModal';
import Spinner from '../../reusable/Spinner/Spinner';
import CalendarEvents from './CalendarEvents';

export default function MemberEvents() {
    const { meetings, setMeetings, loading, error } = useMeeting();
    const { user } = useUser();
    const [pageContent, setPageContent] = useState();

    const currentMeeting = meetings ? meetings[meetings.length - 1] : null;
    const lastMeeting = meetings?.length > 0 ? meetings[0] : null;

    useEffect(() => {
        if (
            !meetings ||
            !currentMeeting ||
            !user.meetings ||
            !user?.statsConfig
        )
            return;
        const events = currentMeeting?.events?.filter((e) => !e.ended);

        if (!user.meetings[currentMeeting.id]) {
            return;
        }

        if (currentMeeting.ended) {
            setPageContent(
                <>
                    <h1 style={{ marginBottom: 20 }}>Your events</h1>
                    {(events?.length ?? 0) > 0 ? (
                        <YourEvents
                            events={events}
                            userEvents={user.meetings[currentMeeting.id].events}
                            setMeetings={setMeetings}
                            meeting={currentMeeting}
                        />
                    ) : (
                        <p>No events for this meeting</p>
                    )}
                    <h1 style={{ marginBottom: 20, marginTop: 40 }}>
                        Open events
                    </h1>
                    {(events?.length ?? 0) > 0 && (
                        <OpenEvents
                            events={events}
                            setMeetings={setMeetings}
                            meeting={currentMeeting}
                        />
                    )}
                </>,
            );
            return;
        }

        if (
            user?.statsConfig?.requireAttendance &&
            currentMeeting.attendance &&
            !currentMeeting.attendance.includes(auth.currentUser.uid)
        ) {
            setPageContent(
                <>
                    <h1>You can only sign up for events at the meeting.</h1>
                    <p style={{ marginTop: 10 }}>
                        If you are at the meeting, make sure you added yourself
                        to the attendance list.
                    </p>
                </>,
            );
            return;
        }

        setPageContent(
            <>
                <h1 style={{ marginBottom: 20 }}>Choose your events</h1>
                {(events?.length ?? 0) > 0 ? (
                    <WeeklyEvents
                        events={events}
                        lastMeeting={lastMeeting}
                        userStatistics={
                            user?.allUserStatistics?.[auth.currentUser.uid]
                        }
                        meeting={currentMeeting}
                    />
                ) : (
                    <p>No events for this meeting</p>
                )}
            </>,
        );
    }, [meetings, user]);

    return (
        <div className="page">
            {loading && <Spinner text="Loading events..." />}
            {meetings && pageContent}
            {error && <p>Error: {error}</p>}
        </div>
    );
}

/**
 * Shows events signed up
 */
function YourEvents({ events, userEvents, meeting }) {
    const { openModal, closeModal } = useModal();
    const meetingId = meeting.id;

    function onCancel(event) {
        closeModal();
        openModal(<NotifyModal event={event} meetingId={meetingId} />);
    }

    function cancelEvent(event) {
        openModal(
            <CancelModal event={event} onConfirm={() => onCancel(event)} />,
        );
    }

    const renderedEvents = events
        .filter(
            (event) =>
                userEvents?.[event.id] &&
                userEvents[event.id].cancelled == false &&
                userEvents[event.id].backup == false,
        )
        .map((eventIn) => {
            let lastShift = eventIn;

            if (eventIn.shiftEventId) {
                meeting.events
                    .filter(
                        (event) => event.shiftEventId === eventIn.shiftEventId,
                    )
                    .forEach((e) => {
                        if (e.shift > lastShift.shift) lastShift = e;
                    });
            }
            const event = eventIn.shiftEventId
                ? {
                      ...eventIn,
                      shiftCount: lastShift.shift,
                  }
                : eventIn;

            return (
                <EventCard
                    key={event.id}
                    event={event}
                    // actions={
                    //     <Button
                    //         text="Cancel"
                    //         bsIcon="dash-circle"
                    //         type="dark"
                    //         onClick={() => cancelEvent(event)}
                    //     />
                    // }
                />
            );
        });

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
function OpenEvents({ events, meeting }) {
    const { openModal } = useModal();

    function signUp(event) {
        openModal(<SignUpModal event={event} />);
    }

    const renderedEvents = events
        .filter((event) => {
            if (
                event?.participants?.some(
                    (participant) => participant.id == auth.currentUser.uid,
                )
            ) {
                return false;
            }
            if (
                event?.participants?.length < event?.totalSpots &&
                event?.startDate > Date.now()
            ) {
                return true;
            }
        })
        .map((eventIn) => {
            let lastShift = eventIn;

            if (eventIn.shiftEventId) {
                meeting?.events
                    ?.filter(
                        (event) => event.shiftEventId === eventIn.shiftEventId,
                    )
                    .forEach((e) => {
                        if (e.shift > lastShift.shift) lastShift = e;
                    });
            }
            const event = eventIn.shiftEventId
                ? {
                      ...eventIn,
                      shiftCount: lastShift.shift,
                  }
                : eventIn;

            let displayName = event.name;
            const openSpots = event.totalSpots - event.participants.length;
            displayName += ` (${openSpots} open ${
                openSpots === 1 ? 'spot' : 'spots'
            })`;

            return (
                <EventCard
                    key={event.id}
                    event={{
                        ...event,
                        name: displayName,
                    }}
                    // actions={
                    //     <Button
                    //         text="Sign up"
                    //         bsIcon="person-plus"
                    //         type="dark"
                    //         onClick={() => signUp(event)}
                    //     />
                    // }
                />
            );
        });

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
function WeeklyEvents({ events, lastMeeting, userStatistics, meeting }) {
    const { preferences, setPreferences, updatePreferences, lastSave } =
        usePreferences();
    const { refetchPreferences } = useMeeting();
    const { openModal } = useModal();
    const { user } = useUser();
    const [view, setView] = useState('list'); // "list" | "calendar"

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
                rank: preferences.filter((p) => p.rank != -1).length + 1,
                friends: [],
                email: auth.currentUser.email,
                name: auth.currentUser.displayName,
            },
        ]);
    }

    function removeEvent(eventId) {
        setPreferences((prev) => {
            const updated = prev.filter(
                (preference) => preference.eventId !== eventId,
            );

            const ranked = updated.map((pref, idx) =>
                pref.rank === -1
                    ? pref
                    : {
                          ...pref,
                          rank: idx + 1,
                      },
            );

            return ranked;
        });
    }

    async function addBackup(eventId) {
        setPreferences((prev) => [
            ...prev,
            {
                eventId,
                rank: -1,
                friends: [],
                email: auth.currentUser.email,
                name: auth.currentUser.displayName,
            },
        ]);
    }

    function undoChanges() {
        setPreferences(lastSave);
    }

    if (view == 'calendar') {
        return (
            <div className="event-container">
                <Button
                    text="List view"
                    onClick={() => setView('list')}
                    bsIcon="list-ol"
                    type="dark"
                    customStyles={{ width: 'fit-content' }}
                />
                <Button
                    text="Hypothetical events"
                    customStyles={{ width: 'fit-content' }}
                    onClick={async () => {
                        const updatedMeetings =
                            await refetchPreferences(meeting);
                        openModal(
                            <AssignmentModal meeting={updatedMeetings} />,
                        );
                    }}
                />
                {!isEqual(preferences, lastSave) && (
                    <>
                        <div
                            style={{
                                display: 'flex',
                                gap: 12,
                                flexWrap: 'wrap',
                            }}
                        >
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
                <CalendarEvents events={meeting?.events ?? events} />
            </div>
        );
    }

    return (
        <div className="event-container">
            <Button
                text="Calendar view"
                onClick={() => setView('calendar')}
                bsIcon="calendar"
                type="dark"
                customStyles={{ width: 'fit-content' }}
            />
            <Button
                text="Hypothetical events"
                customStyles={{ width: 'fit-content' }}
                onClick={async () => {
                    const updatedMeetings = await refetchPreferences(meeting);
                    openModal(<AssignmentModal meeting={updatedMeetings} />);
                }}
            />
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

            {(meeting?.events ?? events).map((eventIn) => {
                let lastShift = eventIn;

                if (eventIn.shiftEventId) {
                    meeting.events
                        .filter(
                            (event) =>
                                event.shiftEventId === eventIn.shiftEventId,
                        )
                        .forEach((e) => {
                            if (e.shift > lastShift.shift) lastShift = e;
                        });
                }
                const event = eventIn.shiftEventId
                    ? {
                          ...eventIn,
                          shiftCount: lastShift.shift,
                      }
                    : eventIn;

                const eventPref = preferences?.find(
                    (preference) => preference.eventId === event.id,
                );

                let actions = eventPref ? (
                    [
                        <Button
                            text="Remove"
                            bsIcon="dash-circle"
                            type="dark"
                            onClick={() => removeEvent(event.id)}
                        />,
                        <Button
                            text={`Reorder (${
                                eventPref.rank === -1
                                    ? 'backup'
                                    : eventPref.rank
                            })`}
                            bsIcon="list-ol"
                            type="outline"
                            onClick={() =>
                                openModal(
                                    <ReorderEventModal
                                        preferences={preferences}
                                        setPreferences={setPreferences}
                                        prevEvents={lastMeeting?.events ?? []}
                                        events={events}
                                    />,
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
                                        setPreferences={setPreferences}
                                    />,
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
                );

                let meetsRequirements =
                    (userStatistics?.events ?? 0) >= event.minEvents;
                if (lastMeeting)
                    meetsRequirements = meetsEventRequirements(
                        event,
                        userStatistics,
                        lastMeeting?.events,
                        auth.currentUser.uid,
                        user?.statsConfig?.bannedEmails || [],
                    );

                if (!meetsRequirements && event.onlyBackup) {
                    actions = (
                        <>
                            <p>You can only sign up as a backup</p>
                            {eventPref ? (
                                <Button
                                    text="Remove"
                                    bsIcon="dash-circle"
                                    onClick={() => removeEvent(event.id)}
                                    type="dark"
                                />
                            ) : (
                                <Button
                                    text="Sign up"
                                    bsIcon="circle"
                                    onClick={() => addBackup(event.id)}
                                />
                            )}
                        </>
                    );
                } else if (!meetsRequirements) {
                    actions = (
                        <div
                            style={{
                                maxWidth: 200,
                                textAlign: 'end',
                                display: 'flex',
                                gap: 10,
                            }}
                        >
                            <p>
                                You do not meet the requirements for this event
                            </p>
                            <i className="bi bi-info-circle-fill"></i>
                        </div>
                    );
                }

                // block preference if already signed up
                const isSignedUp = !!event?.participants?.some(
                    (participant) => participant.id == auth.currentUser.uid,
                );
                if (isSignedUp)
                    actions = <p>You are already signed up for this event</p>;

                // only allow backups for full events
                const hasMax = !!(
                    event?.participants?.length >= event?.totalSpots
                );
                if (hasMax && !isSignedUp)
                    actions = (
                        <>
                            <p>This event is already full.</p>
                            {eventPref ? (
                                <Button
                                    text="Remove"
                                    bsIcon="dash-circle"
                                    onClick={() => removeEvent(event.id)}
                                    type="dark"
                                />
                            ) : (
                                <Button
                                    text="Sign up as backup"
                                    bsIcon="circle"
                                    onClick={() => addBackup(event.id)}
                                />
                            )}
                        </>
                    );

                return (
                    <EventCard key={event.id} event={event} actions={actions} />
                );
            })}
        </div>
    );
}
