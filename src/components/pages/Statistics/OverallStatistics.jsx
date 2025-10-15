import { useUser } from '../../../context/UserContext';
import {
    getClubYear,
    getHourString,
    getUserRole,
} from '../../../utils/helpers';
import HCard from '../../reusable/Card/HCard';
import Autocomplete from '../../reusable/Autocomplete/Autocomplete';
import './OverallStatistics.css';
import { useState } from 'react';
import { auth } from '../../../firebase';
import Leaderboard from './Leaderboard';
import MemberStatistics from './MemberStatistics';
import MemberYearStats from './MemberYearStats';

export default function OverallStatistics() {
    const { user } = useUser();
    const [selectedUser, setSelectedUser] = useState(null);

    if (!user) return <p>Loading...</p>;

    let totalMinutes = 0;
    let totalEvents = 0;
    Object.entries(user?.allUserStatistics).forEach(([_uid, stats]) => {
        totalEvents += stats.events;
        totalMinutes += stats.volunteerMinutes;
    });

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
    const projectedEvents = Math.floor(totalEvents / progress);
    const projectedMinutes = Math.floor(totalMinutes / progress);

    const options = user?.allUserStatistics
        ? Object.entries(user.allUserStatistics)
              .map(([uid, info]) => ({
                  uid,
                  content: (
                      <div>
                          <strong>{info.name}</strong>
                          <p className="small">{info.email}</p>
                      </div>
                  ),
                  searchTerms: [info.name.toLowerCase(), info.email],
              }))
              .filter(
                  (member) =>
                      member.uid != auth.currentUser.uid &&
                      getUserRole(user?.roles, member.uid).role != 'officer'
              )
        : [];

    return (
        <div className="overall-statistics page">
            <h1>Yearly statistics</h1>
            <div className="overall-container">
                <HCard>
                    <h4>Total hours</h4>
                    <h2>{getHourString(totalMinutes)}</h2>
                </HCard>
                <HCard>
                    <h4>Total events</h4>
                    <h2>{totalEvents}</h2>
                </HCard>
                <HCard>
                    <h4>Event projection</h4>
                    <p>
                        At this rate, the club will reach about{' '}
                        <strong>{projectedEvents} events</strong> and{' '}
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
            <div className="member-stats">
                <h1>Member statistics</h1>
                <Autocomplete
                    options={options}
                    onSelect={setSelectedUser}
                    placeholder="Search members..."
                    bsIcon="search"
                />
                {selectedUser && (
                    <MemberYearStats
                        userStatistics={
                            user.allUserStatistics[selectedUser.uid]
                        }
                        user={user}
                    />
                )}
            </div>
            <Leaderboard
                allUserStats={user.allUserStatistics}
                roles={user.roles}
            />
            {/* TODO: member stats */}
            {/* Add leaderboard */}
        </div>
    );
}
