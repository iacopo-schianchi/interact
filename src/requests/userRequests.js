import { ref, get, set, remove } from 'firebase/database';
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
 * Deletes all meetings that do not exist in a user's meeting object
 */
export const deleteInexistentMeetings = async (uid, user, meetings) => {
    try {
        const userMeetingIds = Object.keys(user.meetings);
        const meetingIds = meetings.map((m) => m.id);

        const inexistentIds = userMeetingIds.filter(
            (id) => !meetingIds.includes(id)
        );

        if (inexistentIds.length == 0) return true;

        await Promise.all(
            inexistentIds.map((meetingId) =>
                remove(ref(db, `users/${uid}/meetings/${meetingId}`))
            )
        );

        return true;
    } catch (error) {
        console.error('Error removing inexistent meetings: ', error);
        return false;
    }
};

/**
 * Signs up user with uid and sets the substituted user
 * NOTE: replaced user cannot be modified. "substitutingFor" is set for processing by officers when taking attendance.
 */
export const signUpForEvent = async (meetingId, eventId, uid, replacedUid) => {
    try {
        const userRef = ref(
            db,
            `users/${uid}/meetings/${meetingId}/events/${eventId}`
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

export const removeOfficer = async (meetingId, eventId, uid) => {
    try {
        const userRef = ref(
            db,
            `users/${uid}/meetings/${meetingId}/events/${eventId}`
        );

        await remove(userRef);

        return true;
    } catch (error) {
        console.error('Error removing officer: ', error);
        return false;
    }
};
