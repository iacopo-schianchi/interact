import { useEffect, useState } from 'react';
import { auth } from '../../../firebase';
import { assignEvents } from '../../../utils/helpers';
import Modal from '../../reusable/Modal/Modal';
import './AssignmentModal.css';
import { getEventPreferences } from '../../../requests/meetingRequests';
import { useToast } from '../../../context/ToastContext';
import { useMeeting } from '../../../context/MeetingContext';
import { useUser } from '../../../context/UserContext';
import getPriorityUsers from '../../../utils/userHelpers';

/**
 * Shows the events a user would get/be backup for
 */
export default function AssignmentModal({ meeting }) {
    const { pushToast } = useToast();
    const { setMeetings } = useMeeting();
    const [assignedUserEvents, setAssignedUserEvents] = useState([]);
    const [backupUserEvents, setBackupUserEvents] = useState([]);

    const { refetch: refetchUser } = useUser();

    useEffect(() => {
        (async () => {
            if (!meeting) return;

            const newMeeting = { ...meeting };

            const [newEvents, freshUser] = await Promise.all([
                getEventPreferences(meeting.id, meeting.events),
                refetchUser(),
            ]);

            if (!newEvents || newEvents.success == false) {
                pushToast({
                    title: 'Unable to assign events',
                    body: 'An error occurred while getting the latest member preferences',
                    cancelMs: 4000,
                    bsIcon: 'exclamation-circle-fill',
                });
                return;
            }
            newMeeting.events = newEvents;

            const eventPreferences = newMeeting.events.map((event) => ({
                eventId: event.id,
                totalSpots:
                    event?.totalSpots - (event?.participants?.length ?? 0),
                preferences: event.preferences,
            }));

            const stats = freshUser?.allUserStatistics;
            if (!stats) {
                pushToast({
                    title: 'Unable to assign events',
                    body: "An error occurred while getting members' statistics. Please try refreshing the page.",
                    cancelMs: 4000,
                    bsIcon: 'exclamation-circle-fill',
                });
                return;
            }

            const assignedEvents = assignEvents(
                eventPreferences,
                newMeeting.id,
                newMeeting.shiftEvents,
                newMeeting.events,
                getPriorityUsers(stats),
            );

            const assigned = [];
            const backups = [];

            newMeeting.events.forEach((event) => {
                if (
                    assignedEvents[event.id].participants.includes(
                        auth.currentUser.uid,
                    )
                ) {
                    assigned.push(event.id);
                } else if (
                    assignedEvents[event.id].backups.includes(
                        auth.currentUser.uid,
                    )
                ) {
                    backups.push(event.id);
                }
            });

            setMeetings((prev) =>
                prev.map((m) => (m.id === newMeeting.id ? newMeeting : m)),
            );
            setAssignedUserEvents(assigned);
            setBackupUserEvents(backups);
        })();
    }, [meeting]);

    return (
        <Modal title="Hypothetical events">
            <div className="assignment-modal">
                <p>
                    This is what you would get if the meeting were to end now.
                </p>
                <h4>Assigned events</h4>
                <ol>
                    {assignedUserEvents.map((eventId) => {
                        const event = meeting.events.find(
                            (e) => e.id === eventId,
                        );
                        const displayName = `${event.name}${
                            event.shiftEventId ? ` (shift ${event.shift})` : ''
                        }`;
                        return <li key={eventId}>{displayName}</li>;
                    })}
                </ol>
                <h4>Backup events</h4>
                <ol>
                    {backupUserEvents.map((eventId) => {
                        const event = meeting.events.find(
                            (e) => e.id === eventId,
                        );
                        const displayName = `${event.name}${
                            event.shiftEventId ? ` (shift ${event.shift})` : ''
                        }`;
                        return <li key={eventId}>{displayName}</li>;
                    })}
                </ol>
            </div>
        </Modal>
    );
}
