import { useEffect, useState } from 'react';
import { useUser } from '../../../context/UserContext';
import './SponsorSettings.css';
import Button from '../../reusable/Button/Button';
import Autocomplete from '../../reusable/Autocomplete/Autocomplete';
import { auth } from '../../../firebase';
import { getUserRole } from '../../../utils/helpers';
import { isEqual } from 'lodash';
import { updateOfficers } from '../../../requests/userRequests';
import { useToast } from '../../../context/ToastContext';

export default function SponsorSettings() {
    const { user } = useUser();
    const { pushToast } = useToast();
    const [officers, setOfficers] = useState();
    const [lastOfficers, setLastOfficers] = useState();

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
                      info.name.toLowerCase(),
                      info.email.toLowerCase(),
                  ],
              }))
              .filter(
                  (member) =>
                      member.uid != auth.currentUser.uid &&
                      !officers?.includes(member.uid)
              )
        : [];

    useEffect(() => {
        if (user?.roles) {
            const officerUIDs = Object.entries(user.roles.officers)
                .filter(([_uid, isOfficer]) => isOfficer)
                .map(([uid, _isOfficer]) => uid);
            setLastOfficers(officerUIDs);
            setOfficers(officerUIDs);
        }
    }, [user?.roles]);

    async function onUpdateOfficers() {
        const { success, message } = await updateOfficers(officers);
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

    function removeOfficer(uid) {
        setOfficers((prevOfficers) => prevOfficers.filter((po) => po !== uid));
    }

    function addOfficer({ uid }) {
        setOfficers((prevOfficers) => [...prevOfficers, uid]);
    }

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
            <h1 style={{ marginBottom: 20, marginTop: 40 }}>Sponsor login</h1>
        </div>
    );
}
