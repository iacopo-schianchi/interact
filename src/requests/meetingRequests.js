import { db, auth } from '../firebase';
import {
    arrayRemove,
    arrayUnion,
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
    diffShifts,
} from '../utils/helpers';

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
            attendance: [],
        });

        return { success: true };
    } catch (error) {
        const msg = `Error creating meeting: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

/**
 * Create a new event
 */
export const createEvent = async (meetingId, eventDataIn, eventUUID) => {
    try {
        const { shifts, maxShifts, ...eventData } = eventDataIn;

        const batch = writeBatch(db);

        // created with shifts
        if (shifts.length > 0) {
            shifts.forEach((shift, i) => {
                const shiftEvent = {
                    ...eventData,
                    // ensure per-shift fields override any event-level defaults
                    startDate: Timestamp.fromMillis(shift.startDate),
                    endDate: Timestamp.fromMillis(shift.endDate),
                    totalSpots: Number(shift.totalSpots),
                    eventCount: Number(shift.eventCount),
                    shift: i + 1,
                    shiftEventId: eventUUID,
                };
                const eventRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    shift.id
                );

                const preferencesRef = doc(
                    collection(eventRef, 'participationInfo'),
                    'preferences'
                );

                const participantsRef = doc(
                    collection(eventRef, 'participationInfo'),
                    'participants'
                );

                batch.set(eventRef, shiftEvent);
                batch.set(preferencesRef, {});
                batch.set(participantsRef, {});
            });

            const meetingShiftRef = doc(db, 'meetings', meetingId);

            batch.update(meetingShiftRef, {
                [`shiftEvents.${eventUUID}`]: {
                    name: eventData.name,
                    maxShifts: maxShifts !== null ? Number(maxShifts) : null,
                    shifts: shifts.map((shift) => shift.id),
                },
            });

            await batch.commit();

            return { success: true };
        }

        const eventRef = doc(db, 'meetings', meetingId, 'events', eventUUID);

        const preferencesRef = doc(
            collection(eventRef, 'participationInfo'),
            'preferences'
        );

        const participantsRef = doc(
            collection(eventRef, 'participationInfo'),
            'participants'
        );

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
export const editEvent = async (
    meetingId,
    eventData,
    eventId,
    prevShifts = []
) => {
    try {
        const {
            participants,
            backups,
            cancelled,
            preferences,
            id,
            shifts,
            shiftCount,
            maxShifts,
            ...cleanedEventData
        } = eventData;

        const newShifts = shifts.map((shift) => ({
            id: shift.id,
            startDate: new Date(shift.startDate),
            endDate: new Date(shift.endDate),
            eventCount: Number(shift.eventCount),
            totalSpots: Number(shift.totalSpots),
        }));

        if (newShifts.length > 0 || prevShifts.length > 0) {
            if (prevShifts.length === 0) {
                cleanedEventData.shiftEventId = eventId;
            }

            const { added, changed, removed } = diffShifts(
                prevShifts,
                newShifts
            );

            cleanedEventData.startDate = Timestamp.fromMillis(
                cleanedEventData.startDate
            );
            cleanedEventData.endDate = Timestamp.fromMillis(
                cleanedEventData.endDate
            );

            const batch = writeBatch(db);

            added.forEach((shift) => {
                const shiftEvent = {
                    ...cleanedEventData,
                    ...shift,
                    shift: shifts.findIndex((s) => s.id === shift.id) + 1,
                };

                const eventRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    shift.id
                );
                const preferencesRef = doc(
                    collection(eventRef, 'participationInfo'),
                    'preferences'
                );

                const participantsRef = doc(
                    collection(eventRef, 'participationInfo'),
                    'participants'
                );

                batch.set(eventRef, shiftEvent);
                batch.set(preferencesRef, {});
                batch.set(participantsRef, {});
            });

            changed.forEach((shift) => {
                const shiftEvent = {
                    ...cleanedEventData,
                    ...shift.new,
                    shift: shifts.findIndex((s) => s.id === shift.new.id) + 1,
                };

                const eventRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    shift.new.id
                );

                batch.update(eventRef, shiftEvent);
            });

            removed.forEach((shift) => {
                const eventRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    shift.id
                );

                const preferencesRef = doc(
                    collection(eventRef, 'participationInfo'),
                    'preferences'
                );

                const participantsRef = doc(
                    collection(eventRef, 'participationInfo'),
                    'participants'
                );

                batch.delete(preferencesRef);
                batch.delete(participantsRef);
                batch.delete(eventRef);
            });

            newShifts.forEach((shift, index) => {
                const eventRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    shift.id
                );
                const alreadyUpdated =
                    added.some((s) => s.id === shift.id) ||
                    changed.some((s) => s.new.id === shift.id);
                if (!alreadyUpdated) {
                    batch.update(eventRef, {
                        ...cleanedEventData,
                        eventCount: Number(shift.eventCount),
                        shift: index + 1,
                    });
                }
            });

            const meetingShiftRef = doc(db, 'meetings', meetingId);

            batch.update(meetingShiftRef, {
                [`shiftEvents.${cleanedEventData.shiftEventId}`]: {
                    name: cleanedEventData.name,
                    maxShifts: maxShifts !== null ? Number(maxShifts) : null,
                    shifts: newShifts.map((shift) => shift.id),
                },
            });

            if (newShifts.length === 0) {
                batch.update(meetingShiftRef, {
                    [`shiftEvents.${cleanedEventData.shiftEventId}`]:
                        deleteField(),
                });
                const firstShiftId = prevShifts[0]?.id;
                const firstShiftRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    firstShiftId
                );
                const preferencesRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    firstShiftId,
                    'participationInfo',
                    'preferences'
                );
                const participantsRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    firstShiftId,
                    'participationInfo',
                    'participants'
                );

                const { shifts, shiftEventId, ...cleanedFirstShiftData } =
                    cleanedEventData;

                batch.set(preferencesRef, {});
                batch.set(participantsRef, {});
                batch.set(firstShiftRef, cleanedFirstShiftData);
            } else if (prevShifts.length === 0) {
                const singleEventRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    eventId
                );

                const preferencesRef = doc(
                    collection(singleEventRef, 'participationInfo'),
                    'preferences'
                );

                const participantsRef = doc(
                    collection(singleEventRef, 'participationInfo'),
                    'participants'
                );

                batch.delete(participantsRef);
                batch.delete(preferencesRef);
                batch.delete(singleEventRef);
            }

            await batch.commit();

            return { success: true };
        }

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
export const deleteEvent = async (meetingId, event) => {
    try {
        if (event.shiftEventId) {
            const batch = writeBatch(db);

            event.shifts.forEach((shift) => {
                const eventRef = doc(
                    db,
                    'meetings',
                    meetingId,
                    'events',
                    shift.id
                );

                const preferencesRef = doc(
                    collection(eventRef, 'participationInfo'),
                    'preferences'
                );

                const participantsRef = doc(
                    collection(eventRef, 'participationInfo'),
                    'participants'
                );

                batch.delete(participantsRef);
                batch.delete(preferencesRef);
                batch.delete(eventRef);
            });

            const meetingShiftRef = doc(db, 'meetings', meetingId);

            batch.update(meetingShiftRef, {
                [`shiftEvents.${event.shiftEventId}`]: deleteField(),
            });

            batch.commit();

            return { success: true };
        }

        const eventId = event.id;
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
    userAttendance,
    currentYear
) => {
    try {
        await runTransaction(db, async (transaction) => {
            const eventRef = doc(db, 'meetings', meetingId, 'events', eventId);
            transaction.update(eventRef, { ended: true });

            const statisticsRef = doc(
                db,
                'statistics',
                'users',
                'years',
                String(currentYear)
            );
            for (const user of userAttendance) {
                transaction.update(statisticsRef, {
                    [`${user.id}.events`]: increment(Number(user.eventCount)),
                    [`${user.id}.volunteerMinutes`]: increment(
                        Number(user.volunteerMinutes)
                    ),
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
                preferences: prefSnap.exists() ? prefSnap.data() : {},
            };
        });

        return Promise.all(eventPromises);
    } catch (error) {
        const msg = `Error fetching event preferences: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

export const saveMeetingAttendance = async (meetingId, present) => {
    try {
        const meetingRef = doc(db, 'meetings', meetingId);

        await updateDoc(meetingRef, {
            attendance: arrayUnion(...present),
        });

        const updatedDoc = await getDoc(meetingRef);

        if (!updatedDoc.exists()) {
            return { success: false, message: 'Meeting not found' };
        }

        return { success: true, data: updatedDoc.data() };
    } catch (error) {
        const msg = `Error saving meeting attendance: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};

export const removeFromAttendance = async (meetingId, uid) => {
    try {
        const meetingRef = doc(db, 'meetings', meetingId);

        await updateDoc(meetingRef, {
            attendance: arrayRemove(uid),
        });

        const updatedDoc = await getDoc(meetingRef);

        if (!updatedDoc.exists()) {
            return { success: false, message: 'Meeting not found' };
        }

        return { success: true, data: updatedDoc.data() };
    } catch (error) {
        const msg = `Error removing ${uid} attendance: ${error}`;
        console.error(msg);
        return { success: false, message: msg };
    }
};
