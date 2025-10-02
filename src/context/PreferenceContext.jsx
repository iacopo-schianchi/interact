import { createContext, useContext, useEffect, useState } from 'react';
import { auth } from '../firebase';
import { useUser } from './UserContext';
import { fetchPreferences, savePreferences } from '../requests/meetingRequests';
import { useMeeting } from './MeetingContext';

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
        if (!meetings[0]) return;
        try {
            const preferences = await fetchPreferences(
                meetings[0].id,
                auth.currentUser.uid
            );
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
                meetings[0].id,
                auth.currentUser.uid
            );
        } catch (err) {
            console.error(err);
            setError(err.message);
        } finally {
            setLastSave(preferences);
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
