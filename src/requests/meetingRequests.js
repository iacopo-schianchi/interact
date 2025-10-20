import { db, auth } from '../firebase';
import {
    collection,
    deleteField,
    doc,
    getDoc,
    getDocs,
    increment,
    orderBy,
    query,
    runTransaction,
    setDoc,
    Timestamp,
    updateDoc,
    where,
    writeBatch,
} from 'firebase/firestore';
import {
    deleteEventRecursively,
    deleteMeetingRecursively,
} from '../utils/helpers';

// TODO: show error modals for false request function returns

/**
 * Deletes a meeting
 */
export const deleteMeeting = async (meetingId) => {
    try {
        const meetingRef = doc(db, 'meetings', meetingId);

        await deleteMeetingRecursively(meetingRef);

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
                cancelledDate: Timestamp.now(),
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

        await deleteEventRecursively(eventRef);

        return { success: true };
    } catch (error) {
        const msg = `Error deleting event: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

export const updateParticipation = async (
    meetingId,
    eventId,
    participants,
    backups
) => {
    try {
        const participantsRef = doc(
            db,
            'meetings',
            meetingId,
            'events',
            eventId,
            'participationInfo',
            'participants'
        );

        const backupMap = {};
        (backups || []).forEach((backup) => {
            backupMap[backup] = {
                backup: true,
                cancelled: false,
            };
        });

        const participantMap = {};
        (participants || []).forEach((participant) => {
            participantMap[participant] = {
                backup: false,
                cancelled: false,
                substitutingFor: null,
            };
        });

        const updateData = { ...backupMap, ...participantMap };

        await setDoc(participantsRef, updateData);

        return { success: true };
    } catch (error) {
        const msg = `Error updating participation: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

/**
 * Ends a meeting
 *
 * TODO: delete 2 meetings back
 */
export const endMeeting = async (meetingId, eventAssignment) => {
    try {
        const meetingRef = doc(db, 'meetings', meetingId);

        const meetingSnap = await getDoc(meetingRef);
        if (!meetingSnap.exists()) {
            return { success: false, message: 'Meeting not found' };
        }
        const meetingData = meetingSnap.data();
        const meetingDate = meetingData.date;

        await runTransaction(db, async (transaction) => {
            transaction.set(meetingRef, { ended: true }, { merge: true });

            for (const [eventId, { participants, backups }] of Object.entries(
                eventAssignment
            )) {
                const participantsRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    eventId,
                    'participationInfo',
                    'participants'
                );

                const backupMap = {};
                (backups || []).forEach((backup) => {
                    backupMap[backup] = {
                        backup: true,
                        cancelled: false,
                    };
                });

                const participantMap = {};
                (participants || []).forEach((participant) => {
                    participantMap[participant] = {
                        backup: false,
                        cancelled: false,
                        substitutingFor: null,
                    };
                });

                const updateData = { ...backupMap, ...participantMap };

                transaction.set(participantsRef, updateData, { merge: true });
            }
        });

        const meetingsRef = collection(db, 'meetings');
        const olderMeetingsQuery = query(
            meetingsRef,
            where('date', '<', meetingDate),
            orderBy('date', 'desc')
        );

        const olderSnap = await getDocs(olderMeetingsQuery);
        const olderMeetings = olderSnap.docs;

        for (let i = 1; i < olderMeetings.length; i++) {
            const oldMeeting = olderMeetings[i];
            await deleteMeeting(oldMeeting.id);
        }

        return { success: true };
    } catch (error) {
        const msg = `Error ending meeting: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

export const endEventAttendance = async (
    meetingId,
    eventId,
    attended,
    missed,
    eventCount,
    minutes,
    currentYear
) => {
    try {
        await runTransaction(db, async (transaction) => {
            const eventRef = doc(db, 'meetings', meetingId, 'events', eventId);
            transaction.update(eventRef, { ended: true });

            for (const attendee of attended) {
                const statisticsRef = doc(
                    db,
                    'statistics',
                    'users',
                    'years',
                    String(currentYear)
                );
                transaction.update(statisticsRef, {
                    [`${attendee}.events`]: increment(eventCount),
                    [`${attendee}.volunteerMinutes`]: increment(minutes),
                });
            }

            for (const missedUser of missed) {
                const statisticsRef = doc(
                    db,
                    'statistics',
                    'users',
                    'years',
                    String(currentYear)
                );
                transaction.update(statisticsRef, {
                    [`${missedUser}.events`]: increment(-1),
                });
            }
        });

        return { success: true };
    } catch (error) {
        const msg = `Error finalizing attendance: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

/**
 * Fetches event preferences and returns the edited events array
 */
export const getEventPreferences = async (meetingId, events) => {
    try {
        const eventPromises = events.map(async (event) => {
            const prefRef = doc(
                db,
                `meetings/${meetingId}/events/${event.id}/participationInfo/preferences`
            );

            const prefSnap = await getDoc(prefRef);

            return {
                ...event,
                preferences: prefSnap.exists() ? prefSnap.data() : null,
            };
        });

        return Promise.all(eventPromises);
    } catch (error) {
        const msg = `Error fetching event preferences: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};
