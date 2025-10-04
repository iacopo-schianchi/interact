import { createContext, useContext, useEffect, useState } from 'react';
import { useUser } from './UserContext';
import { getMeetings } from '../requests/meetingRequests';
import { auth } from '../firebase';

const MeetingContext = createContext();

export const MeetingProvider = ({ children }) => {
    const { user, setUser } = useUser();
    const [meetings, setMeetings] = useState(null);
    const [loading, setLoading] = useState(null);
    const [error, setError] = useState(null);

    async function fetchMeetings() {
        setLoading(true);
        const roles = user.roles;
        try {
            if (user?.role == 'member') {
                const { userMeetings, data: lastMeeting } = await getMeetings(
                    roles,
                    1
                );
                setMeetings(lastMeeting);
                setUser((prevUser) => ({
                    ...prevUser,
                    meetings: userMeetings ?? {},
                }));
            } else if (user?.role == 'officer' || user?.role == 'admin') {
                const { userMeetings, data: meetings } = await getMeetings(
                    roles
                );
                setMeetings(meetings);
                setUser((prevUser) => ({
                    ...prevUser,
                    meetings: userMeetings ?? {},
                }));
            }
        } catch (err) {
            console.error(err);
            setError(err.message);
            setMeetings(null);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (user && !user.meetings) fetchMeetings();
    }, [user]);

    return (
        <MeetingContext.Provider
            value={{
                meetings,
                setMeetings,
                loading,
                error,
                refetch: fetchMeetings,
            }}
        >
            {children}
        </MeetingContext.Provider>
    );
};

export const useMeeting = () => {
    const context = useContext(MeetingContext);
    if (context === undefined) {
        throw new Error('useUser must be used within a UserProvider');
    }
    return context;
};
