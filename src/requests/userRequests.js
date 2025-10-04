import { auth, db } from '../firebase';
import { deleteField, doc, getDoc, updateDoc } from 'firebase/firestore';

export const getRoles = async () => {
    try {
        const rolesRef = doc(db, 'roles', 'ids');
        const rolesSnap = await getDoc(rolesRef);

        if (!rolesSnap.exists)
            return { success: false, message: 'Roles not found.' };

        return rolesSnap.data();
    } catch (error) {
        const msg = `Error fetching roles: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};

/**
 * Signs up user with uid and sets the substituted user
 * NOTE: replaced user cannot be modified. "substitutingFor" is set for processing by officers when taking attendance.
 */
export const signUpForEvent = async (meetingId, eventId, uid, replacedUid) => {
    try {
        const participantRef = doc(
            db,
            'meetings',
            meetingId,
            'events',
            eventId,
            'participationInfo',
            'participants'
        );

        await updateDoc(participantRef, {
            [uid]: {
                backup: false,
                cancelled: false,
                substitutingFor: replacedUid,
            },
        });

        // TODO: fix cache not updating on success

        return { success: true };
    } catch (error) {
        const msg = `Error signing up: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};

export const removeOfficer = async (meetingId, eventId, uid) => {
    try {
        const participantRef = doc(
            db,
            'meetings',
            meetingId,
            'events',
            eventId,
            'participationInfo',
            'participants'
        );

        await updateDoc(participantRef, {
            [uid]: deleteField(),
        });

        return { success: true };
    } catch (error) {
        const msg = `Error removing officer: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};

/**
 * Creates stats item for user
 */
export const createStatistics = async (uid, name, email) => {
    try {
        const statisticsRef = doc(db, 'statistics', 'users');

        await updateDoc(statisticsRef, {
            [uid]: {
                name,
                email,
                events: 0,
                volunteerMinutes: 0,
            },
        });

        return { success: true };
    } catch (error) {
        const msg = `Error creating statistics: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};

/**
 * Gets all other users' info and statistics
 */
export const getAllUsers = async () => {
    try {
        const statisticsRef = doc(db, 'statistics', 'users');
        const statisticsSnap = await getDoc(statisticsRef);

        if (!statisticsSnap.exists) {
            return { success: false, message: 'Member statistics not found' };
        }

        return { success: true, data: statisticsSnap.data() };
    } catch (error) {
        const msg = `Error creating statistics: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};
