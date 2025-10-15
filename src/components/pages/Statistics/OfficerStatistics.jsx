import { useState } from 'react';
import './OfficerStatistics.css';
import MemberStatistics from './MemberStatistics';
import TagButtonGroup from '../../reusable/TagButtonGroup/TagButtonGroup';
import OverallStatistics from './OverallStatistics';
import { useUser } from '../../../context/UserContext';

export default function OfficerStatistics() {
    const { user } = useUser();
    const [pageType, setPageType] = useState('club'); // 'club' | 'member'

    return (
        <div className="officer-statistics page">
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
