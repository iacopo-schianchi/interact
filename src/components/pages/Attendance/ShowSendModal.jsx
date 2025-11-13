import { useToast } from '../../../context/ToastContext';
import { useUser } from '../../../context/UserContext';
import Button from '../../reusable/Button/Button';
import Modal from '../../reusable/Modal/Modal';

export default function ShowSendModal({ userAttendance }) {
    const { user } = useUser();
    const { pushToast } = useToast();

    function getFirstName(uid) {
        return user.allUserStatistics[uid].name.split(' ')[0];
    }

    async function copyMessage() {
        let attendanceMessage = '';
        userAttendance.forEach((user) => {
            attendanceMessage += `${user.name}: ${user.eventCount} events | ${user.volunteerMinutes} minutes\n`;
        });

        await navigator.clipboard.writeText(attendanceMessage.trim());
        pushToast({
            title: 'Message saved',
            body: 'You can now paste the message anywhere',
            cancelMs: 2000,
        });
    }

    return (
        <Modal
            title="Send attendance"
            actions={
                <Button text="Copy" bsIcon="clipboard" onClick={copyMessage} />
            }
        >
            <p>
                Only {getFirstName(user.roles.president)} and{' '}
                {getFirstName(user.roles.vicePresident)} can finalize
                attendance. Pressing "copy" will copy the attendance to your
                clipboard so you can send it to either.
            </p>
        </Modal>
    );
}
