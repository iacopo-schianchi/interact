import { createContext, useContext, useEffect, useState } from 'react';
import { getUserRole } from '../requests/userRequests';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';

const UserContext = createContext();

export const UserProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchUser = async (firebaseUser) => {
        setLoading(true);
        setError(null);
        try {
            const roleData = await getUserRole(firebaseUser.uid);
            console.log(roleData);
            setUser(roleData);
        } catch (err) {
            setError(err.message);
            setUser(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            if (firebaseUser) {
                fetchUser(firebaseUser);
            } else {
                setUser(null);
            }
        });

        return () => unsubscribe();
    }, [auth]);

    return (
        <UserContext.Provider
            value={{ user, loading, error, refetch: fetchUser }}
        >
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => {
    const context = useContext(UserContext);
    if (context === undefined) {
        throw new Error('useUser must be used within a UserProvider');
    }
    return context;
};
