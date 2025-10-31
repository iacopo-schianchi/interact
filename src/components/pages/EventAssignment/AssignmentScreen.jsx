import { useState } from 'react';
import { useUser } from '../../../context/UserContext';
import { assignEvents } from '../../../utils/helpers';
import './AssignmentScreen.css';

export default function AssignmentScreen({ meeting, onBack }) {
    const { user } = useUser();
    const [eventsVisible, setEventsVisible] = useState(
        Object.fromEntries(meeting.events.map((event) => [event.id, true]))
    );

    const eventPreferences = meeting.events.map((event) => ({
        eventId: event.id,
        totalSpots: event.totalSpots - (event?.participants?.length ?? 0),
        preferences: event.preferences,
    }));
    let assignedEvents = assignEvents(
        eventPreferences,
        meeting.id,
        meeting.shiftEvents,
        meeting.events
    );
    meeting.events.forEach(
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

    if (!user?.allUserStatistics) return;

    return (
        <div className="assignment-screen">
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
