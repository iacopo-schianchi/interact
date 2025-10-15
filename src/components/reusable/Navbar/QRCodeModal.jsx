import Modal from '../Modal/Modal';
import QRCode from 'react-qr-code';

export default function QRCodeModal({ uid }) {
    return (
        <Modal title="My QR Code">
            <p>
                Show this QR code to the officer at the event you want to sign
                up for to add it as a preference
            </p>
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: 40,
                    minWidth: 0,
                }}
            >
                <QRCode value={uid} />
            </div>
        </Modal>
    );
}
