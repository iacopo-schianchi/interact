import { useNavigate } from 'react-router-dom';
import HCard from '../../reusable/Card/HCard';
import './AttendanceCard.css';

export default function AttendanceCard({ meetingId, event }) {
    const navigate = useNavigate();

    const inProgress = event.startDate < new Date() && !event.ended;
    const startString = event.startDate.toLocaleTimeString([], {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    });
    const endString = event.endDate.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    });

    const displayedName = `${event.name}${
        event.shiftEventId ? ` (shift ${event.shift})` : ''
    }`;

    return (
        <HCard
            style={{
                padding: 20,
                cursor: inProgress ? 'pointer' : 'default',
                opacity: inProgress ? 1 : 0.6,
            }}
            onClick={() => {
                if (inProgress)
                    navigate(`/attendance/${meetingId}/${event.id}`);
            }}
        >
            <div className="attendance-card-container">
                <div>
                    <h4>{displayedName}</h4>
                    <p
                        className={
                            inProgress ? 'in-progress-text' : 'upcoming-text'
                        }
                    >
                        {inProgress ? 'In progress' : 'Upcoming'}
                    </p>
                </div>
                <div className="time-location">
                    <div>
                        <i className="bi bi-geo-alt-fill"></i>
                        <p>{event.address}</p>
                    </div>
                    <div>
                        <i className="bi bi-alarm"></i>
                        <p>
                            {startString} - {endString}
                        </p>
                    </div>
                </div>
            </div>
        </HCard>
    );
}
