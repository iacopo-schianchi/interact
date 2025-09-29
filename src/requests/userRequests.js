import { ref, get, set } from 'firebase/database';
import { db } from '../firebase';

export const getRoles = async () => {
    try {
        const roleRef = ref(db, 'roles');
        const snapshot = await get(roleRef);
        if (!snapshot.exists()) return false;

        const data = snapshot.val();

        return data;
    } catch (error) {
        console.error('Error fetching user role:', error);
        return false;
    }
};

export const getUser = async (uid) => {
    try {
        const userRef = ref(db, `users/${uid}`);
        const snapshot = await get(userRef);

        if (!snapshot.exists()) return false;

        return snapshot.val();
    } catch (error) {
        console.error('Error fetching user: ', error);
        return false;
    }
};

/**
 * Signs up user with uid and sets the substituted user
 */
export const signUpForEvent = async (meetingId, eventId, uid, replacedUid) => {
    try {
        const userRef = ref(
            db,
            `users/${uid}/meetings/${meetingId}/events/${eventId}`
        );

        console.log(
            `Setting users/${uid}/meetings/${meetingId}/events/${eventId} to: `,
            {
                cancelled: false,
                backup: false,
                substituingFor: replacedUid,
            }
        );

        await set(userRef, {
            cancelled: false,
            backup: false,
            substituingFor: replacedUid,
        });

        return true;
    } catch (error) {
        console.error('Error signing up: ', error);
        return false;
    }
};
