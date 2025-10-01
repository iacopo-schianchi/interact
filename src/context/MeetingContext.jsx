import { createContext, useContext, useEffect, useState } from 'react';
import { useUser } from './UserContext';
import { getAllMeetings, getLastMeeting } from '../requests/meetingRequests';
import { deleteInexistentMeetings } from '../requests/userRequests';
import { auth } from '../firebase';

const MeetingContext = createContext();

export const MeetingProvider = ({ children }) => {
    const { user } = useUser();
    const [meetings, setMeetings] = useState(null);
    const [loading, setLoading] = useState(null);
    const [error, setError] = useState(null);

    async function fetchMeetings() {
        setLoading(true);
        const roles = user.roles;
        try {
            if (user?.role == 'member') {
                const lastMeeting = await getLastMeeting(roles);
                setMeetings([lastMeeting]);
            } else if (user?.role == 'officer' || user?.role == 'admin') {
                //TODO: fetch all meetings. Sort meeting state by date
                const meetings = await getAllMeetings(roles);
                setMeetings(meetings);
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
        if (meetings && user) {
            (async () =>
                await deleteInexistentMeetings(
                    auth.currentUser.uid,
                    user,
                    meetings
                ))();
        }
    }, [meetings, user]);

    useEffect(() => {
        if (user) fetchMeetings();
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
