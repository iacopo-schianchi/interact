import { useUser } from '../../../../context/UserContext';
import Button from '../../../reusable/Button/Button';
import Modal from '../../../reusable/Modal/Modal';
import './UploadErrorModal.css';

export default function UploadErrorModal({ event }) {
    const { user } = useUser();

    const president = user?.roles?.president
        ? user?.allUserStatistics?.[user.roles.president]?.email
        : undefined;
    const vicePresident = user?.roles?.vicePresident
        ? user?.allUserStatistics?.[user.roles.vicePresident]?.email
        : undefined;

    function sendEmail() {
        const displayName = `${event.name}${
            event.shift ? ` (shift ${event.shift})` : ''
        }`;
        const subject = `Pictures for ${displayName}`;
        const body = `I tried uploading some pictures for ${displayName}, but there was an error. I have attached the pictures to this email.`;
        const recipients = encodeURIComponent(
            [
                president,
                vicePresident,
                user?.roles?.sponsorEmail ?? 'kogut@wps.k12.va.us',
            ].join(';')
        );

        const mailtoLink = `https://mail.google.com/mail/u/0/?fs=1&tf=cm&to=${recipients}&su=${encodeURIComponent(
            subject
        )}&body=${encodeURIComponent(body)}`;

        window.open(mailtoLink, '_blank');
    }

    return (
        <Modal
            title={
                <div className="upload-error-title">
                    <i className="bi bi-exclamation-circle-fill"></i>
                    <h2>An error occurred</h2>
                </div>
            }
            actions={
                <Button
                    text="Send email"
                    type="accent"
                    onClick={sendEmail}
                    bsIcon="send"
                />
            }
        >
            <p>
                There was an error uploading your pictures. Please try again or
                attach the photos to an email.
            </p>
            <p style={{ marginTop: 10 }}>
                If you click "Send email," remember to attach your images
            </p>
        </Modal>
    );
}
