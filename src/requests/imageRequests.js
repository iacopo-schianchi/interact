const dbUrl = 'https://interact-946ae-default-rtdb.firebaseio.com';

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const base64String = reader.result.split(',')[1];
            resolve(base64String);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(file);
    });
}

export async function uploadImages(images, meetingId, eventId, authToken, uid) {
    if (!images.length) return;

    const userPath = `/images/${meetingId}/${eventId}/${uid}`;

    const getUrl = `${dbUrl}${userPath}.json?auth=${authToken}&shallow=true`;
    const existingRes = await fetch(getUrl);
    if (!existingRes.ok) throw new Error('Failed to get existing images');
    const existingData = await existingRes.json();

    const existingKeys = existingData ? Object.keys(existingData) : [];
    const usedNumbers = existingKeys
        .map((k) => Number(k))
        .filter((n) => !isNaN(n));
    const maxSlots = 10;

    function getNextFreeSlot() {
        for (let i = 1; i <= maxSlots; i++) {
            if (!usedNumbers.includes(i)) return i;
        }
        return null;
    }

    for (const imageFile of images) {
        const base64Data = await fileToBase64(imageFile);

        let slot = getNextFreeSlot();
        if (!slot) {
            slot = 1;
        } else {
            usedNumbers.push(slot);
        }

        const putUrl = `${dbUrl}${userPath}/${slot}.json?auth=${authToken}`;

        const putRes = await fetch(putUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(base64Data),
        });

        if (!putRes.ok)
            throw new Error(`Failed to upload image to slot ${slot}`);
    }

    return true;
}

export async function fetchMeetings(authToken) {
    const res = await fetch(
        `${dbUrl}/images.json?shallow=true&auth=${authToken}`
    );
    if (!res.ok) throw new Error('Failed to fetch meetings');
    const data = await res.json();
    console.log(data);
    return data ? Object.keys(data) : [];
}

export async function fetchEvents(meetingId, authToken) {
    const res = await fetch(
        `${dbUrl}/images/${meetingId}.json?shallow=true&auth=${authToken}`
    );
    if (!res.ok)
        throw new Error(`Failed to fetch events for meeting ${meetingId}`);
    const data = await res.json();
    console.log(data);
    return data ? Object.keys(data) : [];
}

export async function fetchUserImages(meetingId, eventId, authToken) {
    const res = await fetch(
        `${dbUrl}/images/${meetingId}/${eventId}.json?auth=${authToken}`
    );
    if (!res.ok)
        throw new Error(`Failed to fetch user images for event ${eventId}`);
    const data = await res.json();

    if (!data) return [];

    return Object.entries(data).map(([userId, userData]) => ({
        userId,
        images: Array.isArray(userData)
            ? userData.filter((i) => i != null)
            : [],
    }));
}

export async function deleteUserImagesAndCleanup(
    meetingId,
    eventId,
    userId,
    authToken
) {
    async function deletePath(path) {
        const url = `${dbUrl}${path}.json?auth=${authToken}`;
        const res = await fetch(url, { method: 'DELETE' });
        if (!res.ok) {
            const text = await res.text();
            throw new Error(`Failed to DELETE ${path}: ${res.status} ${text}`);
        }
    }

    await deletePath(`/images/${meetingId}/${eventId}/${userId}`);

    const eventUrl = `${dbUrl}/images/${meetingId}/${eventId}.json?auth=${authToken}&shallow=true`;
    const eventRes = await fetch(eventUrl);
    if (!eventRes.ok) {
        throw new Error(`Failed to fetch event data for cleanup`);
    }
    const eventUsers = await eventRes.json();

    if (!eventUsers || Object.keys(eventUsers).length === 0) {
        await deletePath(`/images/${meetingId}/${eventId}`);

        const meetingUrl = `${dbUrl}/images/${meetingId}.json?auth=${authToken}&shallow=true`;
        const meetingRes = await fetch(meetingUrl);
        if (!meetingRes.ok) {
            throw new Error(`Failed to fetch meeting data for cleanup`);
        }
        const meetingEvents = await meetingRes.json();

        if (!meetingEvents || Object.keys(meetingEvents).length === 0) {
            await deletePath(`/images/${meetingId}`);
        }
    }

    return true;
}
