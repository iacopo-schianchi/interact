import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import './QRScanner.css';
import { useUser } from '../../../context/UserContext';
import { useToast } from '../../../context/ToastContext';
import {
    meetsEventRequirements,
    userPreferenceFromEvents,
} from '../../../utils/helpers';
import Button from '../../reusable/Button/Button';
import { auth } from '../../../firebase';
import { savePreferences } from '../../../requests/meetingRequests';

export default function QRScanner({ events, prevEvents, meetingId, onClose }) {
    const videoRef = useRef(null);
    const { user } = useUser();
    const { pushToast } = useToast();
    const [codeReader] = useState(new BrowserMultiFormatReader());
    const [controls, setControls] = useState(null);
    const [devices, setDevices] = useState([]);
    const [selectedDeviceId, setSelectedDeviceId] = useState(null);
    const [result, setResult] = useState();
    const [error, setError] = useState('');
    const [eventId, setEventId] = useState(events[0]?.id ?? null);

    const scannedUser = user?.allUserStatistics?.[result];
    const { preferences: userPreferences, backups: userBackups } =
        userPreferenceFromEvents(events, result);

    const meetsRequirements =
        eventId && scannedUser
            ? meetsEventRequirements(
                  events.find((e) => e.id === eventId),
                  scannedUser,
                  prevEvents,
                  result,
                  user?.statsConfig?.bannedEmails || [],
              )
            : false;

    const isPreference = !!userPreferences?.find((p) => p.eventId === eventId);
    const isBackup = !!userBackups?.find((p) => p.eventId === eventId);

    let initialIndex = userPreferences.length + 1;
    if (isPreference) {
        initialIndex = userPreferences.find((p) => p.eventId === eventId)?.rank;
    }
    if (isBackup || !meetsRequirements) {
        initialIndex = -1;
    }

    const [selectedRank, setSelectedRank] = useState(initialIndex);

    if (result && !scannedUser && !error) {
        setError('QR code was scanned but no user was found');
    }

    useEffect(() => {
        const { preferences: userPreferences, backups: userBackups } =
            userPreferenceFromEvents(events, result);
        let newIndex = userPreferences.length + 1;
        const isPreference = !!userPreferences?.find(
            (p) => p.eventId === eventId,
        );
        const scannedUser = user?.allUserStatistics?.[result];

        const isBackup = !!userBackups?.find((p) => p.eventId === eventId);

        const meetsRequirements =
            eventId && scannedUser
                ? meetsEventRequirements(
                      events.find((e) => e.id === eventId),
                      scannedUser,
                      prevEvents,
                      result,
                      user?.statsConfig?.bannedEmails || [],
                  )
                : false;

        if (isPreference) {
            newIndex = userPreferences.find((p) => p.eventId === eventId)?.rank;
        }
        if (isBackup || !meetsRequirements) {
            newIndex = -1;
        }
        setSelectedRank(newIndex);
    }, [eventId, result]);

    useEffect(() => {
        if (error) {
            pushToast({
                title: 'Error scanning QR code',
                body: error,
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
        }
    }, [error]);

    useEffect(() => {
        if ((events?.length ?? 0) === 0) return;
        async function initCamera() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                });

                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }

                const availableDevices =
                    await BrowserMultiFormatReader.listVideoInputDevices();
                setDevices(availableDevices);

                if (availableDevices.length > 0) {
                    const defaultDeviceId = availableDevices[0].deviceId;
                    setSelectedDeviceId(defaultDeviceId);
                } else {
                    setError('No cameras found');
                }
            } catch (err) {
                console.error(err);
                setError('Camera access denied or not available.');
            }
        }

        initCamera();
    }, [codeReader]);

    useEffect(() => {
        if ((events?.length ?? 0) === 0) return;
        (async () => {
            if (!selectedDeviceId) return;
            const readerControls = await codeReader.decodeFromVideoDevice(
                selectedDeviceId,
                videoRef.current,
                (result, _err) => {
                    if (result) {
                        setResult(result.getText());
                    }
                },
            );
            setControls(readerControls);
            return readerControls.stop;
        })();
    }, [codeReader, selectedDeviceId]);

    const switchCamera = () => {
        if (devices.length <= 1) return;
        const currentIndex = devices.findIndex(
            (d) => d.deviceId === selectedDeviceId,
        );
        const nextDevice = devices[(currentIndex + 1) % devices.length];
        setSelectedDeviceId(nextDevice.deviceId);
        setResult('');
    };

    const closeScanner = () => {
        const stream = videoRef.current?.srcObject;
        if (stream) {
            stream.getTracks().forEach((track) => track.stop());
            videoRef.current.srcObject = null;
        }

        controls?.stop();
        onClose();
    };

    const signUpForEvent = async () => {
        const newEventPref = {
            email: auth.currentUser.email,
            name: auth.currentUser.displayName,
            friends: [],
            eventId,
            rank: selectedRank,
        };

        const prevPreferences = [...userPreferences, ...userBackups];
        let newPrefs = [...prevPreferences];

        const prevPref = prevPreferences.find(
            (pref) => pref.eventId === eventId,
        );
        const prevRank = prevPref?.rank;

        if (prevRank === selectedRank) return;

        if (prevPref === undefined) {
            if (selectedRank === -1) {
                newPrefs.push(newEventPref);
            } else {
                newPrefs = newPrefs.map((pref) =>
                    pref.rank >= selectedRank
                        ? { ...pref, rank: pref.rank + 1 }
                        : pref,
                );
                newPrefs.push(newEventPref);
            }
        } else if (prevRank !== -1 && selectedRank === -1) {
            newPrefs = newPrefs.map((pref) => {
                if (pref.eventId === eventId) return { ...pref, rank: -1 };
                if (pref.rank > prevRank)
                    return { ...pref, rank: pref.rank - 1 };
                return pref;
            });
        } else if (prevRank === -1 && selectedRank !== -1) {
            newPrefs = newPrefs.map((pref) => {
                if (pref.eventId === eventId)
                    return { ...pref, rank: selectedRank };
                if (pref.rank >= selectedRank)
                    return { ...pref, rank: pref.rank + 1 };
                return pref;
            });
        } else if (prevRank !== -1 && selectedRank !== -1) {
            newPrefs = newPrefs.map((pref) => {
                if (pref.eventId === eventId)
                    return { ...pref, rank: selectedRank };

                if (
                    prevRank < selectedRank &&
                    pref.rank > prevRank &&
                    pref.rank <= selectedRank
                )
                    return { ...pref, rank: pref.rank - 1 };

                if (
                    prevRank > selectedRank &&
                    pref.rank < prevRank &&
                    pref.rank >= selectedRank
                )
                    return { ...pref, rank: pref.rank + 1 };

                return pref;
            });
        }

        newPrefs.sort((a, b) => {
            if (a.rank === -1 && b.rank === -1) return 0;
            if (a.rank === -1) return 1;
            if (b.rank === -1) return -1;
            return a.rank - b.rank;
        });

        const { success } = await savePreferences(
            newPrefs,
            prevPreferences,
            meetingId,
            result,
        );
        if (success)
            pushToast({
                title: 'Success',
                body: 'Successfully set preference',
                cancelMs: 4000,
                bsIcon: 'check-circle-fill',
            });
        else
            pushToast({
                title: 'Error',
                body: 'An error occured while setting the preference',
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
    };

    if ((events?.length ?? 0) === 0) {
        return (
            <div
                className="qr-scanner-page"
                style={{ backgroundColor: 'black' }}
            >
                <div className="header">
                    <button className="back-button" onClick={closeScanner}>
                        <i
                            className="bi bi-arrow-left"
                            style={{ fontSize: 30 }}
                        ></i>
                    </button>
                    <h3>No events available for sign up</h3>
                </div>
            </div>
        );
    }

    return (
        <div className="qr-scanner-page">
            <div className="header">
                <button className="back-button" onClick={closeScanner}>
                    <i
                        className="bi bi-arrow-left"
                        style={{ fontSize: 30 }}
                    ></i>
                </button>
                <h3>Event: </h3>
                <select
                    value={eventId}
                    onChange={(e) => setEventId(e.target.value)}
                >
                    {events?.map((event) => (
                        <option value={event.id}>{`${event.name}${
                            event.shiftEventId ? ` (shift ${event.shift})` : ''
                        }`}</option>
                    ))}
                </select>
            </div>
            <div className="footer">
                {devices.length > 1 && (
                    <Button
                        onClick={switchCamera}
                        text="Switch camera"
                        bsIcon="arrow-repeat"
                        type="outline"
                        customStyles={{
                            color: 'white',
                            borderColor: 'white',
                            width: 'fit-content',
                        }}
                    />
                )}

                <h3>
                    {scannedUser ? scannedUser.name : 'Searching for user...'}
                </h3>
                <p className="large" style={{ marginBottom: 10 }}>
                    Select preference:
                </p>
                <div
                    style={{ display: 'flex', justifyContent: 'space-between' }}
                >
                    <select
                        value={selectedRank}
                        onChange={(e) =>
                            setSelectedRank(Number(e.target.value))
                        }
                    >
                        {Array.from(
                            {
                                length: meetsRequirements
                                    ? isPreference
                                        ? userPreferences?.length
                                        : userPreferences?.length + 1
                                    : 0,
                            },
                            (_, i) => i + 1,
                        ).map((rank) => (
                            <option value={rank}>{rank}</option>
                        ))}
                        <option value={-1}>Backup</option>
                    </select>
                    <Button
                        text="Sign up"
                        type="dark"
                        customStyles={{
                            backgroundColor: 'white',
                            color: '#171717',
                        }}
                        onClick={signUpForEvent}
                    />
                </div>
            </div>
            <div className="qr-video-container">
                <video
                    ref={videoRef}
                    className="qr-video"
                    autoPlay
                    muted
                    playsInline
                />
            </div>
        </div>
    );
}
