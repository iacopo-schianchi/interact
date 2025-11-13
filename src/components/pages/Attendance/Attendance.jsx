import { useMeeting } from '../../../context/MeetingContext';
import { useUser } from '../../../context/UserContext';
import { auth } from '../../../firebase';
import './Attendance.css';
import AttendanceCard from './AttendanceCard';

export default function Attendance() {
    const { meetings } = useMeeting();
    const { user } = useUser();

    if (!meetings) return;

    let currentMeeting = null;
    for (const meeting of meetings) {
        if (meeting.ended && meeting.date > (currentMeeting?.date ?? 0)) {
            currentMeeting = meeting;
        }
    }

    if (!currentMeeting || !currentMeeting.events) return;

    let eventsWithOfficer = currentMeeting?.events.filter(
        (event) => !event.ended
    );

    const isPresidentOrVice =
        user.roles.president == auth.currentUser.uid ||
        user.roles.vicePresident == auth.currentUser.uid;

    if (user?.role === 'officer' && !isPresidentOrVice) {
        eventsWithOfficer = eventsWithOfficer?.filter((e) =>
            e?.participants?.find((p) => p.id === auth.currentUser.uid)
        );
    }

    return (
        <div className="attendance page">
            <h1>Attendance</h1>
            {eventsWithOfficer.length == 0 ? (
                user?.role === 'officer' ? (
                    <p>You are not signed up for any upcoming events</p>
                ) : (
                    <p>No upcoming events</p>
                )
            ) : (
                eventsWithOfficer.map((event) => (
                    <AttendanceCard
                        meetingId={currentMeeting.id}
                        event={event}
                    />
                ))
            )}
        </div>
    );
}
