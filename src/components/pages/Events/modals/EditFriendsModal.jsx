import { useState } from 'react';
import { useUser } from '../../../../context/UserContext';
import Button from '../../../reusable/Button/Button';
import Modal from '../../../reusable/Modal/Modal';
import '../../../reusable/Modal/Modal.css';
import './EditFriendsModal.css';
import { useModal } from '../../../../context/ModalContext';
import { auth } from '../../../../firebase';
import Autocomplete from '../../../reusable/Autocomplete/Autocomplete';
import { getUserRole } from '../../../../utils/helpers';

export default function EditFriendsModal({
    eventId,
    preferences,
    setPreferences,
}) {
    const eventFriends = preferences.find(
        (p) => p.eventId === eventId
    )?.friends;
    const [friends, setFriends] = useState(eventFriends);
    const { user } = useUser();
    const { closeModal } = useModal();

    const options = user?.allUserStatistics
        ? Object.entries(user.allUserStatistics)
              .map(([uid, info]) => ({
                  uid,
                  content: (
                      <div>
                          <strong>{info.name}</strong>
                          <p className="small">{info.email}</p>
                      </div>
                  ),
                  searchTerms: [info?.name?.toLowerCase()],
              }))
              .filter(
                  (member) =>
                      member.uid != auth.currentUser.uid &&
                      getUserRole(user?.roles, member.uid).role != 'officer'
              )
        : [];

    function addFriend(opt) {
        const friendId = opt.uid;

        if (!friendId) return;
        if (friendId === auth.currentUser.uid) {
            alert('Cannot add yourself');
            return;
        }
        if (friends.includes(friendId)) {
            alert('Friend already added');
            return;
        }

        setFriends((prev) => [...prev, friendId]);
    }

    function removeFriend(id) {
        setFriends((prev) => prev.filter((friendId) => friendId !== id));
    }

    function onSave() {
        setPreferences((prev) =>
            prev.map((p) => (p.eventId === eventId ? { ...p, friends } : p))
        );
        closeModal();
    }

    const saveButton = <Button text="Save" type="accent" onClick={onSave} />;

    return (
        <Modal title="Choose who to go with" actions={saveButton}>
            <p>
                You will only get the event if anyone in this list also gets it
            </p>

            <div className="friend-container">
                {friends.map((id) => (
                    <div className="friend-card">
                        <p>{user?.allUserStatistics[id]?.name}</p>
                        <button
                            className="close-button"
                            onClick={() => removeFriend(id)}
                        >
                            <i className="bi bi-x-lg"></i>
                        </button>
                    </div>
                ))}
            </div>

            <div className="add-friend-container">
                <Autocomplete
                    options={options}
                    placeholder="Enter name"
                    bsIcon="search"
                    onSelect={addFriend}
                />
            </div>
        </Modal>
    );
}
