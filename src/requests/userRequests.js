import { ref, get } from 'firebase/database';
import { db } from '../firebase';

export const getRoles = async () => {
    try {
        const roleRef = ref(db, 'roles');
        const snapshot = await get(roleRef);
        if (!snapshot.exists()) return false;

        const data = snapshot.val();

        return data;
    } catch (error) {
        console.error('Error fetching user role:', error);
        return false;
    }
};

export const getUser = async (uid) => {
    try {
        const userRef = ref(db, `users/${uid}`);
        const snapshot = await get(userRef);

        if (!snapshot.exists()) return false;

        return snapshot.val();
    } catch (error) {
        console.error('Error fetching user: ', error);
        return false;
    }
};
