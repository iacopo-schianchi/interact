import {
    ref,
    get,
    query,
    orderByChild,
    limitToLast,
    set,
    update,
    remove,
    runTransaction,
} from 'firebase/database';
import { db } from '../firebase';
import { mapToArray } from '../utils/helpers';

// TODO: show error modals for false request function returns

/**
 * Fetches the most recent meeting that happened
 */
export const getLastMeeting = async (roles) => {
    try {
        const meetingRef = ref(db, 'meetings');
        const q = query(meetingRef, orderByChild('date'), limitToLast(1));

        const snapshot = await get(q);
        if (!snapshot.exists()) {
            console.error('No meetings found.');
            return null;
        }

        // get user data to add participant list to meeting object
        const userRef = ref(db, `users`);
        const userSnapshot = await get(userRef);
        const users = userSnapshot.exists() ? userSnapshot.val() : {};
        const usersArray = mapToArray(users);

        const meetingData = snapshot.val();
        const meetingId = Object.keys(meetingData)[0];

        if (!meetingData[meetingId]?.events) {
            return { id: meetingId, ...meetingData[meetingId] };
        }

        meetingData[meetingId]['events'] = mapToArray(
            meetingData[meetingId]['events']
        );
        meetingData[meetingId].events = meetingData[meetingId].events.map(
            (event) => ({
                ...event,

                // Add participants to event object
                participants: usersArray
                    .filter(
                        ({ meetings }) =>
                            meetings?.[meetingId]?.events?.[event.id] &&
                            !meetings[meetingId].events[event.id].cancelled &&
                            !meetings[meetingId].events[event.id].backup
                    )
                    .map((user) => ({
                        id: user.id,
                        name: user.name,
                        officer: !!roles.officers[user.id],
                    })),

                // Add backups to event object
                backups: usersArray
                    .filter(
                        ({ meetings }) =>
                            meetings?.[meetingId]?.events?.[event.id] &&
                            !meetings[meetingId].events[event.id].cancelled &&
                            meetings[meetingId].events[event.id].backup
                    )
                    .map((user) => ({
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        officer: !!roles.officers[user.id],
                    })),

                // Add cancelled members to event object
                cancelled: usersArray
                    .filter(
                        ({ meetings }) =>
                            meetings?.[meetingId]?.events?.[event.id] &&
                            meetings[meetingId].events[event.id].cancelled
                    )
                    .map((user) => ({
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        cancelledDate:
                            user?.meetings?.[meetingId]?.events?.[event.id]
                                .cancelledDate,
                    })),
            })
        );

        return { id: meetingId, ...meetingData[meetingId] };
    } catch (error) {
        console.error('Error fetching user role:', error);
        return false;
    }
};

export const getAllMeetings = async (roles) => {
    try {
        const meetingRef = ref(db, 'meetings');
        const meetingSnap = await get(meetingRef);

        if (!meetingSnap.exists()) return [];

        let meetingsData = meetingSnap.val();

        // get user data to add participant list to meeting object
        const userRef = ref(db, `users`);
        const userSnapshot = await get(userRef);
        const users = userSnapshot.exists() ? userSnapshot.val() : {};
        const usersArray = mapToArray(users);

        meetingsData = mapToArray(meetingsData);
        meetingsData = meetingsData.map((meeting) => ({
            ...meeting,
            events: meeting?.events ? mapToArray(meeting.events) : [],
        }));

        for (const meetingData of meetingsData) {
            const meetingId = meetingData.id;
            if (!meetingData.events) {
                continue;
            }
            meetingData.events = meetingData.events.map((event) => ({
                ...event,

                // Add participants to event object
                participants: usersArray
                    .filter(
                        ({ meetings }) =>
                            meetings?.[meetingId]?.events?.[event.id] &&
                            !meetings[meetingId].events[event.id].cancelled &&
                            !meetings[meetingId].events[event.id].backup
                    )
                    .map((user) => ({
                        id: user.id,
                        name: user.name,
                        officer: !!roles.officers[user.id],
                    })),

                // Add backups to event object
                backups: usersArray
                    .filter(
                        ({ meetings }) =>
                            meetings?.[meetingId]?.events?.[event.id] &&
                            !meetings[meetingId].events[event.id].cancelled &&
                            meetings[meetingId].events[event.id].backup
                    )
                    .map((user) => ({
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        officer: !!roles.officers[user.id],
                    })),

                // Add cancelled members to event object
                cancelled: usersArray
                    .filter(
                        ({ meetings }) =>
                            meetings?.[meetingId]?.events?.[event.id] &&
                            meetings[meetingId].events[event.id].cancelled
                    )
                    .map((user) => ({
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        cancelledDate:
                            user?.meetings?.[meetingId]?.events?.[event.id]
                                .cancelledDate,
                    })),
            }));
        }

        meetingsData.sort((a, b) => a.date - b.date);

        return meetingsData;
    } catch (error) {
        console.error('Error fetching user role:', error);
        return false;
    }
};

/**
 * Deletes a meeting
 */
export const deleteMeeting = async (meetingId) => {
    try {
        const meetingRef = ref(db, `meetings/${meetingId}`);

        remove(meetingRef);

        return true;
    } catch (error) {
        console.error('Error deleting meeting:', error);
        return false;
    }
};

/**
 * Changes a meeting's date
 */
export const editMeetingDate = async (meetingId, newDate) => {
    try {
        const meetingRef = ref(db, `meetings/${meetingId}`);

        const result = await runTransaction(meetingRef, (currentData) => {
            if (currentData === null) {
                return;
            }

            return {
                ...currentData,
                date: newDate,
            };
        });

        if (!result.committed) {
            console.warn(`Meeting ${meetingId} no longer exists.`);
            return {
                success: false,
                message: 'Meeting no longer exists.',
                code: 'no_longer_exists',
            };
        }

        return { success: true };
    } catch (error) {
        console.error('Error changing meeting date:', error);
        return { success: false, message: error.message };
    }
};

/**
 * Gets the user's preferences for a meeting
 */
export const fetchPreferences = async (meetingId, uid) => {
    try {
        const preferenceRef = ref(
            db,
            `users/${uid}/meetings/${meetingId}/preferences`
        );
        const preferenceSnap = await get(preferenceRef);

        if (!preferenceSnap.exists()) return { preferences: [] };

        return preferenceSnap.val();
    } catch (error) {
        console.error('Error fetching preferences:', error);
        return false;
    }
};

/**
 * Saves the user's preferences if the meeting is in progress
 */
export const savePreferences = async (preferences, meetingId, uid) => {
    try {
        const prefRef = ref(
            db,
            `users/${uid}/meetings/${meetingId}/preferences`
        );
        await set(prefRef, preferences);

        return true;
    } catch (error) {
        console.error('Error saving preferences:', error);
        return false;
    }
};

/**
 * Sets cancelled for user signed up.
 */
export const cancelEvent = async (meetingId, eventId, userId) => {
    try {
        const eventRef = ref(
            db,
            `users/${userId}/meetings/${meetingId}/events/${eventId}`
        );
        await update(eventRef, { cancelled: true, cancelledDate: Date.now() });

        return true;
    } catch (error) {
        console.error('Error cancelling event: ', error);
        return false;
    }
};

/**
 * Creates a new meeting
 */
export const createMeeting = async (meetingDate, newUUID) => {
    try {
        const meetingRef = ref(db, `meetings/${newUUID}`);

        await set(meetingRef, {
            date: meetingDate,
            ended: false,
            events: {},
        });

        return true;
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
        const eventRef = ref(db, `meetings/${meetingId}/events/${eventUUID}`);

        await set(eventRef, eventData);

        return true;
    } catch (error) {
        console.error('Error creating event: ', error);
        return false;
    }
};

/**
 * Edits existing event
 */
export const editEvent = async (meetingId, eventData, eventId) => {
    try {
        const eventRef = ref(db, `meetings/${meetingId}/events/${eventId}`);

        const result = await runTransaction(eventRef, (currentData) => {
            if (currentData === null) {
                return;
            }

            return {
                ...currentData,
                ...eventData,
            };
        });

        if (!result.committed) {
            console.warn(`Event ${eventId} no longer exists.`);
            return {
                success: false,
                message: 'Event no longer exists.',
                code: 'no_longer_exists',
            };
        }

        return { success: true };
    } catch (error) {
        console.error('Error editing event:', error);
        return { success: false, message: error.message };
    }
};

/**
 * Deletes an event
 */
export const deleteEvent = async (meetingId, eventId) => {
    try {
        const eventRef = ref(db, `meetings/${meetingId}/events/${eventId}`);

        await remove(eventRef);

        return true;
    } catch (error) {
        console.error('Error deleting event: ', error);
        return false;
    }
};

/**
 * Ends a meeting
 */
export const endMeeting = async (meetingId) => {
    try {
        const meetingRef = ref(db, `meetings/${meetingId}`);
        const snapshot = await get(meetingRef);

        if (!snapshot.exists()) {
            console.warn(`Meeting ${meetingId} does not exist.`);
            return { success: false, message: 'Meeting no longer exists.' };
        }

        const endedRef = ref(db, `meetings/${meetingId}/ended`);
        await set(endedRef, true);

        return { success: true };
    } catch (error) {
        console.error('Error ending meeting:', error);
        return { success: false, message: error.message };
    }
};
