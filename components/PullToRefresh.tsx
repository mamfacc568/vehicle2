import React, { useState, useEffect, useRef } from 'react';
import { ArrowPathIcon } from '@heroicons/react/24/outline';

interface PullToRefreshProps {
    onRefresh: () => Promise<void>;
    children: React.ReactNode;
}

const PullToRefresh: React.FC<PullToRefreshProps> = ({ onRefresh, children }) => {
    const [pullDistance, setPullDistance] = useState(0);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const startY = useRef(0);
    const containerRef = useRef<HTMLDivElement>(null);
    const PULL_THRESHOLD = 80;

    const handleTouchStart = (e: TouchEvent) => {
        // Only allow pull to refresh when at the top of the page
        if (window.scrollY === 0) {
            startY.current = e.touches[0].pageY;
        } else {
            startY.current = -1;
        }
    };

    const handleTouchMove = (e: TouchEvent) => {
        if (startY.current === -1 || isRefreshing) return;

        const currentY = e.touches[0].pageY;
        const distance = currentY - startY.current;

        if (distance > 0) {
            // Add resistance to the pull
            const dampenedDistance = Math.min(distance * 0.4, PULL_THRESHOLD + 20);
            setPullDistance(dampenedDistance);

            // Prevent scrolling while pulling
            if (distance > 10 && e.cancelable) {
                e.preventDefault();
            }
        }
    };

    const handleTouchEnd = async () => {
        if (pullDistance >= PULL_THRESHOLD && !isRefreshing) {
            setIsRefreshing(true);
            setPullDistance(PULL_THRESHOLD);
            try {
                await onRefresh();
            } finally {
                setIsRefreshing(false);
                setPullDistance(0);
            }
        } else {
            setPullDistance(0);
        }
    };

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        container.addEventListener('touchstart', handleTouchStart);
        container.addEventListener('touchmove', handleTouchMove, { passive: false });
        container.addEventListener('touchend', handleTouchEnd);

        return () => {
            container.removeEventListener('touchstart', handleTouchStart);
            container.removeEventListener('touchmove', handleTouchMove);
            container.removeEventListener('touchend', handleTouchEnd);
        };
    }, [pullDistance, isRefreshing]);

    return (
        <div ref={containerRef} className="relative min-h-screen">
            {/* Pull Indicator */}
            <div
                className="absolute left-0 right-0 flex justify-center items-center overflow-hidden transition-all duration-200 pointer-events-none z-50"
                style={{
                    height: `${pullDistance}px`,
                    opacity: pullDistance / PULL_THRESHOLD,
                    top: 0
                }}
            >
                <div className={`p-2 bg-white rounded-full shadow-lg border border-slate-100 ${isRefreshing ? 'animate-spin' : ''}`}>
                    <ArrowPathIcon className="w-5 h-5 text-blue-600" />
                </div>
            </div>

            {/* Main Content */}
            <div
                style={{
                    transform: `translateY(${pullDistance}px)`,
                    transition: isRefreshing ? 'none' : 'transform 0.2s ease-out'
                }}
            >
                {children}
            </div>
        </div>
    );
};

export default PullToRefresh;
