import { useNavigate, useParams } from 'react-router-dom';
import './EventAttendance.css';
import { useMeeting } from '../../../context/MeetingContext';
import { useUser } from '../../../context/UserContext';
import { getClubYear, getUserRole } from '../../../utils/helpers';
import { auth } from '../../../firebase';
import { useState, useEffect } from 'react';
import Button from '../../reusable/Button/Button';
import Input from '../../reusable/Input/Input';
import { useModal } from '../../../context/ModalContext';
import ConfirmationModal from '../../reusable/ConfirmationModal.jsx/ConfirmationModal';
import { endEventAttendance } from '../../../requests/meetingRequests';
import ShowSendModal from './ShowSendModal';

export default function EventAttendance() {
    const { meetingId, eventId } = useParams();
    const { meetings } = useMeeting();
    const { user } = useUser();
    const { openModal, closeModal } = useModal();
    const [userAttendance, setUserAttendance] = useState();
    const navigate = useNavigate();

    function getUser(uid) {
        return user?.allUserStatistics?.[uid];
    }

    const eventMeeting = meetings?.find((meeting) => meeting.id === meetingId);
    const event = eventMeeting?.events?.find((event) => event.id === eventId);

    const roleObj = getUserRole(user?.roles, auth.currentUser.uid);
    const role = roleObj?.role;
    const canTakeAttendance =
        roleObj.isPresident || roleObj.isVicePresident || role == 'sponsor';
    if (role != 'officer' && role != 'sponsor')
        return <p>Only officers can take attendance</p>;

    function getFirstName(role) {
        return user.allUserStatistics[user.roles[role]].name.split(' ')[0];
    }

    useEffect(() => {
        if (!event?.participants || !user?.allUserStatistics) return;

        setUserAttendance(
            event?.participants?.map((p) => ({
                id: p.id,
                name: user.allUserStatistics[p.id].name,
                eventCount: -1,
                volunteerMinutes: 0,
            }))
        );
    }, [event]);

    async function onEnd() {
        await endEventAttendance(
            meetingId,
            eventId,
            userAttendance,
            getClubYear(
                user?.statsConfig?.startMonth,
                user?.statsConfig?.startDate
            )
        );
        closeModal();
        navigate('/2');
    }

    function updateUserAttendance(uid, field, value) {
        setUserAttendance((prev) =>
            prev.map((u) => (u.id == uid ? { ...u, [field]: value } : u))
        );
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
            totalMinutes: hours * 60 + minutes,
            formatted: `${String(hours)}h ${String(minutes).padStart(2, '0')}m`,
        };
    }

    function showSend() {
        openModal(<ShowSendModal userAttendance={userAttendance} />);
    }

    const displayName = `${event?.name}${
        event?.shiftEventId ? ` (shift ${event.shift})` : ''
    }`;

    return (
        <div className="event-attendance page">
            <div className="header">
                <button className="back-button" onClick={() => navigate('/2')}>
                    <i
                        className="bi bi-arrow-left"
                        style={{ fontSize: 30 }}
                    ></i>
                </button>
                <h1>{displayName} attendance</h1>
            </div>
            <div className="attendance-list">
                {userAttendance?.map((user, i) => (
                    <>
                        <label key={user.id} className="attendance-item">
                            <div className="list-container">
                                <input
                                    type="checkbox"
                                    checked={user.eventCount > 0}
                                    onChange={() =>
                                        setUserAttendance((prev) =>
                                            prev.map((u) =>
                                                u.id == user.id
                                                    ? {
                                                          ...u,
                                                          eventCount:
                                                              u.eventCount > 0
                                                                  ? -1
                                                                  : event.eventCount,
                                                          volunteerMinutes:
                                                              u.eventCount > 0
                                                                  ? 0
                                                                  : getDateDifference(
                                                                        event.startDate,
                                                                        event.endDate
                                                                    )
                                                                        .totalMinutes,
                                                      }
                                                    : u
                                            )
                                        )
                                    }
                                />
                                <p style={{ textWrap: 'nowrap' }}>
                                    {user?.name}
                                </p>
                            </div>
                            <div className="attendance-input-container">
                                <Input
                                    value={user.eventCount}
                                    label="Events"
                                    type="number"
                                    onChange={(e) =>
                                        updateUserAttendance(
                                            user.id,
                                            'eventCount',
                                            e.target.value
                                        )
                                    }
                                />
                                <Input
                                    value={user.volunteerMinutes}
                                    label="Minutes present"
                                    type="number"
                                    onChange={(e) =>
                                        updateUserAttendance(
                                            user.id,
                                            'volunteerMinutes',
                                            e.target.value
                                        )
                                    }
                                />
                            </div>
                        </label>
                        {i != event.participants.length - 1 && <hr />}
                    </>
                ))}
            </div>
            <p style={{ marginBottom: 5 }}>
                ({userAttendance?.filter((u) => u.eventCount > 0).length} /{' '}
                {event?.participants?.length})
            </p>
            <p style={{ marginBottom: 30 }}>
                ({event?.totalSpots} event spots)
            </p>
            {!canTakeAttendance && (
                <p style={{ marginBottom: 10 }}>
                    You will need to send the attendance to{' '}
                    {getFirstName('president')} or{' '}
                    {getFirstName('vicePresident')}
                </p>
            )}
            {canTakeAttendance ? (
                <Button text="End event" type="dark" onClick={confirmEnd} />
            ) : (
                <Button
                    text="Send"
                    type="dark"
                    bsIcon="send"
                    onClick={showSend}
                />
            )}
        </div>
    );
}
