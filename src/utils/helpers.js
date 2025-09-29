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
