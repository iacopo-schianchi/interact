import { get } from 'firebase/database';
import { _db } from '../firebase';
import { deleteField, doc, getDoc } from 'firebase/firestore';

export const getRoles = async () => {
    try {
        const rolesRef = doc(_db, 'roles', 'ids');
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
            _db,
            'meetings',
            meetingId,
            'events',
            eventId,
            'participationInfo',
            'participants'
        );

        if (!participantRef.exists)
            return {
                success: false,
                message: 'Event participation list not found',
            };

        await updateDoc(participantRef, {
            [uid]: {
                backup: false,
                cancelled: false,
                substitutingFor: replacedUid,
            },
        });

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
            _db,
            'meetings',
            meetingId,
            'events',
            eventId,
            'participationInfo',
            'participants'
        );

        if (!participantRef.exists)
            return {
                success: false,
                message: 'Event participation list not found',
            };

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
