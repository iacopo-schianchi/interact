import './NotifyModal.css';
import Modal from '../../../reusable/Modal/Modal';
import Button from '../../../reusable/Button/Button';
import { useModal } from '../../../../context/ModalContext';
import { cancelEvent } from '../../../../requests/meetingRequests';
import { useMeeting } from '../../../../context/MeetingContext';
import { auth } from '../../../../firebase';
import { useUser } from '../../../../context/UserContext';

export default function NotifyModal({ event, meetingId }) {
    const { closeModal } = useModal();
    const { meetings } = useMeeting();
    const { user } = useUser();

    const currentMeeting =
        meetings.find((m) => m.id === meetingId) ??
        meetings[meetings.length - 1];

    function getUserEmail(uid) {
        return user?.allUserStatistics?.[uid].email;
    }

    async function onSend() {
        const backups = event.backups.map((b) => getUserEmail(b.id));
        const officers = event.participants
            .filter((p) => p.officer)
            .map((o) => getUserEmail(o.id));

        // TODO: use real sponsor email.
        // TODO: always send to P/VP
        const recipients = encodeURIComponent(
            [...backups, ...officers, 'kogut@wps.k12.va.us'].join(';')
        );
        const subject = `Open spot for ${event.name}`;
        const body = `Dear officers and backups,

I am not able to make it to ${event.name}.

Click this link to sign up: [TODO: add link]`;

        const mailtoLink = `https://mail.google.com/mail/u/0/?fs=1&tf=cm&to=${recipients}&su=${encodeURIComponent(
            subject
        )}&body=${encodeURIComponent(body)}`;

        window.open(mailtoLink, '_blank');
        await cancelEvent(currentMeeting.id, event.id, auth.currentUser.uid);

        closeModal();
    }

    const sendButton = <Button text="Send" type="accent" onClick={onSend} />;

    return (
        <Modal
            title={`Notify backups and officers`}
            cancellable={false}
            actions={sendButton}
        >
            <p>
                Click to send a pre-written email to all backups and officers
                telling them that there is now an open spot.
            </p>
        </Modal>
    );
}
