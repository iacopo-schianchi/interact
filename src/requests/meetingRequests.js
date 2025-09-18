import {
    getDocs,
    collection,
    query,
    orderBy,
    limit,
    getDoc,
    doc,
    setDoc,
    runTransaction,
} from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Fetches the most recent meeting that happened
 */
export const getLastMeeting = async () => {
    try {
        const meetingsRef = collection(db, 'meetings');
        const q = query(meetingsRef, orderBy('date', 'asc', limit(1)));

        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            const meetingDoc = querySnapshot.docs[0];
            return { id: meetingDoc.id, ...meetingDoc.data() };
        } else {
            console.log('No meetings found.');
            return null;
        }
    } catch (error) {
        console.error('Error fetching user role:', error);
    }
};

export const fetchPreferences = async (meetingId, uid) => {
    try {
        const roleRef = doc(db, 'meetings', meetingId, 'preferences', uid);
        const roleSnap = await getDoc(roleRef);

        if (!roleSnap.exists()) return { preferences: [] };

        return roleSnap.data();
    } catch (error) {
        console.error('Error fetching preferences:', error);
    }
};

// TODO: switch to per-user preference docs for easier rules

/**
 * Saves the user's preferences if the meeting is in progress
 */
export const savePreferences = async (preferences, meetingId, uid) => {
    try {
        const prefRef = doc(db, 'meetings', meetingId, 'preferences', uid);

        await runTransaction(db, async (tx) => {
            const snap = await tx.get(prefRef);
            if (snap.exists()) {
                tx.update(prefRef, preferences);
            } else {
                tx.set(prefRef, preferences);
            }
        });

        return true;
    } catch (error) {
        console.error('Error saving preferences:', error);
        return false;
    }
};
