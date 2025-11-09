import { useState, useRef } from 'react';
import { useMeeting } from '../../../context/MeetingContext';
import Spinner from '../../reusable/Spinner/Spinner';
import './EventPictures.css';
import Button from '../../reusable/Button/Button';
import { auth } from '../../../firebase';
import { uploadImages } from '../../../requests/imageRequests';
import { compressAllImages } from '../../../utils/helpers';
import { useUser } from '../../../context/UserContext';
import { useToast } from '../../../context/ToastContext';
import { useModal } from '../../../context/ModalContext';
import UploadErrorModal from './modals/UploadErrorModal';

export default function EventPictures() {
    const { meetings } = useMeeting();
    const { user } = useUser();
    const { pushToast } = useToast();
    const { openModal } = useModal();
    const [eventId, setEventId] = useState(null);
    const [uploadingImages, setUploadingImages] = useState(false);
    const [files, setFiles] = useState([]);
    const fileInputRef = useRef(null);

    let currentMeeting = null;
    for (const meeting of meetings) {
        if (meeting.ended && meeting.date > (currentMeeting?.date ?? 0)) {
            currentMeeting = meeting;
        }
    }
    const userEvents = user?.meetings?.[currentMeeting?.id]?.events ?? {};

    const handleFileChange = (event) => {
        const selectedFiles = Array.from(event.target.files);
        const newTotal = selectedFiles.length + files.length;

        setFiles((prev) => {
            const totalFiles = prev.length + selectedFiles.length;

            if (totalFiles > 10)
                return [...prev, ...selectedFiles].slice(0, 10);

            return [...prev, ...selectedFiles];
        });

        if (newTotal > 10) {
            pushToast({
                title: 'Too many files',
                body: 'You can only upload up to 10 files',
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
        }
    };

    const handleButtonClick = () => {
        fileInputRef.current?.click();
    };

    const onUploadImages = async () => {
        try {
            setUploadingImages(true);

            const authToken = await auth.currentUser.getIdToken(true);

            const compressedFiles = await compressAllImages(files);

            await uploadImages(
                compressedFiles,
                currentMeeting.id,
                eventId,
                authToken,
                auth.currentUser.uid
            );

            pushToast({
                title: 'Upload successful',
                body: `Your images have been uploaded for ${
                    currentMeeting.events.find((e) => e.id == eventId)?.name ??
                    'this event'
                }`,
                cancelMs: 4000,
                bsIcon: 'check-circle-fill',
            });
            setFiles([]);
        } catch (error) {
            pushToast({
                title: 'Upload failed',
                body: 'An error occurred while uploading your pictures',
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
            openModal(
                <UploadErrorModal
                    event={currentMeeting.events.find((e) => e.id == eventId)}
                />
            );
        } finally {
            setUploadingImages(false);
        }
    };

    const removeImage = (i) => {
        setFiles((prev) => prev.filter((_, idx) => idx !== i));
    };

    if (!currentMeeting) return <Spinner />;
    if (uploadingImages) return <Spinner text="Uploading images..." />;

    return (
        <div className="event-pictures page">
            <h1>Event Pictures</h1>
            <p>You can upload at most 10 images.</p>

            <select onChange={(e) => setEventId(e.target.value)}>
                <option value={null}>Select an event</option>
                {Object.entries(userEvents)
                    .filter(
                        ([id, event]) =>
                            event.backup == false &&
                            event.cancelled == false &&
                            currentMeeting.events.find((e) => e.id == id)
                                ?.startDate < Date.now()
                    )
                    .map(([id, _]) => {
                        const event = currentMeeting.events.find(
                            (e) => e.id == id
                        );
                        return (
                            <option key={id} value={id}>
                                {event.name}
                                {event.shift ? ` - shift ${event.shift}` : ''}
                            </option>
                        );
                    })}
            </select>

            <input
                type="file"
                accept="image/*"
                multiple
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleFileChange}
            />

            {eventId && (
                <Button
                    text="Choose images"
                    bsIcon="images"
                    onClick={handleButtonClick}
                />
            )}

            {eventId && (
                <div className="image-preview-container">
                    {files.length > 0 ? (
                        files.map((file, index) => (
                            <div key={index} className="image-preview">
                                <img
                                    src={URL.createObjectURL(file)}
                                    alt={file.name}
                                    className="preview-thumbnail"
                                />
                                <button
                                    className="delete-button"
                                    onClick={() => removeImage(index)}
                                >
                                    <i className="bi bi-x-lg"></i>
                                </button>
                            </div>
                        ))
                    ) : (
                        <p className="no-images">No images selected</p>
                    )}
                </div>
            )}

            {eventId && files.length > 0 && (
                <Button
                    disabled={uploadingImages}
                    text="Upload images"
                    bsIcon="upload"
                    type="accent"
                    customStyles={{ marginTop: 20 }}
                    onClick={onUploadImages}
                />
            )}
        </div>
    );
}
