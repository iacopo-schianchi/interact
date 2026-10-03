/**
 * Gets users favored in event assignment based on stats.
 *
 * @returns {Set<string>} priority users (uids) who have 0 events and 0 volunteer minutes
 */
export default function getPriorityUsers(allUserStatistics) {
    const priorityUsers = new Set();

    Object.entries(allUserStatistics).forEach(([uid, userStats]) => {
        if (userStats?.events == 0 && userStats?.volunteerMinutes == 0) {
            priorityUsers.add(uid);
        }
    });

    return priorityUsers;
}
