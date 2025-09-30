import { useMeeting } from '../../../context/MeetingContext';
import { useUser } from '../../../context/UserContext';
import { auth } from '../../../firebase';
import Button from '../../reusable/Button/Button';
import EventCard from './EventCard';
import './Events.css';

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
        <div className="page">
            <h1>Meetings</h1>
            <p>Add events under the meetings you want them to be visible in</p>
            {meetings.map((meeting) => (
                <Meeting meeting={meeting} key={meeting.id} />
            ))}
        </div>
    );
}

function Meeting({ meeting }) {
    const dateObject = new Date(meeting.date);
    const meetingString = dateObject.toLocaleString('en-US', {
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    // TODO: editable event cards

    return (
        <div className="meeting-container">
            <h3>{meetingString}</h3>
            <div className="event-container">
                {meeting.events.map((event) => (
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
                ))}
            </div>
        </div>
    );
}
