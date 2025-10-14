import React, { useEffect, useState } from 'react';
import './MembershipProgress.css';
import bronzeIcon from '../../../assets/bronze-medal.png';
import silverIcon from '../../../assets/silver-medal.png';
import goldIcon from '../../../assets/gold-medal.png';

export default function MembershipProgress({ progress }) {
    const tiers = [
        {
            name: 'Bronze',
            colorClass: 'tier-bronze',
            icon: bronzeIcon,
            events: 15,
        },
        {
            name: 'Silver',
            colorClass: 'tier-silver',
            icon: silverIcon,
            events: 25,
        },
        { name: 'Gold', colorClass: 'tier-gold', icon: goldIcon, events: 35 },
    ];

    const [totalWidth, setTotalWidth] = useState(
        window.innerWidth >= 420 ? 45 : 38
    );
    const [showTierEvents, setShowTierEvents] = useState(
        window.innerWidth >= 420
    );

    useEffect(() => {
        const handleResize = () => {
            setTotalWidth(window.innerWidth >= 420 ? 45 : 38);
            setShowTierEvents(window.innerWidth >= 420);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    let nextTier = null;

    for (const tier of tiers) {
        if (tier.events > progress) {
            nextTier = tier;
            break;
        }
    }

    return (
        <div className="membership-progress">
            <div className="progress-bar-container">
                <div
                    className="progress-bar"
                    style={{ width: `${(progress / totalWidth) * 100}%` }}
                ></div>

                {tiers.map((tier, i) => (
                    <div
                        key={i}
                        className="tier-line"
                        style={{ left: `${(tier.events / totalWidth) * 100}%` }}
                    ></div>
                ))}
            </div>

            <div className="tiers-wrapper">
                {tiers.map((tier) => (
                    <div
                        key={tier.name}
                        className="tier-marker"
                        style={{ left: `${(tier.events / totalWidth) * 100}%` }}
                    >
                        <img className="tier-icon" src={tier.icon} />
                        <span className="tier-name">{tier.name}</span>
                        {showTierEvents && (
                            <p className="small">
                                {tier.events <= progress && (
                                    <i className="bi bi-check-lg"></i>
                                )}
                                <strong>{tier.events}</strong> events
                            </p>
                        )}
                    </div>
                ))}
            </div>

            {nextTier && (
                <p style={{ marginTop: 100 }}>
                    {nextTier.events - progress} events left until{' '}
                    <strong>{nextTier.name}</strong> tier.
                </p>
            )}
        </div>
    );
}
