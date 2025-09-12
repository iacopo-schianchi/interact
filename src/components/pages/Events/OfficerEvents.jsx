import { auth } from '../../../firebase';
import { signOut } from 'firebase/auth';

export default function OfficerEvents() {
    return (
        <div className="page">
            <h1>Events: Officer</h1>
            <button onClick={() => signOut(auth)}>Sign out</button>
        </div>
    );
}
