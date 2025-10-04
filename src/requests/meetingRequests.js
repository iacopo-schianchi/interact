import { db, auth } from '../firebase';
import { getUserRole } from '../utils/helpers';
import {
    collection,
    deleteDoc,
    deleteField,
    doc,
    getDoc,
    getDocs,
    limit,
    orderBy,
    runTransaction,
    setDoc,
    Timestamp,
    updateDoc,
    writeBatch,
    query,
} from 'firebase/firestore';

// TODO: show error modals for false request function returns

/**
 * Fetches the meetings in order of recency
 *
 * Count: number of meetings fetched
 */
export const getMeetings = async (roles, count) => {
    try {
        // get last meeting
        const meetingQuery = count
            ? query(
                  collection(db, 'meetings'),
                  orderBy('date', 'asc'),
                  limit(count)
              )
            : query(collection(db, 'meetings'), orderBy('date', 'asc'));

        const meetingSnapshot = await getDocs(meetingQuery);

        if (meetingSnapshot.empty)
            return { success: false, message: 'No meeting found.' };

        const meetingsData = [];

        const userMeetings = {};

        for (const meetingDoc of meetingSnapshot.docs) {
            const meeting = {
                id: meetingDoc.id,
                ...meetingDoc.data(),
                date: meetingDoc.data().date.toDate(),
            };

            const eventsRef = collection(db, 'meetings', meeting.id, 'events');
            const eventsSnapshot = await getDocs(eventsRef);

            userMeetings[meeting.id] = { events: {} };

            const allEventsData = [];

            for (const eventDoc of eventsSnapshot.docs) {
                const participationRef = collection(
                    db,
                    'meetings',
                    meeting.id,
                    'events',
                    eventDoc.id,
                    'participationInfo'
                );

                const participantsDocRef = doc(
                    participationRef,
                    'participants'
                );
                const preferencesDocRef = doc(participationRef, 'preferences');

                const [participantsSnap, preferencesSnap] = await Promise.all([
                    getDoc(participantsDocRef),
                    getDoc(preferencesDocRef),
                ]);

                const participantsMap = participantsSnap.exists()
                    ? participantsSnap.data()
                    : {};

                // set user meetings
                const [_, userParticipation] = Object.entries(
                    participantsMap
                ).find(
                    ([uid, _participant]) => uid === auth.currentUser.uid
                ) ?? ['', {}];

                userMeetings[meeting.id].events[eventDoc.id] =
                    userParticipation;

                const backups = Object.entries(participantsMap)
                    .filter(
                        ([_uid, participant]) =>
                            participant.backup && !participant.cancelled
                    )
                    .map(([uid, participant]) => ({
                        id: uid,
                        name: participant.name,
                        email: participant.email,
                        officer: getUserRole(roles, uid).role == 'officer',
                    }));

                const participants = Object.entries(participantsMap)
                    .filter(
                        ([_uid, participant]) =>
                            !participant.backup && !participant.cancelled
                    )
                    .map(([uid, participant]) => ({
                        id: uid,
                        name: participant.name,
                        email: participant.email,
                        officer: getUserRole(roles, uid).role == 'officer',
                        substitutingFor: participant.substitutingFor,
                    }));

                const cancelled = Object.entries(participantsMap)
                    .filter(([_uid, participant]) => participant.cancelled)
                    .map(([uid, participant]) => ({
                        id: uid,
                        name: participant.name,
                        email: participant.email,
                        officer: getUserRole(roles, uid).role == 'officer',
                        cancelledDate: participant.cancelledDate,
                    }));

                const preferences = preferencesSnap.exists()
                    ? preferencesSnap.data()
                    : {};

                allEventsData.push({
                    id: eventDoc.id,
                    ...eventDoc.data(),
                    startDate: eventDoc.data().startDate.toDate(),
                    endDate: eventDoc.data().endDate.toDate(),
                    preferences,
                    backups,
                    participants,
                    cancelled,
                });
            }

            allEventsData.sort((a, b) => {
                return a.startDate - b.startDate;
            });
            meetingsData.push({ ...meeting, events: allEventsData });
        }

        return { success: true, data: meetingsData, userMeetings };
    } catch (error) {
        const msg = `Error fetching meetings: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

/**
 * Deletes a meeting
 */
export const deleteMeeting = async (meetingId) => {
    try {
        const meetingRef = doc(db, 'meetings', meetingId);

        await deleteDoc(meetingRef);

        return { success: true };
    } catch (error) {
        const msg = `Error deleting meeting: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

/**
 * Changes a meeting's date
 */
export const editMeetingDate = async (meetingId, newDate) => {
    try {
        const meetingRef = doc(db, 'meetings', meetingId);

        await updateDoc(meetingRef, {
            date: Timestamp.fromDate(newDate),
        });

        return { success: true };
    } catch (error) {
        const msg = `Error editing meeting date: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

/**
 * Saves the user's preferences if the meeting is in progress
 */
export const savePreferences = async (
    preferences,
    lastPreferences,
    meetingId,
    uid
) => {
    try {
        const batch = writeBatch(db);
        const newEventIds = new Set(preferences.map((p) => p.eventId));

        lastPreferences.forEach((lastPref) => {
            if (!newEventIds.has(lastPref.eventId)) {
                const docRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    lastPref.eventId,
                    'participationInfo',
                    'preferences'
                );

                const deletionData = {
                    [uid]: deleteField(),
                };

                batch.update(docRef, deletionData);
            }
        });

        preferences.forEach((pref) => {
            const { eventId, ...updateData } = pref;

            const docRef = doc(
                db,
                'meetings',
                meetingId,
                'events',
                eventId,
                'participationInfo',
                'preferences'
            );

            batch.update(docRef, { [uid]: updateData });
        });

        await batch.commit();

        return { success: true };
    } catch (error) {
        const msg = `Error saving preferences: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

/**
 * Sets cancelled for user signed up.
 */
export const cancelEvent = async (meetingId, eventId, userId) => {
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
            [userId]: {
                cancelled: true,
                backup: false,
                email: auth.currentUser.email,
                name: auth.currentUser.displayName,
                cancelledDate: Date.now(),
            },
        });

        return { success: true };
    } catch (error) {
        const msg = `Error cancelling event: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

/**
 * Creates a new meeting
 */
export const createMeeting = async (meetingDate, newUUID) => {
    try {
        const meetingRef = doc(db, 'meetings', newUUID);

        await setDoc(meetingRef, {
            date: Timestamp.fromDate(meetingDate),
            ended: false,
        });

        return { success: true };
    } catch (error) {
        console.error('Error creating meeting: ', error);
        return false;
    }
};

/**
 * Create a new event
 */
export const createEvent = async (meetingId, eventData, eventUUID) => {
    try {
        const eventRef = doc(db, 'meetings', meetingId, 'events', eventUUID);
        const preferencesRef = doc(
            collection(eventRef, 'participationInfo'),
            'preferences'
        );
        const participantsRef = doc(
            collection(eventRef, 'participationInfo'),
            'participants'
        );

        const batch = writeBatch(db);

        batch.set(eventRef, {
            ...eventData,
            startDate: Timestamp.fromMillis(eventData.startDate),
            endDate: Timestamp.fromMillis(eventData.endDate),
        });
        batch.set(preferencesRef, {});
        batch.set(participantsRef, {});

        await batch.commit();

        return { success: true };
    } catch (error) {
        const msg = `Error creating event: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

/**
 * Edits existing event
 */
export const editEvent = async (meetingId, eventData, eventId) => {
    try {
        const {
            participants,
            backups,
            cancelled,
            preferences,
            id,
            ...cleanedEventData
        } = eventData;
        cleanedEventData.startDate = Timestamp.fromMillis(
            cleanedEventData.startDate
        );
        cleanedEventData.endDate = Timestamp.fromMillis(
            cleanedEventData.endDate
        );

        const eventRef = doc(db, 'meetings', meetingId, 'events', eventId);

        const result = await runTransaction(db, async (transaction) => {
            const docSnap = await transaction.get(eventRef);

            if (!docSnap.exists()) {
                return null;
            }

            const updatedData = {
                ...docSnap.data(),
                ...cleanedEventData,
            };

            transaction.update(eventRef, updatedData);

            return true;
        });

        if (!result) {
            return {
                success: false,
                message: 'Event no longer exists.',
                code: 'no_longer_exists',
            };
        }

        return { success: true };
    } catch (error) {
        const msg = `Error editing event: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

/**
 * Deletes an event
 */
export const deleteEvent = async (meetingId, eventId) => {
    try {
        const eventRef = doc(db, 'meetings', meetingId, 'events', eventId);

        await deleteDoc(eventRef);

        return { success: true };
    } catch (error) {
        const msg = `Error deleting event: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

/**
 * Ends a meeting
 */
export const endMeeting = async (meetingId) => {
    try {
        const meetingRef = doc(db, 'meetings', meetingId);

        await updateDoc(meetingRef, { ended: true });

        return { success: true };
    } catch (error) {
        const msg = `Error ending meeting: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};
