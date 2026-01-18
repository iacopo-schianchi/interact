import { auth, db } from '../firebase';
import {
    collection,
    deleteField,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    writeBatch,
} from 'firebase/firestore';
import { getClubYear } from '../utils/helpers';

const dbUrl = 'https://interact-946ae-default-rtdb.firebaseio.com';

export const getRoles = async () => {
    try {
        const rolesRef = doc(db, 'roles', 'ids');
        const rolesSnap = await getDoc(rolesRef);

        if (!rolesSnap.exists)
            return { success: false, message: 'Roles not found.' };

        return rolesSnap.data();
    } catch (error) {
        const msg = `Error fetching roles: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};

/**
 * Signs up user with uid and sets the substituted user
 * NOTE: replaced user cannot be modified. "substitutingFor" is set for processing by officers when taking attendance.
 */
export const signUpForEvent = async (meetingId, eventId, uid, replacedUid) => {
    try {
        const participantRef = doc(
            db,
            'meetings',
            meetingId,
            'events',
            eventId,
            'participationInfo',
            'participants',
        );

        await updateDoc(participantRef, {
            [uid]: {
                backup: false,
                cancelled: false,
                substitutingFor: replacedUid,
            },
        });

        return { success: true };
    } catch (error) {
        const msg = `Error signing up: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};

export const removeOfficer = async (meetingId, eventId, uid) => {
    try {
        const participantRef = doc(
            db,
            'meetings',
            meetingId,
            'events',
            eventId,
            'participationInfo',
            'participants',
        );

        await updateDoc(participantRef, {
            [uid]: deleteField(),
        });

        return { success: true };
    } catch (error) {
        const msg = `Error removing officer: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};

export const getStatisticsConfig = async () => {
    try {
        const configRef = doc(db, 'statistics', 'config');
        const configSnap = await getDoc(configRef);
        if (!configSnap.exists())
            return { success: false, message: 'Statistics config not found' };

        const configData = configSnap.data();

        return { success: true, data: configData };
    } catch (error) {
        const msg = `Error getting statistics config: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};

export const updateStatsConfig = async (
    startMonth,
    startDate,
    requireAttendance,
) => {
    try {
        const configRef = doc(db, 'statistics', 'config');

        const payload = {};
        if (!isNaN(startMonth)) payload.startMonth = startMonth;
        if (!isNaN(startDate)) payload.startDate = startDate;
        if (typeof requireAttendance == 'boolean')
            payload.requireAttendance = requireAttendance;

        await updateDoc(configRef, payload);

        return { success: true };
    } catch (error) {
        const msg = `Error updating statistics config: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};

/**
 * Creates stats item for user
 */
export const createStatistics = async (
    uid,
    name,
    email,
    separatorMonth,
    separatorDate,
) => {
    try {
        let computedSeparatorMonth = separatorMonth;
        let computedSeparatorDate = separatorDate;

        if (!computedSeparatorDate || !computedSeparatorMonth) {
            const config = await getStatisticsConfig();
            computedSeparatorDate = config.data.startDate;
            computedSeparatorMonth = config.data.startMonth;
        }

        const currentYear = getClubYear(
            computedSeparatorMonth,
            computedSeparatorDate,
        );
        const statisticsRef = doc(db, 'statistics', 'users');

        await updateDoc(statisticsRef, {
            [uid]: {
                name,
                email,
                startYear: currentYear,
            },
        });

        const yearStatsRef = doc(
            db,
            'statistics',
            'users',
            'years',
            currentYear,
        );
        await updateDoc(yearStatsRef, {
            [uid]: {
                volunteerMinutes: 0,
                events: 0,
            },
        });

        return { success: true };
    } catch (error) {
        const msg = `Error creating statistics: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};

/**
 * Creates yearly stats item for user
 */
export const createYearlyStatistics = async (uid, year) => {
    try {
        const yearStatsRef = doc(db, 'statistics', 'users', 'years', year);
        await setDoc(
            yearStatsRef,
            { [uid]: { volunteerMinutes: 0, events: 0 } },
            { merge: true },
        );

        return { success: true };
    } catch (error) {
        const msg = `Error creating statistics: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
};

/**
 * Gets all users' info and statistics
 */
export async function getAllUsers(
    currentUserId,
    separatorMonth,
    separatorDate,
) {
    try {
        const usersDocRef = doc(db, 'statistics', 'users');
        const usersSnap = await getDoc(usersDocRef);
        if (!usersSnap.exists())
            return { success: false, message: 'User statistics not found' };

        const usersData = usersSnap.data();
        const currentUserEntry = usersData[currentUserId];
        if (!currentUserEntry || !currentUserEntry.startYear)
            return { success: false, message: 'No start year found' };

        const startYear = Number(currentUserEntry.startYear);
        const currentYear = getClubYear(separatorMonth, separatorDate);

        const years = [];
        for (let y = startYear; y <= currentYear; y++) years.push(String(y));

        const yearDocs = await Promise.all(
            years.map(async (year) => {
                const ref = doc(db, 'statistics/users/years', year);
                const snap = await getDoc(ref);
                return snap.exists() ? { year, data: snap.data() } : null;
            }),
        );

        const result = {};
        let overallEvents = 0;
        let overallMinutes = 0;

        for (const yearDoc of yearDocs.filter(Boolean)) {
            const { year, data } = yearDoc;

            const currentStats = data[currentUserId];
            if (currentStats) {
                result[currentUserId] = result[currentUserId] || {
                    events: 0,
                    volunteerMinutes: 0,
                };
                result[currentUserId][year] = currentStats;

                overallEvents += currentStats.events || 0;
                overallMinutes += currentStats.volunteerMinutes || 0;
            }

            if (year === String(currentYear)) {
                for (const [uid, stats] of Object.entries(data)) {
                    if (uid !== currentUserId) {
                        result[uid] = { ...stats, ...usersData[uid] };
                    } else {
                        result[uid] = {
                            ...result[uid],
                            ...stats,
                            ...usersData[uid],
                        };
                    }
                }
                if (!Object.keys(data).includes(currentUserId)) {
                    await createYearlyStatistics(currentUserId, year);
                    result[currentUserId] = {
                        ...result[currentUserId],
                        events: 0,
                        volunteerMinutes: 0,
                    };
                }
            }
        }

        if (result[currentUserId]) {
            result[currentUserId].overall = {
                events: overallEvents,
                volunteerMinutes: overallMinutes,
            };
        }

        return { success: true, data: result };
    } catch (error) {
        const msg = `Error fetching statistics: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
}

export async function getAllUsersSponsor(separatorMonth, separatorDate) {
    try {
        const usersDocRef = doc(db, 'statistics', 'users');
        const usersSnap = await getDoc(usersDocRef);
        if (!usersSnap.exists())
            return { success: false, message: 'User statistics not found' };

        const usersData = usersSnap.data();
        const currentYear = getClubYear(separatorMonth, separatorDate);

        const yearsCollectionRef = collection(
            db,
            'statistics',
            'users',
            'years',
        );
        const yearsSnap = await getDocs(yearsCollectionRef);

        if (yearsSnap.empty) {
            return { success: false, message: 'No year statistics found' };
        }

        const allYearsData = {};
        yearsSnap.forEach((yearDoc) => {
            const year = yearDoc.id;
            const yearStats = yearDoc.data();
            allYearsData[year] = yearStats;
        });

        const currentYearStats = allYearsData[String(currentYear)] || {};

        Object.keys(usersData).forEach((uid) => {
            const userData = { ...usersData[uid] };

            if (currentYearStats[uid]) {
                Object.assign(userData, currentYearStats[uid]);
            }

            Object.entries(allYearsData).forEach(([year, yearData]) => {
                if (yearData[uid]) {
                    userData[year] = yearData[uid];
                }
            });

            userData.overall = {
                events: 0,
                volunteerMinutes: 0,
            };

            Object.entries(allYearsData).forEach(([year, yearData]) => {
                if (yearData[uid]) {
                    userData.overall.events += yearData[uid].events || 0;
                    userData.overall.volunteerMinutes +=
                        yearData[uid].volunteerMinutes || 0;
                }
            });

            usersData[uid] = userData;
        });

        Object.entries(allYearsData).forEach(([year, yearData]) => {
            Object.keys(yearData).forEach((uid) => {
                if (!usersData[uid]) {
                    usersData[uid] = {};

                    if (year === String(currentYear)) {
                        Object.assign(usersData[uid], yearData[uid]);
                    }

                    usersData[uid][year] = yearData[uid];

                    usersData[uid].overall = {
                        events: 0,
                        volunteerMinutes: 0,
                    };

                    Object.entries(allYearsData).forEach(([y, yData]) => {
                        if (yData[uid]) {
                            usersData[uid].overall.events +=
                                yData[uid].events || 0;
                            usersData[uid].overall.volunteerMinutes +=
                                yData[uid].volunteerMinutes || 0;
                        }
                    });
                }
            });
        });

        return { success: true, data: usersData };
    } catch (error) {
        const msg = `Error fetching statistics for sponsor: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
}

export async function updateOfficers(officers, authToken) {
    try {
        const payload = Object.fromEntries(
            officers.map((officer) => [officer, true]),
        );

        const url = `${dbUrl}/roles/officers.json?auth=${authToken}`;

        const res = await fetch(url, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!res.ok) {
            return { success: false, message: 'Error updating officers' };
        }

        const settingsRef = doc(db, 'roles', 'ids');
        await updateDoc(settingsRef, { officers: payload });

        return { success: true };
    } catch (error) {
        const msg = `Error updating officers: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
}

/**
 * Updates the president/vice president roles
 */
export async function updateOfficerRoles(roles) {
    try {
        const ref = doc(db, 'roles', 'ids');

        await updateDoc(ref, roles);

        return { success: true };
    } catch (error) {
        const msg = `Error updating ${roleName}: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
}

export async function updateSponsorEmail(newEmail) {
    try {
        const ref = doc(db, 'roles', 'ids');

        await updateDoc(ref, { sponsorEmail: newEmail });

        return { success: true };
    } catch (error) {
        const msg = `Error updating sponsor email to ${newEmail}: ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
}

export async function updateUserStatistics(
    newUserStats,
    prevUserStats,
    changedKeys,
    separatorMonth,
    separatorDate,
) {
    try {
        const currentYear = getClubYear(separatorMonth, separatorDate);
        const updatedNames = {};

        // check name changes
        changedKeys.forEach((uid) => {
            if (newUserStats[uid].name != prevUserStats[uid].name) {
                updatedNames[uid] = newUserStats[uid].name;
            }
        });

        // update names
        if (Object.keys(updatedNames).length > 0) {
            const statsRef = doc(db, 'statistics', 'users');

            const updateData = {};
            Object.entries(updatedNames).forEach(([uid, name]) => {
                updateData[`${uid}.name`] = name;
            });

            await updateDoc(statsRef, updateData);
        }

        const yearStats = {};
        Object.entries(newUserStats).forEach(([uid, stats]) => {
            const eventsEqual =
                Number(newUserStats[uid].events) == prevUserStats[uid].events;
            const minutesEqual =
                newUserStats[uid].volunteerMinutes ==
                prevUserStats[uid].volunteerMinutes;

            if (eventsEqual && minutesEqual) return;

            yearStats[uid] = {
                events: Number(stats.events),
                volunteerMinutes: stats.volunteerMinutes,
            };
        });

        if (Object.keys(yearStats).length > 0) {
            const yearStatsRef = doc(
                db,
                'statistics',
                'users',
                'years',
                String(currentYear),
            );

            const updateData = {};
            Object.entries(yearStats).forEach(([uid, stats]) => {
                updateData[uid] = stats;
            });

            await updateDoc(yearStatsRef, updateData);
        }

        return { success: true };
    } catch (error) {
        const msg = `Error user info ${error}`;
        console.error(msg);
        return {
            success: false,
            message: msg,
        };
    }
}
