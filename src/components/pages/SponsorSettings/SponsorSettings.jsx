import { useEffect, useState } from 'react';
import { useUser } from '../../../context/UserContext';
import './SponsorSettings.css';
import Button from '../../reusable/Button/Button';
import Autocomplete from '../../reusable/Autocomplete/Autocomplete';
import { auth } from '../../../firebase';
import { isEqual } from 'lodash';
import {
    updateBannedEmails,
    updateOfficerRoles,
    updateOfficers,
    updateSponsorEmail,
    updateStatsConfig,
} from '../../../requests/userRequests';
import {
    EmailAuthProvider,
    reauthenticateWithCredential,
    updateEmail,
    updatePassword,
} from 'firebase/auth';
import { useToast } from '../../../context/ToastContext';
import Input from '../../reusable/Input/Input';

export default function SponsorSettings() {
    const { user, setUser } = useUser();
    const { pushToast } = useToast();
    const [officers, setOfficers] = useState();
    const [lastOfficers, setLastOfficers] = useState();
    const [roles, setRoles] = useState({
        president: null,
        vicePresident: null,
    });
    const [newProfileInfo, setNewProfileInfo] = useState({
        newEmail: '',
        newPassword: '',
        confirmPassword: '',
        oldPassword: '',
    });
    const [selectedDate, setSelectedDate] = useState({
        month: 1,
        date: 1,
    });
    const [requireAttendance, setRequireAttendance] = useState(true);
    const [bannedEmails, setBannedEmails] = useState('');

    const officerOptions = user?.allUserStatistics
        ? Object.entries(user.allUserStatistics)
              .map(([uid, info]) => ({
                  uid,
                  content: (
                      <div>
                          <strong>{info.name}</strong>
                          <p className="small">{info.email}</p>
                      </div>
                  ),
                  searchTerms: [
                      info?.name?.toLowerCase(),
                      info?.email?.toLowerCase(),
                  ],
              }))
              .filter(
                  (member) =>
                      member.uid != auth.currentUser.uid &&
                      !officers?.includes(member.uid),
              )
        : [];

    useEffect(() => {
        if (user?.roles) {
            const officerUIDs = Object.entries(user.roles.officers)
                .filter(([_uid, isOfficer]) => isOfficer)
                .map(([uid, _isOfficer]) => uid);
            setLastOfficers(officerUIDs);
            setOfficers(officerUIDs);
            setRoles({
                president: user.roles.president,
                vicePresident: user.roles.vicePresident,
            });
        }

        if (user?.statsConfig) {
            setSelectedDate({
                month: user.statsConfig.startMonth,
                date: user.statsConfig.startDate,
            });
            setRequireAttendance(user.statsConfig.requireAttendance);
            setBannedEmails(user?.statsConfig?.bannedEmails?.join(', ') || '');
        }
    }, [user]);

    useEffect(() => {
        async function updateRole() {
            const { success, message } = await updateOfficerRoles(roles);
            if (!success)
                pushToast({
                    title: 'Unable to update officers',
                    body: message,
                    cancelMs: 4000,
                    bsIcon: 'exclamation-circle-fill',
                });
        }

        if (roles.president || roles.vicePresident) {
            updateRole();
        }
    }, [roles]);

    function hasUpdatedProfile() {
        const { newEmail, newPassword, confirmPassword, oldPassword } =
            newProfileInfo;
        const currentEmail = auth?.currentUser?.email;

        const wantsToUpdateEmail = newEmail && newEmail !== currentEmail;
        const wantsToUpdatePassword =
            oldPassword || newPassword || confirmPassword;
        const passwordsMatch = newPassword === confirmPassword;

        const updated = wantsToUpdateEmail || wantsToUpdatePassword;

        return {
            updated,
            wantsToUpdateEmail,
            wantsToUpdatePassword,
            passwordsMatch,
        };
    }

    async function onUpdateOfficers() {
        const authToken = await auth.currentUser.getIdToken(true);
        const { success, message } = await updateOfficers(officers, authToken);
        if (!success) {
            pushToast({
                title: 'Unable to update officers',
                body: message,
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
            return;
        }
        setLastOfficers(officers);
    }

    async function onUpdateProfile() {
        const { newEmail, newPassword, confirmPassword, oldPassword } =
            newProfileInfo;
        const {
            updated,
            wantsToUpdateEmail,
            wantsToUpdatePassword,
            passwordsMatch,
        } = hasUpdatedProfile();
        const user = auth.currentUser;
        const result = { emailUpdated: false, passwordUpdated: false };

        if (!updated) {
            pushToast({
                title: 'No changes detected',
                body: 'There are no updates to save.',
                bsIcon: 'info-circle',
                cancelMs: 3000,
            });
            return result;
        }

        try {
            if (oldPassword) {
                const credential = EmailAuthProvider.credential(
                    user.email,
                    oldPassword,
                );
                await reauthenticateWithCredential(user, credential);
                await user.reload();
            } else if (wantsToUpdateEmail || wantsToUpdatePassword) {
                pushToast({
                    title: 'Reauthentication required',
                    body: 'Please enter your current password to update your email or password.',
                    bsIcon: 'exclamation-triangle-fill',
                    cancelMs: 5000,
                });
                return result;
            }

            if (wantsToUpdateEmail) {
                try {
                    await updateEmail(auth.currentUser, newEmail);
                    await updateSponsorEmail(newEmail);
                    result.emailUpdated = true;
                } catch (error) {
                    if (error.code === 'auth/requires-recent-login') {
                        pushToast({
                            title: 'Reauthentication required',
                            body: 'Please sign out and sign in again before updating your email.',
                            bsIcon: 'exclamation-triangle-fill',
                            cancelMs: 5000,
                        });
                        return result;
                    }
                    throw error;
                }
            }

            if (wantsToUpdatePassword && passwordsMatch && newPassword) {
                await updatePassword(auth.currentUser, newPassword);
                result.passwordUpdated = true;
            }

            if (result.emailUpdated || result.passwordUpdated) {
                const updatedFields = [];
                if (result.emailUpdated) updatedFields.push('email');
                if (result.passwordUpdated) updatedFields.push('password');

                pushToast({
                    title: 'Profile updated successfully',
                    body: `Updated ${updatedFields.join(
                        ' and ',
                    )} successfully.`,
                    bsIcon: 'check-circle-fill',
                    cancelMs: 4000,
                });

                setNewProfileInfo({
                    newEmail: '',
                    newPassword: '',
                    confirmPassword: '',
                    oldPassword: '',
                });
            }
        } catch (error) {
            console.error('Error updating profile:', error);

            const toText = {
                'auth/wrong-password': 'Incorrect password',
            };

            pushToast({
                title: 'Update failed',
                body:
                    toText[error.code] ||
                    'An error occurred while updating your profile.',
                bsIcon: 'exclamation-circle-fill',
                cancelMs: 5000,
            });
        }

        return result;
    }

    async function onUpdateBannedEmails() {
        const parsedBannedEmails = bannedEmails
            .split(', ')
            .map((email) => email.trim())
            .filter((email) => email !== '');
        const { success, message } =
            await updateBannedEmails(parsedBannedEmails);

        if (!success) {
            pushToast({
                title: 'Error updating banned emails',
                body: message,
                bsIcon: 'exclamation-circle-fill',
                cancelMs: 4000,
            });
            return;
        }

        pushToast({
            title: 'Success',
            body: 'Updated banned emails successfully',
            bsIcon: 'check-circle-fill',
            cancelMs: 4000,
        });
        setUser((prev) => ({
            ...prev,
            statsConfig: {
                ...prev?.statsConfig,
                bannedEmails: parsedBannedEmails,
            },
        }));
    }

    async function onUpdateStatsConfig() {
        const { success, message } = await updateStatsConfig(
            selectedDate.month,
            selectedDate.date,
            requireAttendance,
        );

        if (!success) {
            pushToast({
                title: 'Error updating dates',
                body: message,
                bsIcon: 'exclamation-circle-fill',
                cancelMs: 4000,
            });

            return;
        }

        pushToast({
            title: 'Success',
            body: 'Updated end date successfully',
            bsIcon: 'check-circle-fill',
            cancelMs: 4000,
        });
        setUser((prev) => ({
            ...prev,
            statsConfig: {
                ...prev?.statsConfig,
                startMonth: selectedDate.month,
                startDate: selectedDate.date,
                requireAttendance,
            },
        }));
    }

    function removeOfficer(uid) {
        setOfficers((prevOfficers) => prevOfficers.filter((po) => po !== uid));
        if (roles.president === uid) {
            setRoles((prev) => ({ ...prev, president: officers[0] ?? null }));
        }
        if (roles.vicePresident === uid) {
            setRoles((prev) => ({
                ...prev,
                vicePresident: officers[0] ?? null,
            }));
        }
    }

    function addOfficer({ uid }) {
        setOfficers((prevOfficers) => [...prevOfficers, uid]);
    }

    const parsedBannedEmails = bannedEmails
        .split(',')
        .map((email) => email.trim())
        .filter((email) => email !== '');

    const bannedEmailsHasChanged =
        user?.statsConfig?.bannedEmails?.length !== parsedBannedEmails.length ||
        !user?.statsConfig?.bannedEmails?.every(
            (email, i) => email === parsedBannedEmails[i],
        );

    return (
        <div className="sponsor-settings page">
            <h1 style={{ marginBottom: 20 }}>Officers</h1>
            <p style={{ marginBottom: 10 }}>
                These users will have officer privileges, like editing events
                and taking attendance
            </p>
            <div className="officer-container">
                {officers?.map((uid) => (
                    <div className="officer-card">
                        <p>
                            {user?.allUserStatistics[uid]?.name ?? 'Loading...'}
                        </p>
                        <button onClick={() => removeOfficer(uid)}>
                            <i className="bi bi-x"></i>
                        </button>
                    </div>
                ))}
            </div>
            <p style={{ marginTop: 20, marginBottom: 6 }}>
                <strong>Add officer</strong>
            </p>
            <Autocomplete
                options={officerOptions}
                placeholder="Search member..."
                bsIcon="search"
                onSelect={addOfficer}
            />
            {!isEqual(officers, lastOfficers) && (
                <Button
                    text="Save"
                    bsIcon="floppy"
                    type="dark"
                    customStyles={{ marginTop: 8 }}
                    onClick={onUpdateOfficers}
                />
            )}
            <div className="role-container" style={{ marginTop: 10 }}>
                <strong>President:</strong>
                <select
                    value={roles.president}
                    onChange={(e) =>
                        setRoles((prev) => ({
                            ...prev,
                            president:
                                e.target.value == 'None'
                                    ? null
                                    : e.target.value,
                        }))
                    }
                >
                    <option value={null}>None</option>
                    {officers?.map((officer) => (
                        <option value={officer}>
                            {user?.allUserStatistics?.[officer].name}
                        </option>
                    ))}
                </select>
            </div>
            <div className="role-container">
                <strong>Vice president:</strong>
                <select
                    value={roles.vicePresident}
                    onChange={(e) =>
                        setRoles((prev) => ({
                            ...prev,
                            vicePresident:
                                e.target.value == 'None'
                                    ? null
                                    : e.target.value,
                        }))
                    }
                >
                    <option value={null}>None</option>
                    {officers?.map((officer) => (
                        <option value={officer}>
                            {user?.allUserStatistics?.[officer].name}
                        </option>
                    ))}
                </select>
            </div>
            <h1 style={{ marginBottom: 20, marginTop: 40 }}>Banned Members</h1>
            <p style={{ marginBottom: 10 }}>
                Users with these emails will not be able to sign up for events.
                Separate emails by commas.
            </p>
            <div>
                <Input
                    label="Banned emails"
                    placeholder={'email1@wps.k12.va.us, email2@wps.k12.va.us'}
                    bsIcon="envelope"
                    value={bannedEmails}
                    onChange={(e) => setBannedEmails(e.target.value)}
                />

                {bannedEmailsHasChanged && (
                    <Button
                        text="Save"
                        bsIcon="floppy"
                        type="dark"
                        customStyles={{
                            marginTop: 10,
                        }}
                        onClick={onUpdateBannedEmails}
                    />
                )}
            </div>
            <h1 style={{ marginBottom: 20, marginTop: 40 }}>Sponsor login</h1>
            <div className="profile-update-container">
                <Input
                    label="Email"
                    placeholder={auth?.currentUser?.email ?? 'Enter email'}
                    bsIcon="envelope"
                    type="email"
                    value={newProfileInfo.newEmail}
                    onChange={(e) =>
                        setNewProfileInfo((prev) => ({
                            ...prev,
                            newEmail: e.target.value,
                        }))
                    }
                />
                <Input
                    label="Change password"
                    placeholder="Current password"
                    bsIcon="lock"
                    type="password"
                    value={newProfileInfo.oldPassword}
                    onChange={(e) =>
                        setNewProfileInfo((prev) => ({
                            ...prev,
                            oldPassword: e.target.value,
                        }))
                    }
                />
                <Input
                    placeholder="New password"
                    bsIcon="lock"
                    type="password"
                    value={newProfileInfo.newPassword}
                    onChange={(e) =>
                        setNewProfileInfo((prev) => ({
                            ...prev,
                            newPassword: e.target.value,
                        }))
                    }
                />
                <Input
                    placeholder="Confirm password"
                    bsIcon="lock"
                    type="password"
                    value={newProfileInfo.confirmPassword}
                    onChange={(e) =>
                        setNewProfileInfo((prev) => ({
                            ...prev,
                            confirmPassword: e.target.value,
                        }))
                    }
                />
                {(() => {
                    const {
                        updated,
                        wantsToUpdateEmail,
                        wantsToUpdatePassword,
                        passwordsMatch,
                    } = hasUpdatedProfile();

                    if (!updated) return null;

                    if (wantsToUpdatePassword && !passwordsMatch) {
                        return (
                            <p style={{ color: '#ff2c2c', marginTop: 8 }}>
                                Passwords do not match
                            </p>
                        );
                    }

                    return (
                        <Button
                            text="Save"
                            bsIcon="floppy"
                            type="dark"
                            customStyles={{
                                marginTop: 10,
                                width: 'fit-content',
                            }}
                            onClick={onUpdateProfile}
                        />
                    );
                })()}
            </div>
            <h1 style={{ marginBottom: 20, marginTop: 40 }}>Year end date</h1>
            <p>
                After this date, the events will start being counted for the
                next year
            </p>
            <div className="date-container">
                <select
                    value={selectedDate.month}
                    onChange={(e) =>
                        setSelectedDate((prev) => ({
                            ...prev,
                            month: Number(e.target.value),
                        }))
                    }
                >
                    {[
                        'January',
                        'February',
                        'March',
                        'April',
                        'May',
                        'June',
                        'July',
                        'August',
                        'September',
                        'October',
                        'November',
                        'December',
                    ].map((month, i) => (
                        <option value={i + 1}>{month}</option>
                    ))}
                </select>
                <Input
                    placeholder="Day"
                    value={selectedDate.date}
                    onChange={(e) =>
                        setSelectedDate((prev) => ({
                            ...prev,
                            date: Number(e.target.value),
                        }))
                    }
                    style={{ width: 90 }}
                    type="number"
                />
            </div>
            {(selectedDate.month != user?.statsConfig?.startMonth ||
                selectedDate.date != user?.statsConfig?.startDate) && (
                <Button
                    text="Save"
                    bsIcon="floppy"
                    type="dark"
                    onClick={onUpdateStatsConfig}
                />
            )}
            <h1 style={{ marginBottom: 20, marginTop: 40 }}>Meetings</h1>
            <label>
                <input
                    className="require-attendance"
                    type="checkbox"
                    checked={requireAttendance}
                    onChange={() => setRequireAttendance((prev) => !prev)}
                />
                Require attendance to enter preferences
            </label>
            {requireAttendance != user?.statsConfig?.requireAttendance && (
                <Button
                    text="Save"
                    bsIcon="floppy"
                    type="dark"
                    onClick={onUpdateStatsConfig}
                />
            )}
        </div>
    );
}
