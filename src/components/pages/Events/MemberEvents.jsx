import { auth } from '../../../firebase';
import { signOut } from 'firebase/auth';

export default function MemberEvents() {
    return (
        <div className="page">
            <h1>Events: Member</h1>
            <button onClick={() => signOut(auth)}>Sign out</button>
        </div>
    );
}
