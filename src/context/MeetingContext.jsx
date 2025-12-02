import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useUser } from './UserContext';
import { auth } from '../firebase';
import {
    subscribeToMeetings,
    subscribeToMeetingEvents,
    subscribeToEventParticipation,
} from '../requests/meetingListeners.js';
import { getUserRole } from '../utils/helpers.js';
import { getEventPreferences } from '../requests/meetingRequests.js';

const MeetingContext = createContext();

export const MeetingProvider = ({ children }) => {
    const { user, setUser } = useUser();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [fetchedPreferences, setFetchedPreferences] = useState(false);
    const [meetings, setMeetings] = useState([]);

    const meetingsRef = useRef(meetings);
    useEffect(() => {
        meetingsRef.current = meetings;
    }, [meetings]);

    async function refetchPreferences(meeting) {
        const newEvents = await getEventPreferences(meeting.id, meeting.events);

        setMeetings((prev) => {
            if (prev.id != meeting.id) return prev;
            return { ...prev, events: newEvents };
        });
        return { ...meeting, events: newEvents };
    }

    useEffect(() => {
        if (!user?.role) return;

        let unsubscribeMeetings = null;
        const eventUnsubscribers = {};
        const participationUnsubscribers = {};

        setLoading(true);

        const limitCount = user.role === 'member' ? 1 : undefined;
        const roles = user.roles;

        unsubscribeMeetings = subscribeToMeetings(
            limitCount,
            (fetchedMeetings) => {
                let cleanedFetchedMeetings = [...fetchedMeetings];
                if (user.role !== 'member') {
                    cleanedFetchedMeetings = cleanedFetchedMeetings.map(
                        (cleanedMeeting) => {
                            const oldMeeting = meetingsRef.current.find(
                                (m) => m.id === cleanedMeeting.id
                            );
                            if (oldMeeting) {
                                return {
                                    ...cleanedMeeting,
                                    attendance: oldMeeting.attendance,
                                };
                            }
                            return cleanedMeeting;
                        }
                    );
                }
                console.log(user.role, cleanedFetchedMeetings);
                setMeetings(cleanedFetchedMeetings);

                Object.values(eventUnsubscribers).forEach((fn) => fn());
                Object.values(participationUnsubscribers).forEach((fn) => fn());

                const newUserMeetings = {};

                cleanedFetchedMeetings.forEach((meeting) => {
                    eventUnsubscribers[meeting.id] = subscribeToMeetingEvents(
                        meeting.id,
                        (unsortedEvents) => {
                            const events = [...unsortedEvents].sort(
                                (a, b) =>
                                    new Date(a.startDate) -
                                    new Date(b.startDate)
                            );
                            setMeetings((prev) =>
                                prev.map((m) =>
                                    m.id === meeting.id ? { ...m, events } : m
                                )
                            );

                            events.forEach((event) => {
                                participationUnsubscribers[
                                    `${meeting.id}-${event.id}`
                                ] = subscribeToEventParticipation(
                                    meeting.id,
                                    event.id,
                                    user.role,
                                    (update) => {
                                        if (update.type == 'participants') {
                                            const participantsMap = update.data;

                                            const backups = Object.entries(
                                                participantsMap
                                            )
                                                .filter(
                                                    ([_, p]) =>
                                                        p.backup && !p.cancelled
                                                )
                                                .map(([uid, p]) => ({
                                                    id: uid,
                                                    name: p.name,
                                                    email: p.email,
                                                    officer:
                                                        getUserRole(roles, uid)
                                                            ?.role ===
                                                        'officer',
                                                }));

                                            const participants = Object.entries(
                                                participantsMap
                                            )
                                                .filter(
                                                    ([_, p]) =>
                                                        !p.backup &&
                                                        !p.cancelled
                                                )
                                                .map(([uid, p]) => ({
                                                    id: uid,
                                                    name: p.name,
                                                    email: p.email,
                                                    officer:
                                                        getUserRole(roles, uid)
                                                            ?.role ===
                                                        'officer',
                                                    substitutingFor:
                                                        p.substitutingFor,
                                                }));

                                            const cancelled = Object.entries(
                                                participantsMap
                                            )
                                                .filter(([_, p]) => p.cancelled)
                                                .map(([uid, p]) => ({
                                                    id: uid,
                                                    name: p.name,
                                                    email: p.email,
                                                    officer:
                                                        getUserRole(roles, uid)
                                                            ?.role ===
                                                        'officer',
                                                    cancelledDate:
                                                        p.cancelledDate,
                                                }));

                                            setMeetings((prev) =>
                                                prev.map((m) =>
                                                    m.id === meeting.id
                                                        ? {
                                                              ...m,
                                                              events:
                                                                  m?.events?.map(
                                                                      (e) =>
                                                                          e.id ===
                                                                          event.id
                                                                              ? {
                                                                                    ...e,
                                                                                    participants,
                                                                                    backups,
                                                                                    cancelled,
                                                                                }
                                                                              : e
                                                                  ) ?? [],
                                                          }
                                                        : m
                                                )
                                            );

                                            const [_, userParticipation] =
                                                Object.entries(
                                                    participantsMap
                                                ).find(
                                                    ([uid]) =>
                                                        uid ===
                                                        auth.currentUser.uid
                                                ) ?? ['', {}];

                                            newUserMeetings[meeting.id] = {
                                                events: {
                                                    ...newUserMeetings[
                                                        meeting.id
                                                    ]?.events,
                                                    [event.id]:
                                                        userParticipation,
                                                },
                                            };
                                            setUser((prevUser) => ({
                                                ...prevUser,
                                                meetings: {
                                                    ...prevUser.meetings,
                                                    ...newUserMeetings,
                                                },
                                            }));
                                        }

                                        if (update.type === 'preferences') {
                                            const preferencesMap = update.data;
                                            setMeetings((prev) =>
                                                prev.map((m) =>
                                                    m.id === meeting.id
                                                        ? {
                                                              ...m,
                                                              events: m.events.map(
                                                                  (e) =>
                                                                      e.id ===
                                                                      event.id
                                                                          ? {
                                                                                ...e,
                                                                                preferences:
                                                                                    preferencesMap,
                                                                            }
                                                                          : e
                                                              ),
                                                          }
                                                        : m
                                                )
                                            );
                                        }
                                    },
                                    (err) => setError(err.message)
                                );
                            });
                        },
                        (err) => setError(err.message)
                    );
                });

                setLoading(false);
            },
            (err) => {
                setError(err.message);
                setLoading(false);
            }
        );

        return () => {
            if (unsubscribeMeetings) unsubscribeMeetings();
            Object.values(eventUnsubscribers).forEach((fn) => fn());
            Object.values(participationUnsubscribers).forEach((fn) => fn());
        };
    }, [user?.role]);

    useEffect(() => {
        if (meetings?.[0]?.events?.[0]?.participants && !fetchedPreferences) {
            (async () => {
                const updatedMeetings = await Promise.all(
                    meetings.map(async (meeting) => {
                        const newEvents = await getEventPreferences(
                            meeting.id,
                            meeting.events
                        );
                        return { ...meeting, events: newEvents };
                    })
                );

                setMeetings(updatedMeetings);
                setFetchedPreferences(true);
            })();
        }
    }, [meetings]);

    return (
        <MeetingContext.Provider
            value={{
                meetings,
                setMeetings,
                loading,
                error,
                refetchPreferences,
                refetch: () => {},
            }}
        >
            {children}
        </MeetingContext.Provider>
    );
};

export const useMeeting = () => {
    const context = useContext(MeetingContext);
    if (context === undefined) {
        throw new Error('useMeeting must be used within a MeetingProvider');
    }
    return context;
};
