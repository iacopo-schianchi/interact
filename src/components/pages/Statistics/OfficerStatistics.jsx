import { useState } from 'react';
import './OfficerStatistics.css';
import MemberStatistics from './MemberStatistics';
import TagButtonGroup from '../../reusable/TagButtonGroup/TagButtonGroup';
import OverallStatistics from './OverallStatistics';
import { useUser } from '../../../context/UserContext';
import { getUserRole } from '../../../utils/helpers';
import { auth } from '../../../firebase';
import Button from '../../reusable/Button/Button';
import EditStats from './EditStats';

export default function OfficerStatistics() {
    const { user } = useUser();
    const [pageType, setPageType] = useState('club'); // 'club' | 'member'
    const [isEditing, setIsEditing] = useState(false);

    const userRole = getUserRole(user.roles, auth.currentUser.uid);
    const canEditSettings =
        user.role === 'sponsor' ||
        userRole.isPresident ||
        userRole.isVicePresident;

    if (isEditing) {
        return <EditStats onBack={() => setIsEditing(false)} />;
    }

    return (
        <div className="officer-statistics page">
            {canEditSettings && (
                <Button
                    text="Edit statistics"
                    bsIcon="pencil-square"
                    type="accent"
                    onClick={() => setIsEditing(true)}
                    customStyles={{ marginBottom: 20 }}
                />
            )}
            {user?.role === 'officer' && (
                <>
                    <h4 style={{ marginBottom: 5 }}>Statistics type</h4>
                    <TagButtonGroup
                        options={[
                            { id: 'club', text: 'Club' },
                            { id: 'member', text: 'Yours' },
                        ]}
                        selected={pageType}
                        setSelected={setPageType}
                    />
                </>
            )}
            {pageType === 'member' && <MemberStatistics />}
            {pageType === 'club' && <OverallStatistics />}
        </div>
    );
}
