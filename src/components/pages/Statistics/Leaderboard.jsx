import { useEffect, useState } from 'react';
import './Leaderboard.css';
import TagButtonGroup from '../../reusable/TagButtonGroup/TagButtonGroup';
import HCard from '../../reusable/Card/HCard';
import { auth } from '../../../firebase';
import { getHourString, getUserRole } from '../../../utils/helpers';

export default function Leaderboard({ allUserStats, roles }) {
    const userStats = { ...allUserStats };
    const [selectedLeaderboard, setSelectedLeaderboard] = useState('member');
    const [rankField, setRankField] = useState('events'); // 'events' | 'volunteerMinutes'
    const [screenWidth, setScreenWidth] = useState(window.innerWidth);
    const singleList = screenWidth < 520;

    useEffect(() => {
        const handleResize = () => {
            setScreenWidth(window.innerWidth);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const ranked = Object.entries(userStats)
        .filter(
            ([uid, _]) => getUserRole(roles, uid)?.role === selectedLeaderboard
        )
        .sort(
            ([_uidA, statsA], [_uidB, statsB]) =>
                statsB[rankField] - statsA[rankField]
        )
        .map(([uid, u], i) => ({ ...u, rank: i + 1, uid }));

    const topTen = ranked.slice(0, 10);
    const rankedUserStats = ranked.find((u) => u.uid === auth.currentUser.uid);

    return (
        <>
            <h1 style={{ marginTop: 40, marginBottom: 20 }}>Leaderboard</h1>
            <TagButtonGroup
                options={[
                    { id: 'member', text: 'Members' },
                    { id: 'officer', text: 'Officers' },
                ]}
                selected={selectedLeaderboard}
                setSelected={setSelectedLeaderboard}
            />
            <h4 style={{ marginTop: 10, marginBottom: 5 }}>Order by</h4>

            <TagButtonGroup
                options={[
                    { id: 'events', text: 'Events' },
                    { id: 'volunteerMinutes', text: 'Hours' },
                ]}
                selected={rankField}
                setSelected={setRankField}
            />
            {topTen.length >= 3 ? (
                <div className="leaderboard-container">
                    {!singleList && (
                        <div className="top-3-container">
                            {[topTen[1], topTen[0], topTen[2]].map((user) => (
                                <div className={`pos-${user.rank}`}>
                                    <h3>{user.name}</h3>
                                    <h4>
                                        {rankField === 'events'
                                            ? `${user.events} events`
                                            : getHourString(
                                                  user.volunteerMinutes
                                              )}
                                    </h4>
                                    <div
                                        className={`bar ${
                                            user.uid === auth.currentUser.uid
                                                ? 'highlighted'
                                                : ''
                                        }`}
                                    >
                                        <h1>{user.rank}</h1>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="top-10-container">
                        {topTen.slice(singleList ? 0 : 3).map((user) => (
                            <HCard
                                classNames={
                                    user.uid === auth.currentUser.uid
                                        ? 'highlighted'
                                        : ''
                                }
                            >
                                <div className="top-10-item">
                                    <div style={{ minWidth: 0 }}>
                                        <h4>{user.rank}</h4>
                                        <p className="large">{user.name}</p>
                                    </div>
                                    <p>
                                        {rankField === 'events'
                                            ? `${user.events} ${
                                                  screenWidth > 430
                                                      ? 'events'
                                                      : ''
                                              }`
                                            : getHourString(
                                                  user.volunteerMinutes
                                              )}
                                    </p>
                                </div>
                            </HCard>
                        ))}
                    </div>
                    {rankedUserStats?.rank > 10 && (
                        <HCard
                            classNames="highlighted"
                            style={{ marginTop: 40 }}
                        >
                            <div className="top-10-item">
                                <div style={{ minWidth: 0 }}>
                                    <h4>{rankedUserStats.rank}</h4>
                                    <p className="large">
                                        {rankedUserStats.name}
                                    </p>
                                </div>
                                <p>
                                    {rankField === 'events'
                                        ? `${rankedUserStats.events} events`
                                        : getHourString(
                                              rankedUserStats.volunteerMinutes
                                          )}
                                </p>
                            </div>
                        </HCard>
                    )}
                    {ranked[0].events >= 15 && (
                        <p className="active-members">
                            <strong>Active members (15+ events): </strong>
                            {ranked
                                .filter((user) => user.events >= 15)
                                .map((user) => user.name)
                                .join(', ')}
                        </p>
                    )}
                </div>
            ) : (
                <p style={{ marginTop: 20 }}>
                    Insufficient users for a leaderboard
                </p>
            )}
        </>
    );
}
