import { useEffect, useState } from 'react';
import { useUser } from '../../../context/UserContext';
import './EditStats.css';
import { getClubYear } from '../../../utils/helpers';
import Input from '../../reusable/Input/Input';
import { isEqual, reduce as lodashReduce } from 'lodash';
import Button from '../../reusable/Button/Button';
import { updateUserStatistics } from '../../../requests/userRequests';
import { useToast } from '../../../context/ToastContext';
import { useModal } from '../../../context/ModalContext';
import AddStatsModal from './AddStatsModal';

export default function EditStats({ onBack }) {
    const { user } = useUser();
    const { pushToast } = useToast();
    const { openModal, closeModal } = useModal();
    const [newStats, setNewStats] = useState();
    const [prevStats, setPrevStats] = useState();
    const [query, setQuery] = useState('');
    const [sortField, setSortField] = useState(null);
    const [sortDirection, setSortDirection] = useState('asc');
    const [focusedInput, setFocusedInput] = useState(null);
    const [onlyYearMembers, setOnlyYearMembers] = useState(true);

    // add stats modal
    const [lastEvents, setLastEvents] = useState(1);
    const [lastVolunteerMinutes, setLastVolunteerMinutes] = useState(120);
    const [selectedUids, setSelectedUids] = useState(new Set());

    useEffect(() => {
        if (!user?.allUserStatistics) return;

        const currentYear = getClubYear(
            user?.statsConfig?.startMonth,
            user?.statsConfig?.startDay,
        );

        const withTempHrs = {};
        Object.entries(user.allUserStatistics).forEach(([uid, stats]) => {
            if (!onlyYearMembers || stats[currentYear])
                withTempHrs[uid] = {
                    ...stats,
                    tempHrs: String(Math.floor(stats.volunteerMinutes / 60)),
                    tempMins: String(stats.volunteerMinutes % 60),
                };
        });

        setNewStats(withTempHrs);
        setPrevStats(withTempHrs);
    }, [onlyYearMembers]);

    function handleRowClick(targetUids) {
        const uidsToUpdate =
            targetUids instanceof Set ? targetUids : new Set([targetUids]);

        openModal(
            <AddStatsModal
                lastEvents={lastEvents}
                lastVolunteerMinutes={lastVolunteerMinutes}
                onDone={({ events, volunteerMinutes }) => {
                    setLastEvents(events);
                    setLastVolunteerMinutes(volunteerMinutes);

                    setNewStats((prev) => {
                        const updatedStats = { ...prev };

                        uidsToUpdate.forEach((uid) => {
                            const currentUser = updatedStats[uid] || {};

                            const newEvents =
                                Number(currentUser.events || 0) +
                                Number(events || 0);
                            const newTotalMinutes =
                                Number(currentUser.volunteerMinutes || 0) +
                                Number(volunteerMinutes || 0);

                            updatedStats[uid] = {
                                ...currentUser,
                                events: newEvents,
                                volunteerMinutes: newTotalMinutes,
                                tempHrs: String(
                                    Math.floor(newTotalMinutes / 60),
                                ),
                                tempMins: String(newTotalMinutes % 60),
                            };
                        });

                        return updatedStats;
                    });

                    closeModal();
                }}
            />,
        );
    }

    function updateUserField(uid, fieldName, value) {
        setNewStats((prev) => {
            const updatedUser = { ...prev[uid], [fieldName]: value };

            if (fieldName === 'tempHrs' || fieldName === 'tempMins') {
                const hrs = Number(
                    fieldName === 'tempHrs' ? value : updatedUser.tempHrs,
                );
                const mins = Number(
                    fieldName === 'tempMins' ? value : updatedUser.tempMins,
                );
                updatedUser.volunteerMinutes = hrs * 60 + mins;
            }

            return {
                ...prev,
                [uid]: updatedUser,
            };
        });
    }

    function hasChanged() {
        if (!newStats || !prevStats) return;

        const newStatsFinal = {};
        Object.entries(newStats).forEach(([uid, stats]) => {
            newStatsFinal[uid] = {
                ...stats,
                events: Number(stats.events),
            };
        });

        const prevStatsFinal = {};
        Object.entries(prevStats).forEach(([uid, stats]) => {
            prevStatsFinal[uid] = {
                ...stats,
                events: Number(stats.events),
            };
        });

        return !isEqual(newStatsFinal, prevStatsFinal);
    }

    function handleSort(field) {
        if (sortField === field) {
            if (sortDirection === 'asc') {
                setSortDirection('desc');
            } else if (sortDirection === 'desc') {
                setSortField(null);
                setSortDirection('asc');
            }
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    }

    function sortStats(a, b) {
        if (!sortField) return 0;
        const fieldA = a[1][sortField];
        const fieldB = b[1][sortField];

        if (sortField == 'name' || sortField == 'email') {
            return sortDirection === 'asc'
                ? fieldA?.localeCompare(fieldB)
                : fieldB?.localeCompare(fieldA);
        } else {
            return sortDirection === 'asc'
                ? Number(fieldA) - Number(fieldB)
                : Number(fieldB) - Number(fieldA);
        }
    }

    function undoChanges() {
        setNewStats(prevStats);
    }

    function getChangedKeys(obj1, obj2) {
        return lodashReduce(
            obj1,
            (result, value, key) => {
                if (!isEqual(value, obj2[key])) {
                    result.push(key);
                }
                return result;
            },
            [],
        );
    }

    async function handleSave() {
        const cleanedNewStats = {};

        Object.entries(newStats).forEach(([uid, stats]) => {
            const { tempHrs, tempMins, ...rest } = stats;
            const volunteerMinutes = Number(tempHrs) * 60 + Number(tempMins);

            cleanedNewStats[uid] = {
                ...rest,
                volunteerMinutes,
            };
        });

        const updatedKeys = getChangedKeys(
            cleanedNewStats,
            user.allUserStatistics,
        );

        const { success } = await updateUserStatistics(
            cleanedNewStats,
            user.allUserStatistics,
            updatedKeys,
            user.statsConfig.startMonth,
            user.statsConfig.startDate,
        );

        if (!success) {
            pushToast({
                title: 'Unable to update stats',
                body: 'There was an error while updating user statistics. Please try again.',
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
            return;
        }

        pushToast({
            title: 'Successfully updated stats',
            body: 'The user statistics have been updated',
            cancelMs: 4000,
            bsIcon: 'check-circle-fill',
        });
        setPrevStats(newStats);
    }

    return (
        <div className="edit-stats page">
            <h1>Edit statistics</h1>
            <Button
                text="Back"
                bsIcon="arrow-left"
                type="dark"
                onClick={onBack}
                customStyles={{ width: 'fit-content' }}
            />
            {hasChanged() && (
                <div className="save-bar">
                    <Button
                        text="Save"
                        bsIcon="floppy"
                        type="accent"
                        onClick={handleSave}
                    />
                    <Button
                        text="Undo"
                        bsIcon="arrow-counterclockwise"
                        type="outline"
                        onClick={undoChanges}
                    />
                </div>
            )}
            <Input
                label="Search"
                placeholder="Enter name or email"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                bsIcon="search"
            />
            <div className="view-toggle">
                <button
                    className={onlyYearMembers ? 'active' : ''}
                    onClick={() => setOnlyYearMembers(true)}
                >
                    This year's members
                </button>
                <button
                    className={!onlyYearMembers ? 'active' : ''}
                    onClick={() => setOnlyYearMembers(false)}
                >
                    All years' members
                </button>
            </div>
            <p className="small">
                * Both show only stats for the current year.
            </p>
            {selectedUids.size > 0 && (
                <div style={{ display: 'flex', gap: 10 }}>
                    <Button
                        text="Add statistics"
                        bsIcon="plus"
                        onClick={() => handleRowClick(selectedUids)}
                        type="accent"
                    />
                    <Button
                        text="Deselect"
                        bsIcon="x"
                        onClick={() => setSelectedUids(new Set())}
                    />
                </div>
            )}
            <table className="stats-table">
                <thead>
                    <tr>
                        {[
                            { key: 'name', label: 'Name' },
                            { key: 'email', label: 'Email' },
                            { key: 'events', label: 'Events' },
                            { key: 'volunteerMinutes', label: 'Hours' },
                        ].map(({ key, label }) => (
                            <th
                                key={key}
                                onClick={() => handleSort(key)}
                                className="sortable-th"
                            >
                                <div className="th-content">
                                    <span>{label}</span>
                                    <span className="sort-icons">
                                        <i
                                            className={`bi bi-chevron-up ${
                                                sortField === key &&
                                                sortDirection === 'asc'
                                                    ? 'active'
                                                    : 'inactive'
                                            }`}
                                        ></i>
                                        <i
                                            className={`bi bi-chevron-down ${
                                                sortField === key &&
                                                sortDirection === 'desc'
                                                    ? 'active'
                                                    : 'inactive'
                                            }`}
                                        ></i>
                                    </span>
                                </div>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {newStats &&
                        Object.entries(newStats)
                            .filter(
                                ([_, stats]) =>
                                    stats.name
                                        .toLowerCase()
                                        .includes(query.toLowerCase()) ||
                                    stats.email
                                        .toLowerCase()
                                        .includes(query.toLowerCase()),
                            )
                            .sort(sortStats)
                            .map(([uid, stats]) => (
                                <tr
                                    key={uid}
                                    className={
                                        uid == focusedInput?.uid ? 'hover' : ''
                                    }
                                >
                                    <td
                                        style={{
                                            display: 'flex',
                                            gap: 5,
                                        }}
                                    >
                                        <input
                                            className="user-input"
                                            value={stats.name}
                                            onChange={(e) =>
                                                updateUserField(
                                                    uid,
                                                    'name',
                                                    e.target.value,
                                                )
                                            }
                                            onFocus={() =>
                                                setFocusedInput({
                                                    uid,
                                                    fieldName: 'name',
                                                })
                                            }
                                            onBlur={() => setFocusedInput(null)}
                                            ref={(el) => {
                                                if (
                                                    el &&
                                                    focusedInput?.uid === uid &&
                                                    focusedInput?.fieldName ===
                                                        'name'
                                                ) {
                                                    el.focus();
                                                }
                                            }}
                                        />
                                        <input
                                            type="checkbox"
                                            checked={selectedUids.has(uid)}
                                            onChange={() => {
                                                if (selectedUids.has(uid)) {
                                                    setSelectedUids((prev) => {
                                                        const newSet = new Set(
                                                            prev,
                                                        );
                                                        newSet.delete(uid);
                                                        return newSet;
                                                    });
                                                } else {
                                                    setSelectedUids((prev) =>
                                                        new Set(prev).add(uid),
                                                    );
                                                }
                                            }}
                                        />
                                        <Button
                                            type="dark"
                                            bsIcon="plus"
                                            customStyles={{
                                                padding: 5,
                                            }}
                                            onClick={() => handleRowClick(uid)}
                                        />
                                    </td>
                                    <td>{stats.email}</td>
                                    <td>
                                        <input
                                            className="user-input"
                                            type="number"
                                            onWheel={(e) => e.target.blur()}
                                            value={stats.events}
                                            onChange={(e) =>
                                                updateUserField(
                                                    uid,
                                                    'events',
                                                    e.target.value,
                                                )
                                            }
                                            onFocus={() =>
                                                setFocusedInput({
                                                    uid,
                                                    fieldName: 'events',
                                                })
                                            }
                                            onBlur={() => setFocusedInput(null)}
                                            ref={(el) => {
                                                if (
                                                    el &&
                                                    focusedInput?.uid === uid &&
                                                    focusedInput?.fieldName ===
                                                        'events'
                                                ) {
                                                    el.focus();
                                                }
                                            }}
                                        />
                                    </td>
                                    <td className="hours-container">
                                        <input
                                            className="user-input"
                                            type="number"
                                            onWheel={(e) => e.target.blur()}
                                            value={stats.tempHrs}
                                            onChange={(e) =>
                                                updateUserField(
                                                    uid,
                                                    'tempHrs',
                                                    e.target.value,
                                                )
                                            }
                                            onFocus={() =>
                                                setFocusedInput({
                                                    uid,
                                                    fieldName: 'tempHrs',
                                                })
                                            }
                                            onBlur={() => setFocusedInput(null)}
                                            ref={(el) => {
                                                if (
                                                    el &&
                                                    focusedInput?.uid === uid &&
                                                    focusedInput?.fieldName ===
                                                        'tempHrs'
                                                ) {
                                                    el.focus();
                                                }
                                            }}
                                        />
                                        <p>h </p>
                                        <input
                                            className="user-input"
                                            type="number"
                                            onWheel={(e) => e.target.blur()}
                                            value={stats.tempMins}
                                            onChange={(e) =>
                                                updateUserField(
                                                    uid,
                                                    'tempMins',
                                                    e.target.value,
                                                )
                                            }
                                            onFocus={() =>
                                                setFocusedInput({
                                                    uid,
                                                    fieldName: 'tempMins',
                                                })
                                            }
                                            onBlur={() => setFocusedInput(null)}
                                            ref={(el) => {
                                                if (
                                                    el &&
                                                    focusedInput?.uid === uid &&
                                                    focusedInput?.fieldName ===
                                                        'tempMins'
                                                ) {
                                                    el.focus();
                                                }
                                            }}
                                        />
                                        <p>m</p>
                                    </td>
                                </tr>
                            ))}
                </tbody>
            </table>
        </div>
    );
}
