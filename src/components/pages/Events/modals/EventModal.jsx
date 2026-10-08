import EventCard from '../EventCard';
import './EventModal.css';
import { usePreferences } from '../../../../context/PreferenceContext';
import { useMeeting } from '../../../../context/MeetingContext';
import { useModal } from '../../../../context/ModalContext';
import { useUser } from '../../../../context/UserContext';
import Button from '../../../reusable/Button/Button';
import ReorderEventModal from '../modals/ReorderEventModal';
import EditFriendsModal from '../modals/EditFriendsModal';
import SignUpModal from '../modals/SignUpModal';
import { meetsEventRequirements } from '../../../../utils/helpers';
import { auth } from '../../../../firebase';
import { useEffect, useState } from 'react';

export default function EventModal({ event }) {
    const { preferences, setPreferences } = usePreferences();
    const { meetings } = useMeeting();
    const { openModal, closeModal } = useModal();
    const { user } = useUser();
    const [isMobile, setIsMobile] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth < 614 : false,
    );

    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 614);
        onResize();
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    const currentMeeting = meetings ? meetings[meetings.length - 1] : null;
    const lastMeeting = meetings?.length > 0 ? meetings[0] : null;

    function addEvent(eventId) {
        setPreferences((prev) => [
            ...prev,
            {
                eventId,
                rank: preferences.filter((p) => p.rank != -1).length + 1,
                friends: [],
                email: auth.currentUser.email,
                name: auth.currentUser.displayName,
            },
        ]);
    }

    function removeEvent(eventId) {
        setPreferences((prev) => {
            const updated = prev.filter(
                (preference) => preference.eventId !== eventId,
            );

            const ranked = updated.map((pref, idx) =>
                pref.rank === -1
                    ? pref
                    : {
                          ...pref,
                          rank: idx + 1,
                      },
            );

            return ranked;
        });
    }

    async function addBackup(eventId) {
        setPreferences((prev) => [
            ...prev,
            {
                eventId,
                rank: -1,
                friends: [],
                email: auth.currentUser.email,
                name: auth.currentUser.displayName,
            },
        ]);
    }

    function openReorder() {
        openModal(
            <ReorderEventModal
                preferences={preferences}
                setPreferences={setPreferences}
                prevEvents={lastMeeting?.events ?? []}
                events={currentMeeting?.events ?? []}
            />,
        );
    }

    function openEditFriends(eventId) {
        openModal(
            <EditFriendsModal
                eventId={eventId}
                preferences={preferences}
                setPreferences={setPreferences}
            />,
        );
    }

    let lastShift = event;
    if (event.shiftEventId && currentMeeting) {
        currentMeeting.events
            .filter((e) => e.shiftEventId === event.shiftEventId)
            .forEach((e) => {
                if (e.shift > lastShift.shift) lastShift = e;
            });
    }

    const eventObj = event.shiftEventId
        ? { ...event, shiftCount: lastShift.shift }
        : event;

    const eventPref = preferences?.find((p) => p.eventId === event.id);

    let actions = eventPref ? (
        [
            <Button
                key="remove"
                text="Remove"
                bsIcon="dash-circle"
                type="dark"
                onClick={() => removeEvent(event.id)}
            />,
            <Button
                key="reorder"
                text={`Reorder (${
                    eventPref.rank === -1 ? 'backup' : eventPref.rank
                })`}
                bsIcon="list-ol"
                type="outline"
                onClick={openReorder}
            />,
            <Button
                key="editFriends"
                text="Edit friends"
                bsIcon="pencil-square"
                type="outline"
                onClick={() => openEditFriends(event.id)}
            />,
        ]
    ) : (
        <Button
            text="Select"
            bsIcon="circle"
            type="outline"
            onClick={() => addEvent(event.id)}
        />
    );

    let meetsRequirements =
        (user?.allUserStatistics?.[auth.currentUser.uid]?.events ?? 0) >=
        event.minEvents;
    if (lastMeeting)
        meetsRequirements = meetsEventRequirements(
            event,
            user?.allUserStatistics?.[auth.currentUser.uid],
            lastMeeting?.events,
            auth.currentUser.uid,
            user?.statsConfig?.bannedEmails || [],
        );

    if (!meetsRequirements && event.onlyBackup) {
        actions = (
            <>
                <p>You can only sign up as a backup</p>
                {eventPref ? (
                    <Button
                        text="Remove"
                        bsIcon="dash-circle"
                        onClick={() => removeEvent(event.id)}
                        type="dark"
                    />
                ) : (
                    <Button
                        text="Sign up"
                        bsIcon="circle"
                        onClick={() => addBackup(event.id)}
                    />
                )}
            </>
        );
    } else if (!meetsRequirements) {
        actions = (
            <div
                style={{
                    maxWidth: 200,
                    textAlign: 'end',
                    display: 'flex',
                    gap: 10,
                }}
            >
                <p>You do not meet the requirements for this event</p>
                <i className="bi bi-info-circle-fill"></i>
            </div>
        );
    }

    const closeButton = (
        <button
            className={`close-button ${isMobile ? 'mobile' : ''}`}
            onClick={() => closeModal()}
            style={{ marginBottom: 10 }}
        >
            <i className="bi bi-x-lg"></i>
        </button>
    );

    return (
        <div className="event-modal modal-overlay" onClick={() => closeModal()}>
            <div
                onClick={(e) => e.stopPropagation()}
                className="card-container"
            >
                {isMobile && closeButton}
                <EventCard
                    event={eventObj}
                    actions={
                        <>
                            {!isMobile && closeButton} {actions}
                        </>
                    }
                />
            </div>
        </div>
    );
}
