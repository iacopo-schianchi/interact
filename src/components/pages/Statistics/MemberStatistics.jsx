import { useState } from 'react';
import { useUser } from '../../../context/UserContext';
import { auth } from '../../../firebase';
import { getClubYear } from '../../../utils/helpers';
import HCard from '../../reusable/Card/HCard';
import './MemberStatistics.css';
import Leaderboard from './Leaderboard';
import MemberYearStats from './MemberYearStats';
import Spinner from '../../reusable/Spinner/Spinner';

export default function MemberStatistics() {
    const { user } = useUser();
    const userStatistics = user?.allUserStatistics?.[auth.currentUser.uid];
    const [selectedYear, setSelectedYear] = useState(
        getClubYear(
            user?.statsConfig?.startMonth,
            user?.statsConfig?.startDate,
        ) - 1,
    );

    if (!userStatistics) return <Spinner text="Loading statistics..." />;

    const startYear = user?.allUserStatistics?.[auth.currentUser.uid].startYear;
    const currentYear = getClubYear(
        user?.statsConfig?.startMonth,
        user?.statsConfig?.startDate,
    );
    const years = Array.from(
        { length: currentYear - startYear + 1 },
        (_, i) => startYear + i,
    );

    return (
        <div className="member-statistics page">
            <h1>Yearly statistics</h1>
            {!userStatistics ? (
                <p>Loading your statistics...</p>
            ) : (
                <MemberYearStats userStatistics={userStatistics} user={user} />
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
                            userStatistics.overall.volunteerMinutes / 60,
                        )}
                        h {userStatistics.overall.volunteerMinutes % 60}m
                    </h2>
                </HCard>
            </div>
            {years.length > 1 && (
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
                            <h2>{userStatistics?.[selectedYear]?.events}</h2>
                        </HCard>
                        <HCard>
                            <h4>Volunteer hours</h4>
                            <h2>
                                {Math.floor(
                                    userStatistics[selectedYear]
                                        .volunteerMinutes / 60,
                                )}
                                h{' '}
                                {userStatistics[selectedYear].volunteerMinutes %
                                    60}
                                m
                            </h2>
                        </HCard>
                    </div>
                </div>
            )}
            <Leaderboard
                allUserStats={user?.allUserStatistics}
                roles={user?.roles}
            />
        </div>
    );
}
