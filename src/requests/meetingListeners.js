import {
    collection,
    query,
    orderBy,
    onSnapshot,
    doc,
    limit,
    where,
    getDocs,
} from 'firebase/firestore';
import { db } from '../firebase';

export function subscribeToMeetings(count, onUpdate, onError) {
    // TODO: add "passed" bool to meetings.
    // set to true when next meeting is ended.
    // return only where passed == false.

    const meetingQuery = count
        ? query(
              collection(db, 'meetings'),
              where('date', '<', new Date()),
              orderBy('date', 'desc'),
              limit(1)
          )
        : query(collection(db, 'meetings'), orderBy('date', 'asc'));

    return onSnapshot(
        meetingQuery,
        async (snapshot) => {
            const meetings = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
                date: doc.data().date.toDate(),
            }));

            let prevMeeting = null;

            if (count === 1 && meetings.length > 0) {
                const firstDate = meetings[0].date;

                const prevQuery = query(
                    collection(db, 'meetings'),
                    orderBy('date', 'desc'),
                    where('date', '<', firstDate),
                    limit(1)
                );

                const prevSnapshot = await getDocs(prevQuery);
                if (!prevSnapshot.empty) {
                    const prevDoc = prevSnapshot.docs[0];
                    prevMeeting = {
                        id: prevDoc.id,
                        ...prevDoc.data(),
                        date: prevDoc.data().date.toDate(),
                    };
                }
            }

            const combined = prevMeeting
                ? [prevMeeting, ...meetings]
                : meetings;
            onUpdate(combined);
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
    role,
    onUpdate,
    onError
) {
    const unsubscribers = [];

    const participantsDocRef = doc(
        db,
        'meetings',
        meetingId,
        'events',
        eventId,
        'participationInfo',
        'participants'
    );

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

    if (role === 'officer' || role === 'sponsor') {
        const preferencesDocRef = doc(
            db,
            'meetings',
            meetingId,
            'events',
            eventId,
            'participationInfo',
            'preferences'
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
    }

    return () => unsubscribers.forEach((unsub) => unsub());
}
