import { collection, deleteDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';

export function mapToArray(map) {
    return Object.entries(map).map(([key, value]) => ({
        id: key,
        ...value,
    }));
}

export function arrayToMap(array) {
    return array.reduce((acc, item) => {
        const { id, ...rest } = item;
        acc[id] = rest;
        return acc;
    }, {});
}

export const getUserRole = (data, uid) => {
    if (data.sponsor === uid) {
        return { role: 'sponsor' };
    }
    if (data.officers[uid]) {
        return {
            role: 'officer',
            isPresident: data.president === uid,
            isVicePresident: data.vicePresident === uid,
        };
    } else {
        return {
            role: 'member',
        };
    }
};

/**
 * Extracts a user's preferences in a meeting
 */
export const extractPreferences = (uid, meeting) => {
    const preferences = [];

    meeting.events.forEach((event) => {
        if (event.preferences[uid]) {
            preferences.push({
                eventId: event.id,
                ...event.preferences[uid],
            });
        }
    });

    preferences.sort((a, b) => {
        return a.rank - b.rank;
    });

    return preferences;
};

export const deleteMeetingRecursively = async (docRef) => {
    const eventsColRef = collection(docRef, 'events');
    const eventsSnapshot = await getDocs(eventsColRef);

    for (const eventDoc of eventsSnapshot.docs) {
        const participationColRef = collection(
            eventDoc.ref,
            'participationInfo'
        );
        const participationSnapshot = await getDocs(participationColRef);

        const batch = writeBatch(db);
        participationSnapshot.forEach((pDoc) => batch.delete(pDoc.ref));
        await batch.commit();

        await deleteDoc(eventDoc.ref);
    }

    await deleteDoc(docRef);
};

export const deleteEventRecursively = async (eventRef) => {
    const participationColRef = collection(eventRef, 'participationInfo');
    const participationSnapshot = await getDocs(participationColRef);

    if (!participationSnapshot.empty) {
        const batch = writeBatch(db);
        participationSnapshot.forEach((pDoc) => batch.delete(pDoc.ref));
        await batch.commit();
    }

    await deleteDoc(eventRef);
};
