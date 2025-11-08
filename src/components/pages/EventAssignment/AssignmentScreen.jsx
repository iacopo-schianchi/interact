import { useEffect, useState } from 'react';
import { useUser } from '../../../context/UserContext';
import { assignEvents } from '../../../utils/helpers';
import './AssignmentScreen.css';
import { getEventPreferences } from '../../../requests/meetingRequests';
import Spinner from '../../reusable/Spinner/Spinner';
import Button from '../../reusable/Button/Button';
import { useMeeting } from '../../../context/MeetingContext';

export default function AssignmentScreen({ meeting, onBack }) {
    const { user } = useUser();
    const { setMeetings } = useMeeting();
    const [eventsVisible, setEventsVisible] = useState(
        Object.fromEntries(meeting.events.map((event) => [event.id, true]))
    );
    const [loading, setLoading] = useState(false);
    const [assignedEvents, setAssignedEvents] = useState({});

    async function refetchPreferences() {
        setLoading(true);

        const newMeeting = { ...meeting };
        if (!newMeeting) return;

        const newEvents = await getEventPreferences(meeting.id, meeting.events);
        newMeeting.events = newEvents;

        const eventPreferences = newMeeting.events.map((event) => ({
            eventId: event.id,
            totalSpots: event.totalSpots - (event?.participants?.length ?? 0),
            preferences: event.preferences,
        }));
        let assignedEvents = assignEvents(
            eventPreferences,
            newMeeting.id,
            newMeeting.shiftEvents,
            newMeeting.events
        );
        newMeeting.events.forEach(
            (event) =>
                (assignedEvents[event.id] = {
                    participants: [
                        ...assignedEvents[event.id].participants,
                        ...(event?.participants?.map((p) => p.id) ?? []),
                    ],
                    backups: [
                        ...assignedEvents[event.id].backups,
                        ...(event?.backups?.map((p) => p.id) ?? []),
                    ],
                })
        );

        setAssignedEvents(assignedEvents);
        setMeetings((prev) =>
            prev.map((m) => (m.id === newMeeting.id ? newMeeting : m))
        );
        setLoading(false);
    }

    useEffect(() => {
        (async () => await refetchPreferences())();
    }, []);

    if (!user?.allUserStatistics) return;

    return (
        <div className="assignment-screen page">
            {loading && <Spinner text="Loading preferences..." />}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                    style={{
                        all: 'unset',
                        cursor: 'pointer',
                        padding: 10,
                    }}
                    onClick={onBack}
                >
                    <i
                        className="bi bi-arrow-left-circle"
                        style={{ fontSize: 22 }}
                    ></i>
                </button>
                <p className="large">
                    This is the hypothetical assignment if the meeting were to
                    end now
                </p>
            </div>
            <Button
                text="Reload"
                bsIcon="arrow-clockwise"
                onClick={refetchPreferences}
                type="dark"
                customStyles={{ width: 'fit-content' }}
            />

            {Object.entries(assignedEvents).map(
                ([eventId, { participants, backups }]) => {
                    const event = meeting.events.find(
                        (event) => event.id === eventId
                    );
                    const displayName = `${event.name}${
                        event.shiftEventId ? ` (shift ${event.shift})` : ''
                    }`;

                    return (
                        <div>
                            <div style={{ display: 'flex', marginLeft: -36 }}>
                                <button
                                    style={{
                                        all: 'unset',
                                        cursor: 'pointer',
                                        padding: 10,
                                    }}
                                    onClick={() =>
                                        setEventsVisible((prev) => ({
                                            ...prev,
                                            [eventId]: !prev[eventId],
                                        }))
                                    }
                                >
                                    <i
                                        className={`bi bi-chevron-${
                                            eventsVisible[eventId]
                                                ? 'down'
                                                : 'right'
                                        }`}
                                    ></i>
                                </button>
                                <h2>{displayName}</h2>
                            </div>
                            <div
                                className={
                                    !eventsVisible[eventId] ? 'hidden' : ''
                                }
                            >
                                <h4>
                                    Participants ({event?.totalSpots} spots)
                                </h4>
                                <ol>
                                    {participants.length == 0 ? (
                                        <p>No participants for this event</p>
                                    ) : (
                                        participants.map((participant) => (
                                            <li key={participant}>
                                                {
                                                    user.allUserStatistics[
                                                        participant
                                                    ]?.name
                                                }
                                            </li>
                                        ))
                                    )}
                                </ol>
                                <h4>Backups</h4>
                                <ol>
                                    {backups.length == 0 ? (
                                        <p>No backups for this event</p>
                                    ) : (
                                        backups.map((backup) => (
                                            <li key={backup}>
                                                {
                                                    user.allUserStatistics[
                                                        backup
                                                    ]?.name
                                                }
                                            </li>
                                        ))
                                    )}
                                </ol>
                            </div>
                        </div>
                    );
                }
            )}
        </div>
    );
}
