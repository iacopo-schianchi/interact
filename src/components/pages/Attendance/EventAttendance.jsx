import { useNavigate, useParams } from 'react-router-dom';
import './EventAttendance.css';
import { useMeeting } from '../../../context/MeetingContext';
import { useUser } from '../../../context/UserContext';
import { getClubYear, getUserRole } from '../../../utils/helpers';
import { auth } from '../../../firebase';
import { useState, useEffect } from 'react';
import Button from '../../reusable/Button/Button';
import { useModal } from '../../../context/ModalContext';
import ConfirmationModal from '../../reusable/ConfirmationModal.jsx/ConfirmationModal';
import { endEventAttendance } from '../../../requests/meetingRequests';

export default function EventAttendance() {
    const { meetingId, eventId } = useParams();
    const { meetings } = useMeeting();
    const { user } = useUser();
    const { openModal, closeModal } = useModal();
    const [userAttendance, setUserAttendance] = useState({});
    const [cancelledUsers, setCancelledUsers] = useState({});
    const navigate = useNavigate();

    function getUser(uid) {
        return user?.allUserStatistics?.[uid];
    }

    const eventMeeting = meetings?.find((meeting) => meeting.id === meetingId);
    const event = eventMeeting?.events?.find((event) => event.id === eventId);

    const role = getUserRole(user?.roles, auth.currentUser.uid)?.role;
    if (role != 'officer' && role != 'sponsor')
        return <p>Only officers can take attendance</p>;

    useEffect(() => {
        if (!event) return;

        const substitutedUsers = {};
        const initialAttendance = {};
        const initialledCancelledUsers = {};

        event.participants?.forEach((participant) => {
            initialAttendance[participant.id] = false;
            if (participant.substitutingFor)
                substitutedUsers[participant.substitutingFor] = true;
        });

        event.cancelled?.forEach((participant) => {
            if (!!!substitutedUsers[participant.id]) {
                initialledCancelledUsers[participant.id] = false;
            }
        });

        setUserAttendance(initialAttendance);
        setCancelledUsers(initialledCancelledUsers);
    }, [event]);

    async function onEnd() {
        const attendedUIDs = Object.entries({
            ...userAttendance,
            ...cancelledUsers,
        })
            .filter(([_uid, attended]) => attended === true)
            .map(([uid]) => uid);

        const missedUIDs = Object.entries({
            ...userAttendance,
            ...cancelledUsers,
        })
            .filter(
                ([uid, attended]) =>
                    attended === false &&
                    getDateDifference(
                        event.startDate,
                        event.cancelled
                            ?.find((u) => u.id === uid)
                            ?.cancelledDate.toDate()
                    ).hours <= 48
            )
            .map(([uid]) => uid);

        const eventMinutes = Math.round(
            (event.endDate - event.startDate) / (1000 * 60)
        );

        await endEventAttendance(
            meetingId,
            eventId,
            attendedUIDs,
            missedUIDs,
            event.eventCount,
            eventMinutes,
            getClubYear(
                user?.statsConfig?.startMonth,
                user?.statsConfig?.startDate
            )
        );
        closeModal();
        navigate('/1');
    }

    function confirmEnd() {
        openModal(
            <ConfirmationModal
                onConfirm={onEnd}
                bodyText="If you end the event, it will no longer be visible and the attendance will be finalized"
                confirmText="End event"
            />
        );
    }

    function getDateDifference(date1, date2) {
        const diffMs = Math.abs(date2 - date1);

        const totalMinutes = Math.floor(diffMs / 1000 / 60);

        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        return {
            hours,
            minutes,
            formatted: `${String(hours)}h ${String(minutes).padStart(2, '0')}m`,
        };
    }

    const displayName = `${event?.name}${
        event?.shiftEventId ? ` (shift ${event.shift})` : ''
    }`;

    return (
        <div className="event-attendance page">
            <div className="header">
                <button className="back-button" onClick={() => navigate('/1')}>
                    <i
                        className="bi bi-arrow-left"
                        style={{ fontSize: 30 }}
                    ></i>
                </button>
                <h1>{displayName} attendance</h1>
            </div>
            <div className="attendance-list">
                {event?.participants?.map((participant, i) => (
                    <>
                        <label key={participant.id} className="attendance-item">
                            <input
                                type="checkbox"
                                checked={!!userAttendance[participant.id]}
                                onChange={() =>
                                    setUserAttendance((prev) => ({
                                        ...prev,
                                        [participant.id]: !prev[participant.id],
                                    }))
                                }
                            />
                            {getUser(participant.id)?.name}
                        </label>
                        {i != event.participants.length - 1 && <hr />}
                    </>
                ))}
            </div>
            {Object.keys(cancelledUsers).length > 0 && (
                <>
                    <h4 style={{ marginTop: 10 }}>Cancelled</h4>
                    <p>
                        These members cancelled and were not replaced, so they
                        will probably not show up. Anyone who cancelled less
                        than 48 hours ago will get a negative event.
                    </p>
                    <div className="attendance-list">
                        {Object.entries(cancelledUsers).map(
                            ([uid, _present], i) => (
                                <>
                                    <label
                                        key={uid}
                                        className="attendance-item"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={!!cancelledUsers[uid]}
                                            onChange={() =>
                                                setCancelledUsers((prev) => ({
                                                    ...prev,
                                                    [uid]: !prev[uid],
                                                }))
                                            }
                                        />
                                        {getUser(uid)?.name} | Cancelled{' '}
                                        {
                                            getDateDifference(
                                                event.startDate,
                                                event.cancelled
                                                    ?.find((u) => u.id === uid)
                                                    ?.cancelledDate.toDate()
                                            ).formatted
                                        }{' '}
                                        before
                                    </label>
                                    {i !=
                                        Object.keys(cancelledUsers).length -
                                            1 && <hr />}
                                </>
                            )
                        )}
                    </div>
                </>
            )}
            <p style={{ marginBottom: 5 }}>
                (
                {Object.values(cancelledUsers).filter((u) => u).length +
                    Object.values(userAttendance).filter((u) => u).length}{' '}
                /{' '}
                {Object.values(cancelledUsers).length +
                    Object.values(userAttendance).length}
                )
            </p>
            <p style={{ marginBottom: 30 }}>
                ({event?.totalSpots} event spots)
            </p>
            <Button text="End event" type="dark" onClick={confirmEnd} />
        </div>
    );
}
