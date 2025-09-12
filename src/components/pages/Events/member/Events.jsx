import { useUser } from '../../../../context/UserContext';
import { auth } from '../../../../firebase';
import { signOut } from 'firebase/auth';

export default function Events() {
    const { user, loading, error, refetch } = useUser();
    console.log(user);

    return (
        <div className="page">
            <h1>Events</h1>
            <button onClick={() => signOut(auth)}>Sign out</button>
        </div>
    );
}
