import { createContext, useContext, useEffect, useState } from 'react';
import {
    getAllUsers,
    getAllUsersSponsor,
    getRoles,
    getStatisticsConfig,
} from '../requests/userRequests';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { getUserRole } from '../utils/helpers';

const UserContext = createContext();

export const UserProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchUser = async (firebaseUser, { silent = false } = {}) => {
        if (!silent) setLoading(true);
        setError(null);
        try {
            const roleData = await getRoles();
            const userRole = getUserRole(roleData, firebaseUser.uid);

            const { data: statsConfig } = await getStatisticsConfig();

            let allUserStatistics = {};

            if (userRole.role === 'sponsor') {
                const { data: stats } = await getAllUsersSponsor(
                    statsConfig.startMonth,
                    statsConfig.startDate,
                );
                allUserStatistics = stats;
            } else {
                const { data: stats } = await getAllUsers(
                    auth.currentUser.uid,
                    statsConfig.startMonth,
                    statsConfig.startDate,
                );
                allUserStatistics = stats;
            }

            const newUser = {
                roles: roleData,
                ...userRole,
                allUserStatistics,
                statsConfig,
            };

            setUser(newUser);
            return newUser;
        } catch (err) {
            setError(err.message);
            if (!silent) setUser(null);
            return null;
        } finally {
            if (!silent) setLoading(false);
        }
    };

    const refetch = (opts) =>
        auth.currentUser
            ? fetchUser(auth.currentUser, { silent: true, ...opts })
            : Promise.resolve(null);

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

    console.log(user);

    return (
        <UserContext.Provider
            value={{ user, setUser, loading, error, refetch }}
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
