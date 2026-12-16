import { useModal } from '../../../../context/ModalContext';
import { useToast } from '../../../../context/ToastContext';
import { useUser } from '../../../../context/UserContext';
import { getUserRole } from '../../../../utils/helpers';
import Button from '../../../reusable/Button/Button';
import Modal from '../../../reusable/Modal/Modal';

export default function EndMeetingModal({ assignment, onSend, events }) {
    const { closeModal } = useModal();
    const { user } = useUser();
    const { pushToast } = useToast();
    let message = 'The event assignment has been finalized:';

    Object.entries(assignment).forEach(
        ([eventId, { participants, backups }]) => {
            const event = events.find((e) => e.id === eventId);
            let eventName = event?.name ?? 'Unknown event name';

            if (event?.shiftEventId) eventName += ` (shift ${event.shift})`;
            if (event?.totalSpots)
                eventName += ` (${event.totalSpots} total spots)`;

            const officers = event?.participants?.map((p) => p.id) ?? [];

            const participantsNames = [...officers, ...participants].map(
                (p) =>
                    `${user?.allUserStatistics?.[p]?.name}${
                        getUserRole(user?.roles, p)?.role === 'officer'
                            ? ' (OIC)'
                            : ''
                    }`,
            );
            const backupsNames = backups.map(
                (b) => user?.allUserStatistics?.[b]?.name,
            );

            message += `\n\n${eventName}\nParticipants: ${
                participantsNames.length > 0
                    ? participantsNames.join(', ')
                    : 'None'
            }\nBackups: ${
                backupsNames.length > 0 ? backupsNames.join(', ') : 'None'
            }`;
        },
    );

    async function sendEmail() {
        const toAddress = user?.roles?.sponsorEmail ?? 'kogut@wps.k12.va.us';

        const memberEmails = Object.values(user?.allUserStatistics ?? {})
            .filter((stats) => stats.email.endsWith('@wps.k12.va.us'))
            .map((stats) => stats.email);

        const bccList = [...new Set(memberEmails)].filter(
            (email) => email !== toAddress,
        );

        const params = new URLSearchParams({
            fs: '1',
            tf: 'cm',
            to: toAddress,
            bcc: bccList.join(','),
            su: 'Events finalized',
            body: message,
        });

        const mailtoLink = `https://mail.google.com/mail/u/0/?${params.toString()}`;

        window.open(mailtoLink, '_blank');

        closeModal();
    }

    async function handleSend() {
        sendEmail();
        onSend();
    }

    async function copyMessage() {
        await navigator.clipboard.writeText(message);
        pushToast({
            title: 'Message saved',
            body: 'You can now paste the message anywhere',
            cancelMs: 2000,
        });
    }

    const buttons = (
        <>
            <Button
                text="Send"
                type="accent"
                bsIcon="send"
                onClick={handleSend}
            />
            <Button
                text="Copy"
                type="outline"
                bsIcon="clipboard"
                onClick={copyMessage}
            />
        </>
    );

    return (
        <Modal title="End meeting" actions={buttons}>
            <p>
                A message has been prepared to be sent. Press "send" to go to
                the email draft and "copy" to copy the email text.
            </p>
        </Modal>
    );
}
