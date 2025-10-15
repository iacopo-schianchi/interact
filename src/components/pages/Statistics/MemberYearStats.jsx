import MembershipProgress from '../Attendance/MembershipProgress';
import HCard from '../../reusable/Card/HCard';
import './MemberYearStats.css';
import { getClubYear, getHourString } from '../../../utils/helpers';
import { useState } from 'react';

export default function MemberYearStats({ userStatistics, user }) {
    const [countSummer, setCountSummer] = useState(true);

    function getProgress() {
        const now = new Date();
        const startMonth = user?.statsConfig?.startMonth;
        const startDay = user?.statsConfig?.startDate;
        const year = getClubYear(startMonth, startDay);

        const startDate = countSummer
            ? new Date(year, startMonth - 1, startDay)
            : new Date(year, 7, 28);
        const endDate = new Date(year + 1, startMonth - 1, startDay);

        const totalMs = endDate - startDate;
        const elapsedMs = now - startDate;

        return elapsedMs / totalMs;
    }

    const progress = getProgress();
    const projectedEvents = Math.floor(userStatistics.events / progress);
    const projectedMinutes = Math.floor(
        userStatistics.volunteerMinutes / progress
    );

    return (
        <div className="yearly-stats-container">
            <HCard>
                <h4>Events attended</h4>
                <h2>{userStatistics.events}</h2>
                <MembershipProgress progress={userStatistics.events} />
            </HCard>
            <div className="subcontainer">
                <HCard>
                    <h4>Volunteer hours</h4>
                    <h2>{getHourString(userStatistics.volunteerMinutes)}</h2>
                </HCard>
                <HCard>
                    <h4>Event projection</h4>
                    <p>
                        At this rate, you'll reach about{' '}
                        <strong>{projectedEvents} events</strong> and{' '}
                        <strong>{getHourString(projectedMinutes)}</strong>{' '}
                        volunteer hours
                    </p>
                    <label className="count-summer">
                        <input
                            type="checkbox"
                            checked={countSummer}
                            onChange={() => setCountSummer((prev) => !prev)}
                        />
                        Did summer events
                    </label>
                </HCard>
            </div>
        </div>
    );
}
