import { createContext, useContext, useEffect, useState } from 'react';
import { auth } from '../firebase';
import { useUser } from './UserContext';
import { savePreferences } from '../requests/meetingRequests';
import { useMeeting } from './MeetingContext';
import { extractPreferences } from '../utils/helpers';

const PreferenceContext = createContext();

export const PreferenceProvider = ({ children }) => {
    const { user } = useUser();
    const { meetings } = useMeeting();
    const [preferences, setPreferences] = useState([]);
    const [loading, setLoading] = useState(null);
    const [error, setError] = useState(null);
    const [lastSave, setLastSave] = useState([]);

    async function loadPreferences() {
        setLoading(true);
        console.log(meetings[0]);
        if (
            !meetings[0] ||
            !meetings[0].events ||
            !meetings[0].events.every(
                (event) =>
                    event.preferences !== undefined &&
                    event.preferences !== null
            )
        )
            return;
        try {
            const preferences = extractPreferences(
                auth.currentUser.uid,
                meetings[0]
            );
            console.log(preferences);
            setPreferences(preferences);
            setLastSave(preferences);
        } catch (err) {
            console.error(err);
            setError(err.message);
            setPreferences([]);
            setLastSave([]);
        } finally {
            setLoading(false);
        }
    }

    async function updatePreferences() {
        try {
            await savePreferences(
                preferences,
                lastSave,
                meetings[0].id,
                auth.currentUser.uid
            );
            setLastSave(preferences);
        } catch (err) {
            console.error(err);
            setError(err.message);
        }
    }

    useEffect(() => {
        if (user && meetings) loadPreferences();
    }, [user, meetings]);

    return (
        <PreferenceContext.Provider
            value={{
                preferences,
                setPreferences,
                updatePreferences,
                lastSave,
                loading,
                error,
                refetch: loadPreferences,
            }}
        >
            {children}
        </PreferenceContext.Provider>
    );
};

export const usePreferences = () => {
    const context = useContext(PreferenceContext);
    if (context === undefined) {
        throw new Error('useUser must be used within a UserProvider');
    }
    return context;
};
