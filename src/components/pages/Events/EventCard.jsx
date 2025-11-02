import { useState } from 'react';
import HCard from '../../reusable/Card/HCard';
import './EventCard.css';
import { useUser } from '../../../context/UserContext';

/**
 * Displays event card and its functions
 *
 * @param {object} event - contains event details from Firebase
 * @param {JSX.Element} actions - action components depending on role and scenario
 */
export default function EventCard({ event, actions }) {
    const { user } = useUser();
    const [moreInfo, setMoreInfo] = useState(false);

    const startDateObj = new Date(event.startDate);
    const endDateObj = new Date(event.endDate);

    const startDate = startDateObj.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
    });

    const weekday = startDateObj.toLocaleDateString('en-US', {
        weekday: 'long',
    });

    const startTime = startDateObj.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });

    const endTime = endDateObj.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });

    const officerString = event?.participants
        ?.filter((participant) => participant.officer)
        .map((officer) => user?.allUserStatistics?.[officer.id]?.name)
        .join(', ');

    let displayedName = event.name;
    if (user.role !== 'member' && event.shiftCount) {
        displayedName += ` (${event.shiftCount} shifts)`;
    } else if (user.role === 'member' && event.shiftCount) {
        displayedName += ` (shift ${event.shift})`;
    }

    return (
        <HCard>
            <div className="event-card">
                <div className="date-container">
                    <div>
                        <h4 style={{ textAlign: 'center' }}>{weekday}</h4>
                        <p style={{ textAlign: 'center' }}>{startDate}</p>
                    </div>
                    <p>
                        {startTime} - {endTime}
                    </p>
                </div>
                <div className="content-container">
                    <div
                        className={`info-container ${
                            moreInfo ? 'more-info' : ''
                        }`}
                    >
                        <div>
                            <h4>{displayedName}</h4>
                            <p className="large">{event.description}</p>
                        </div>
                        {moreInfo && (
                            <div className="more-info">
                                <p className="large">
                                    <strong>
                                        {event.supervisors.includes(',') ||
                                        event.supervisors.includes(' and ')
                                            ? 'Supervisors'
                                            : 'Supervisor'}
                                        :{' '}
                                    </strong>
                                    {event.supervisors}
                                </p>
                                <p className="large">
                                    <strong>Officers: </strong>
                                    {officerString || 'None'}
                                </p>
                                <p className="large">
                                    <strong>Event count: </strong>
                                    {event.eventCount}
                                </p>
                            </div>
                        )}
                        <div className="address-container">
                            <i className="bi bi-geo-alt-fill"></i>
                            <p className="small">{event.address}</p>
                            {/* TODO: link to Google Maps */}
                        </div>
                    </div>
                    <div className="actions-container">
                        <div className="button-container">{actions}</div>

                        <button
                            className="toggle-info"
                            onClick={() =>
                                setMoreInfo((prevMoreInfo) => !prevMoreInfo)
                            }
                        >
                            {moreInfo ? 'Less info' : 'More info'}
                        </button>
                    </div>
                </div>
            </div>
        </HCard>
    );
}
