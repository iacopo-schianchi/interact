import { useUser } from '../../../context/UserContext';
import Spinner from '../../reusable/Spinner/Spinner';
import MemberEvents from './MemberEvents';
import OfficerEvents from './OfficerEvents';

export default function EventsRouter() {
    const { user, loading, error } = useUser();

    if (loading) return <Spinner text="Loading events..." />;
    if (error) return <p>Error: {error}</p>;
    if (!user || !user.role) return <p>Error: user not found</p>;

    if (user.role === 'member') return <MemberEvents />;
    if (user.role === 'officer' || user.role === 'sponsor')
        return <OfficerEvents />;
}
