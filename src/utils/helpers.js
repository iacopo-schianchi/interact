import { collection, deleteDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import solver from 'javascript-lp-solver';
import seedrandom from 'seedrandom';

// TODO [cleanup]: move helpers to dedicated files

export function mapToArray(map) {
    return Object.entries(map).map(([key, value]) => ({
        id: key,
        ...value,
    }));
}

export function arrayToMap(array) {
    return array.reduce((acc, item) => {
        const { id, ...rest } = item;
        acc[id] = rest;
        return acc;
    }, {});
}

export const getUserRole = (data, uid) => {
    if (data.sponsor === uid) {
        return { role: 'sponsor' };
    }
    if (data.officers[uid]) {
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
};

/**
 * Extracts a user's preferences in a meeting
 */
export const extractPreferences = (uid, meeting) => {
    const preferences = [];

    meeting.events.forEach((event) => {
        if (event.preferences[uid]) {
            preferences.push({
                eventId: event.id,
                ...event.preferences[uid],
            });
        }
    });

    preferences.sort((a, b) => {
        return a.rank - b.rank;
    });

    return preferences;
};

export const deleteMeetingRecursively = async (docRef) => {
    const eventsColRef = collection(docRef, 'events');
    const eventsSnapshot = await getDocs(eventsColRef);

    for (const eventDoc of eventsSnapshot.docs) {
        const participationColRef = collection(
            eventDoc.ref,
            'participationInfo',
        );
        const participationSnapshot = await getDocs(participationColRef);

        const batch = writeBatch(db);
        participationSnapshot.forEach((pDoc) => batch.delete(pDoc.ref));
        await batch.commit();

        await deleteDoc(eventDoc.ref);
    }

    await deleteDoc(docRef);
};

export const deleteEventRecursively = async (eventRef) => {
    const participationColRef = collection(eventRef, 'participationInfo');
    const participationSnapshot = await getDocs(participationColRef);

    if (!participationSnapshot.empty) {
        const batch = writeBatch(db);
        participationSnapshot.forEach((pDoc) => batch.delete(pDoc.ref));
        await batch.commit();
    }

    await deleteDoc(eventRef);
};

function solveILP({ nodes, weights, succ }, max_size) {
    const model1 = {
        optimize: 'card',
        opType: 'max',
        constraints: {},
        variables: {},
        binaries: {},
    };

    model1.constraints.size = { max: max_size };

    for (const v of nodes) {
        const name = `x_${v}`;
        model1.variables[name] = { card: 1, size: 1 };
        model1.binaries[name] = 1;
    }

    for (const v of nodes) {
        const outs = succ[v];
        if (!outs || outs.length === 0) continue;

        const cname = `succ_${v}`;
        model1.constraints[cname] = { max: 0 };

        if (!model1.variables[`x_${v}`][cname]) {
            model1.variables[`x_${v}`][cname] = 0;
        }
        model1.variables[`x_${v}`][cname] += 1;

        for (const u of outs) {
            const uname = `x_${u}`;
            if (!model1.variables[uname][cname]) {
                model1.variables[uname][cname] = 0;
            }
            model1.variables[uname][cname] -= 1;
        }
    }

    const res1 = solver.Solve(model1);
    let k_star = 0;
    for (const v of nodes) if ((res1[`x_${v}`] || 0) > 0.5) k_star++;

    const model2 = {
        optimize: 'weight',
        opType: 'min',
        constraints: {},
        variables: {},
        binaries: {},
    };

    model2.constraints.size = { equal: k_star };

    for (const v of nodes) {
        const name = `x2_${v}`;
        model2.variables[name] = { weight: weights[v], size: 1 };
        model2.binaries[name] = 1;
    }

    for (const v of nodes) {
        const outs = succ[v];
        if (!outs || outs.length === 0) continue;

        const cname = `succ_${v}`;
        model2.constraints[cname] = { max: 0 };

        if (!model2.variables[`x2_${v}`][cname]) {
            model2.variables[`x2_${v}`][cname] = 0;
        }
        model2.variables[`x2_${v}`][cname] += 1;

        for (const u of outs) {
            const uname = `x2_${u}`;
            if (!model2.variables[uname][cname]) {
                model2.variables[uname][cname] = 0;
            }
            model2.variables[uname][cname] -= 1;
        }
    }

    const res2 = solver.Solve(model2);

    const selected = [];
    let totalWeight = 0;
    for (const v of nodes) {
        const vn = `x2_${v}`;
        const val = res2[vn] || 0;
        if (val > 0.5) {
            selected.push(v);
            totalWeight += weights[v];
        }
    }

    return selected;
}

/**
 * Temporary greedy bonus for members with 0 events to get their first.
 * Works fine, but could be improved to a global ILP across all events if needed
 */
const PRIORITY_BONUS = 1000;

/**
 * Converts event preferences to graph
 *
 * eventPreferences: { [uid]: {rank, friends}, ... }
 */
const eventToGraph = (eventPreferences, seed, priorityUids = new Set()) => {
    // sort using seed for deterministic results
    const rng = seedrandom(seed);
    const nodes = seededShuffle(Object.keys(eventPreferences).sort(), rng);

    const weights = {};
    nodes.forEach(
        (node) =>
            (weights[node] =
                eventPreferences[node].rank -
                (priorityUids.has(node) ? PRIORITY_BONUS : 0)),
    );
    const edges = [];
    for (const node of nodes) {
        for (const friend of eventPreferences[node].friends) {
            if (!nodes.includes(friend)) continue;
            edges.push([node, friend]);
        }
    }
    const succ = {};
    nodes.forEach((v) => (succ[v] = []));
    edges.forEach(([u, v]) => succ[u].push(v));
    return { nodes, weights, edges, succ };
};

function seededShuffle(inputArray, rng) {
    const array = [...inputArray];
    for (let i = array.length - 1; i > 0; i--) {
        let j = Math.floor(rng() * (i + 1));

        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

export const normalizeRankings = (eventPreferencesArray) => {
    if (!Array.isArray(eventPreferencesArray)) return eventPreferencesArray;

    const eventsCopy = eventPreferencesArray.map((ev) => {
        const prefs = ev.preferences || {};
        const prefsCopy = {};
        Object.keys(prefs).forEach((uid) => {
            prefsCopy[uid] = { ...prefs[uid] };
        });
        return { ...ev, preferences: prefsCopy };
    });

    const uidMap = {};
    eventsCopy.forEach((ev, idx) => {
        const prefs = ev.preferences || {};
        Object.keys(prefs).forEach((uid) => {
            const rawRank = prefs[uid] && prefs[uid].rank;
            if (rawRank === -1) return;
            const rank =
                typeof rawRank === 'number' && isFinite(rawRank)
                    ? rawRank
                    : Number.POSITIVE_INFINITY;
            if (!uidMap[uid]) uidMap[uid] = [];
            uidMap[uid].push({ eventIndex: idx, eventId: ev.eventId, rank });
        });
    });

    Object.keys(uidMap).forEach((uid) => {
        const list = uidMap[uid];
        list.sort((a, b) => {
            if (a.rank !== b.rank) return a.rank - b.rank;
            if (a.eventId != null && b.eventId != null)
                return String(a.eventId).localeCompare(String(b.eventId));
            return a.eventIndex - b.eventIndex;
        });

        for (let i = 0; i < list.length; i++) {
            const assignedRank = i + 1;
            const evIdx = list[i].eventIndex;
            if (!eventsCopy[evIdx].preferences)
                eventsCopy[evIdx].preferences = {};
            if (!eventsCopy[evIdx].preferences[uid])
                eventsCopy[evIdx].preferences[uid] = {};
            eventsCopy[evIdx].preferences[uid].rank = assignedRank;
        }
    });

    return eventsCopy;
};

export const assignToEvent = (
    preferences,
    totalSpots,
    meetingId,
    priorityUids = new Set(),
) => {
    const validPreferences = Object.fromEntries(
        Object.entries(preferences).filter(([_uid, pref]) => pref.rank !== -1),
    );
    const backupPreferences = Object.fromEntries(
        Object.entries(preferences).filter(([_uid, pref]) => pref.rank === -1),
    );

    const G = eventToGraph(validPreferences, meetingId, priorityUids);
    const assigned = solveILP(G, totalSpots);
    const backups = [
        ...G.nodes.filter((v) => !assigned.includes(v)),
        ...Object.keys(backupPreferences).sort(),
    ];

    return { assigned, backups };
};

const findParticipantEvents = (uid, eventAssignment, events) => {
    const assignedEvents = [];
    Object.entries(eventAssignment).forEach(([eventId, { participants }]) => {
        if (participants.includes(uid)) {
            assignedEvents.push(events.find((event) => event.id === eventId));
        }
    });
    return assignedEvents;
};

const eventTimesOverlap = (events, startDate, endDate, shiftEventId) => {
    for (const event of events) {
        // allowed to overlap with other shifts
        if (shiftEventId && event.shiftEventId === shiftEventId) continue;
        if (event.startDate < endDate && startDate < event.endDate) return true;
    }
    return false;
};

/**
 * Determines event assignment
 *
 * eventPreferences:
 * [{ eventId: <...>, preferences: { uid: <email, friends, name, rank> }, totalSpots: <...> }, ...]
 *
 * Output:
 * {
 *  [eventId]: {participants: [uid1, uid2], backups: [uid3]}
 * }
 */
export const assignEvents = (
    eventPreferencesInput,
    meetingId,
    shiftEvents,
    events,
    priorityUsers = new Set(),
) => {
    const eventPreferences = normalizeRankings(eventPreferencesInput);
    const eventAssignment = {};
    const userShiftEvents = {};
    const assignedCounts = {};

    // assign for each event
    for (const event of eventPreferences) {
        const eventInfo = events.find((e) => e.id === event.eventId);
        Object.entries(event.preferences).forEach(([uid, prefs]) => {
            // prevent getting more than max shifts
            if (
                eventInfo.shiftEventId &&
                shiftEvents?.[eventInfo.shiftEventId]?.maxShifts !== null &&
                userShiftEvents?.[eventInfo.shiftEventId]?.[uid] >=
                    shiftEvents?.[eventInfo.shiftEventId]?.maxShifts
            ) {
                event.preferences[uid] = { ...prefs, rank: -1 };
            }
            const participantEvents = findParticipantEvents(
                uid,
                eventAssignment,
                events,
            );
            if (
                eventTimesOverlap(
                    participantEvents,
                    eventInfo.startDate,
                    eventInfo.endDate,
                    eventInfo.shiftEventId,
                )
            ) {
                event.preferences[uid] = { ...prefs, rank: -1 };
            }
        });

        const priorityUids = new Set(
            Object.entries(event.preferences)
                .filter(
                    ([uid, p]) =>
                        p.rank !== -1 &&
                        priorityUsers.has(uid) &&
                        !assignedCounts[uid],
                )
                .map(([uid]) => uid),
        );

        const { assigned, backups } = assignToEvent(
            event.preferences,
            event.totalSpots,
            meetingId,
            priorityUids,
        );
        eventAssignment[event.eventId] = { participants: assigned, backups };

        assigned.forEach((uid) => {
            assignedCounts[uid] = (assignedCounts[uid] || 0) + 1;
        });

        if (eventInfo.shiftEventId) {
            assigned.forEach((uid) => {
                userShiftEvents[eventInfo.shiftEventId] =
                    userShiftEvents[eventInfo.shiftEventId] || {};
                userShiftEvents[eventInfo.shiftEventId][uid] =
                    (userShiftEvents[eventInfo.shiftEventId][uid] || 0) + 1;
            });
        }

        // improve rank of lower ranked events for backups
        for (const b of backups) {
            const rankInThis =
                event.preferences &&
                event.preferences[b] &&
                event.preferences[b].rank;
            if (
                typeof rankInThis !== 'number' ||
                !isFinite(rankInThis) ||
                rankInThis < 1
            )
                continue;

            for (const otherEv of eventPreferences) {
                if (otherEv.eventId === event.eventId) continue;
                if (!otherEv.preferences || !otherEv.preferences[b]) continue;
                const otherRank = otherEv.preferences[b].rank;
                if (typeof otherRank !== 'number' || !isFinite(otherRank))
                    continue;
                if (otherRank > rankInThis) {
                    otherEv.preferences[b].rank = Math.max(1, otherRank - 1);
                }
            }
        }
    }

    return eventAssignment;
};

export const meetsEventRequirements = (
    event,
    userStatistics,
    prevEvents,
    uid,
    bannedEmails = [],
) => {
    if ((userStatistics?.events ?? 0) < event?.minEvents) return false;

    if (event.ifIn) {
        const requiredEvent = prevEvents?.find((e) => e.id === event.ifIn);
        const isInRequiredEvent = requiredEvent?.participants?.some(
            (p) => p.id === uid,
        );
        if (!isInRequiredEvent) return false;
    }

    if (event.ifNotIn) {
        const prohibitedEvent = prevEvents?.find((e) => e.id === event.ifNotIn);
        const isInProhibitedEvent = prohibitedEvent?.participants?.some(
            (p) => p.id === uid,
        );
        if (isInProhibitedEvent) return false;
    }

    if (bannedEmails.includes(userStatistics?.email)) return false;

    return true;
};

export const getClubYear = (separatorMonth, separatorDate) => {
    const now = new Date();
    const year = now.getFullYear();

    const boundaryDate = new Date(
        year,
        (separatorMonth ?? 5) - 1,
        separatorDate ?? 18,
    );

    return now < boundaryDate ? year - 1 : year;
};

export const getHourString = (inputMins) => {
    const hours = Math.floor(inputMins / 60);
    const minutes = String(inputMins % 60).padStart(2, '0');

    return `${hours}h ${minutes}m`;
};

export const userPreferenceFromEvents = (events, uid) => {
    const preferences = [];
    const backups = [];

    events.forEach((event) => {
        if (event.preferences?.[uid]?.rank === -1)
            backups.push({ ...event.preferences[uid], eventId: event.id });
        else if (
            event.preferences?.[uid]?.rank !== -1 &&
            !isNaN(event.preferences?.[uid]?.rank)
        )
            preferences.push({ ...event.preferences[uid], eventId: event.id });
    });

    return { preferences, backups };
};

/**
 * Gets changes in shifts
 */
export const diffShifts = (oldShifts, newShifts) => {
    const oldMap = new Map(oldShifts.map((s) => [s.id, s]));
    const newMap = new Map(newShifts.map((s) => [s.id, s]));

    const added = [];
    const removed = [];
    const changed = [];

    // added/changed
    for (const [id, newShift] of newMap) {
        const oldShift = oldMap.get(id);
        if (!oldShift) {
            added.push(newShift);
        } else if (JSON.stringify(oldShift) !== JSON.stringify(newShift)) {
            changed.push({ old: oldShift, new: newShift });
        }
    }

    // removed
    for (const [id, oldShift] of oldMap) {
        if (!newMap.has(id)) {
            removed.push(oldShift);
        }
    }

    return { added, removed, changed };
};

async function compressImage(file, maxSizeKB = 700, maxWidth = 2048) {
    if (!file.type.startsWith('image/')) {
        throw new Error('File is not an image');
    }

    const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });

    const img = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = dataUrl;
    });

    let { width, height } = img;
    if (width > maxWidth) {
        height = (maxWidth / width) * height;
        width = maxWidth;
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 1;
    let blob = await new Promise((res) =>
        canvas.toBlob(res, 'image/jpeg', quality),
    );

    while (blob.size / 1024 > maxSizeKB && quality > 0.1) {
        quality -= 0.005;
        blob = await new Promise((res) =>
            canvas.toBlob(res, 'image/jpeg', quality),
        );
    }

    return new File([blob], file.name, { type: blob.type });
}

export async function compressAllImages(files) {
    const compressedFiles = [];
    for (const file of files) {
        try {
            const compressed = await compressImage(file);
            compressedFiles.push(compressed);
        } catch (err) {
            console.warn(
                'Skipping file (not an image or error):',
                file.name,
                err,
            );
        }
    }
    return compressedFiles;
}
