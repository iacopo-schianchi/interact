import {
    collection,
    query,
    orderBy,
    onSnapshot,
    doc,
    limit,
} from 'firebase/firestore';
import { db } from '../firebase';

export function subscribeToMeetings(count, onUpdate, onError) {
    // TODO: add "passed" bool to meetings.
    // set to true when next meeting is ended.
    // return only where passed == false.
    const meetingQuery = count
        ? query(
              collection(db, 'meetings'),
              orderBy('date', 'asc'),
              limit(count)
          )
        : query(collection(db, 'meetings'), orderBy('date', 'asc'));

    return onSnapshot(
        meetingQuery,
        (snapshot) => {
            const meetings = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
                date: doc.data().date.toDate(),
            }));
            onUpdate(meetings);
        },
        onError
    );
}

export function subscribeToMeetingEvents(meetingId, onUpdate, onError) {
    const eventsRef = collection(db, 'meetings', meetingId, 'events');

    return onSnapshot(
        eventsRef,
        (snapshot) => {
            const events = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
                startDate: doc.data().startDate.toDate(),
                endDate: doc.data().endDate.toDate(),
            }));
            onUpdate(events);
        },
        onError
    );
}

export function subscribeToEventParticipation(
    meetingId,
    eventId,
    onUpdate,
    onError
) {
    const participantsDocRef = doc(
        db,
        'meetings',
        meetingId,
        'events',
        eventId,
        'participationInfo',
        'participants'
    );
    const preferencesDocRef = doc(
        db,
        'meetings',
        meetingId,
        'events',
        eventId,
        'participationInfo',
        'preferences'
    );

    const unsubscribers = [];

    unsubscribers.push(
        onSnapshot(
            participantsDocRef,
            (snap) => {
                onUpdate({
                    type: 'participants',
                    data: snap.exists() ? snap.data() : { noData: true },
                });
            },
            onError
        )
    );

    unsubscribers.push(
        onSnapshot(
            preferencesDocRef,
            (snap) => {
                onUpdate({
                    type: 'preferences',
                    data: snap.exists() ? snap.data() : {},
                });
            },
            onError
        )
    );

    return () => unsubscribers.forEach((unsub) => unsub());
}
