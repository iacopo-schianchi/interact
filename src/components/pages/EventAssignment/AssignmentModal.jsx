import { auth } from '../../../firebase';
import { assignEvents } from '../../../utils/helpers';
import Modal from '../../reusable/Modal/Modal';
import './AssignmentModal.css';

/**
 * Shows the events a user would get/be backup for
 */
export default function AssignmentModal({ meeting }) {
    const eventPreferences = meeting.events.map((event) => ({
        eventId: event.id,
        totalSpots: event?.totalSpots - event?.participants?.length,
        preferences: event.preferences,
    }));
    let assignedEvents = assignEvents(
        eventPreferences,
        meeting.id,
        meeting.shiftEvents,
        meeting.events
    );
    let assignedUserEvents = [];
    let backupUserEvents = [];

    meeting.events.forEach((event) => {
        if (
            assignedEvents[event.id].participants.includes(auth.currentUser.uid)
        ) {
            assignedUserEvents.push(event.id);
        } else if (
            assignedEvents[event.id].backups.includes(auth.currentUser.uid)
        ) {
            backupUserEvents.push(event.id);
        }
    });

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
                            (e) => e.id === eventId
                        );
                        const displayName = `${event.name}${
                            event.shiftEventId ? ` (shift ${event.shift})` : ''
                        }`;
                        return <li>{displayName}</li>;
                    })}
                </ol>
                <h4>Backup events</h4>
                <ol>
                    {backupUserEvents.map((eventId) => {
                        const event = meeting.events.find(
                            (e) => e.id === eventId
                        );
                        const displayName = `${event.name}${
                            event.shiftEventId ? ` (shift ${event.shift})` : ''
                        }`;
                        return <li>{displayName}</li>;
                    })}
                </ol>
            </div>
        </Modal>
    );
}
