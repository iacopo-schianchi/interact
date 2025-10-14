import { useState } from 'react';
import { useUser } from '../../../context/UserContext';
import { auth } from '../../../firebase';
import { getClubYear } from '../../../utils/helpers';
import HCard from '../../reusable/Card/HCard';
import MembershipProgress from '../Attendance/MembershipProgress';
import './MemberStatistics.css';
import Leaderboard from './Leaderboard';

export default function MemberStatistics() {
    const { user } = useUser();
    const userStatistics = user?.allUserStatistics?.[auth.currentUser.uid];
    const [selectedYear, setSelectedYear] = useState(
        getClubYear(
            user?.statsConfig?.startMonth,
            user?.statsConfig?.startDay
        ) - 1
    );

    if (!userStatistics) return <p>Loading...</p>; // TODO: spinner

    function getProgress() {
        const now = new Date();
        const startMonth = user?.statsConfig?.startMonth;
        const startDay = user?.statsConfig?.startDate;
        const year = getClubYear(startMonth, startDay);

        const startDate = new Date(year, startMonth - 1, startDay);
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
    const startYear = user?.allUserStatistics?.[auth.currentUser.uid].startYear;
    const currentYear =
        getClubYear(
            user?.statsConfig?.startMonth,
            user?.statsConfig?.startDay
        ) - 1;
    const years = Array.from(
        { length: currentYear - startYear + 1 },
        (_, i) => startYear + i
    );

    return (
        <div className="member-statistics page">
            <h1>Yearly statistics</h1>
            {!userStatistics ? (
                <p>Loading your statistics...</p>
            ) : (
                <div className="yearly-stats-container">
                    <HCard>
                        <h4>Events attended</h4>
                        <h2>{userStatistics.events}</h2>
                        <MembershipProgress progress={userStatistics.events} />
                    </HCard>
                    <div className="subcontainer">
                        <HCard>
                            <h4>Volunteer hours</h4>
                            <h2>
                                {Math.floor(
                                    userStatistics.volunteerMinutes / 60
                                )}
                                h {userStatistics.volunteerMinutes % 60}m
                            </h2>
                        </HCard>
                        <HCard>
                            <h4>Event projection</h4>
                            <p>
                                At this rate, you'll reach about{' '}
                                <strong>{projectedEvents}</strong> and{' '}
                                <strong>
                                    {Math.floor(projectedMinutes / 60)}h{' '}
                                    {projectedMinutes % 60}m
                                </strong>{' '}
                                volunteer hours
                            </p>
                            <p className="small" style={{ marginTop: 14 }}>
                                * This estimate assumes summer events
                            </p>
                        </HCard>
                    </div>
                </div>
            )}
            <h1 style={{ marginTop: 40 }}>Overall statistics</h1>
            <div className="overall-container">
                <HCard>
                    <h4>Events</h4>
                    <h2>{userStatistics.overall.events}</h2>
                </HCard>
                <HCard>
                    <h4>Volunteer hours</h4>
                    <h2>
                        {Math.floor(
                            userStatistics.overall.volunteerMinutes / 60
                        )}
                        h {userStatistics.overall.volunteerMinutes % 60}m
                    </h2>
                </HCard>
            </div>
            <div className="yearly-container">
                <h1 style={{ marginTop: 40 }}>
                    <select
                        className="year-select"
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(e.target.value)}
                    >
                        {years.map((year) => (
                            <option>{year}</option>
                        ))}
                    </select>{' '}
                    statistics
                </h1>

                <div>
                    <HCard>
                        <h4>Events</h4>
                        <h2>{userStatistics[selectedYear].events}</h2>
                    </HCard>
                    <HCard>
                        <h4>Volunteer hours</h4>
                        <h2>
                            {Math.floor(
                                userStatistics[selectedYear].volunteerMinutes /
                                    60
                            )}
                            h{' '}
                            {userStatistics[selectedYear].volunteerMinutes % 60}
                            m
                        </h2>
                    </HCard>
                </div>
            </div>
            <Leaderboard
                allUserStats={user?.allUserStatistics}
                roles={user?.roles}
            />
        </div>
    );
}
