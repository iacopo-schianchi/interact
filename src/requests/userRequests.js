import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

export const getUserRole = async (uid) => {
    try {
        const roleRef = doc(db, 'roles', 'ids');
        const roleSnap = await getDoc(roleRef);

        if (!roleSnap.exists()) return null;

        const data = roleSnap.data();
        if (data.sponsor === uid) {
            return { role: 'sponsor' };
        }
        if (data.officers.includes(uid)) {
            return {
                role: 'officer',
                isPresident: data.president === uid,
                isVicePresident: data.vicePresident === uid,
            };
        } else {
            return {
                role: 'member',
            };
        }
    } catch (error) {
        console.error('Error fetching user role:', error);
    }
};
