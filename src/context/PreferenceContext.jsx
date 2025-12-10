import { createContext, useContext, useEffect, useState } from 'react';
import { auth } from '../firebase';
import { useUser } from './UserContext';
import { savePreferences } from '../requests/meetingRequests';
import { useMeeting } from './MeetingContext';
import { extractPreferences } from '../utils/helpers';
import isEqual from 'lodash/isEqual';

const PreferenceContext = createContext();

export const PreferenceProvider = ({ children }) => {
    const { user } = useUser();
    const { meetings } = useMeeting();
    const [preferences, setPreferences] = useState([]);
    const [loading, setLoading] = useState(null);
    const [error, setError] = useState(null);
    const [lastSave, setLastSave] = useState([]);

    const currentMeeting = meetings ? meetings[meetings.length - 1] : null;

    async function loadPreferences() {
        setLoading(true);
        if (
            !currentMeeting ||
            !currentMeeting.events ||
            !currentMeeting.events.every(
                (event) =>
                    event.preferences !== undefined &&
                    event.preferences !== null
            )
        )
            return;

        try {
            const preferences = extractPreferences(
                auth.currentUser.uid,
                currentMeeting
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
            const { success } = await savePreferences(
                preferences,
                lastSave,
                currentMeeting.id,
                auth.currentUser.uid
            );

            if (success) {
                setPreferences(preferences);
                setLastSave(preferences);
            }
        } catch (err) {
            console.error(err);
            setError(err.message);
        }
    }

    useEffect(() => {
        if (!user || !meetings) return;

        const changed = !isEqual(preferences, lastSave);
        if (changed) return;

        loadPreferences();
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
