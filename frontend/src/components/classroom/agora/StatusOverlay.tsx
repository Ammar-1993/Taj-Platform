"use client";

import React from 'react';
import { MicOff } from 'lucide-react';

interface StatusOverlayProps {
    isMuted: boolean;
    networkQuality: number;
    className?: string;
}

export const StatusOverlay: React.FC<StatusOverlayProps> = React.memo(({
    isMuted,
    networkQuality,
    className = "top-2 left-2",
}) => {
    // 1-2: Good (Green), 3-4: Poor (Yellow), 5-6: Bad (Red), 0: Unknown (Gray)
    const color = networkQuality > 0 && networkQuality <= 2 ? 'bg-emerald-500' :
                  networkQuality === 3 || networkQuality === 4 ? 'bg-amber-400' :
                  networkQuality >= 5 ? 'bg-red-500' : 'bg-slate-600';

    const bars = networkQuality > 0 && networkQuality <= 2 ? 3 :
                 networkQuality === 3 || networkQuality === 4 ? 2 :
                 networkQuality >= 5 ? 1 : 0;

    return (
        <div className={`absolute flex items-center gap-1.5 z-30 pointer-events-none ${className}`} dir="ltr">
            {isMuted && (
                <div className="bg-black/60 backdrop-blur-md p-1 rounded-full border border-red-500/30 shadow-lg transition-opacity">
                    <MicOff className="w-3.5 h-3.5 text-red-400" />
                </div>
            )}
            <div className="bg-black/60 backdrop-blur-md px-1.5 py-1 rounded-md flex items-end gap-[3px] h-[22px] border border-white/5 shadow-lg" title={`Network: ${networkQuality}`}>
                <div className={`w-[3px] rounded-sm h-[8px] transition-colors ${bars >= 1 ? color : 'bg-slate-600'}`} />
                <div className={`w-[3px] rounded-sm h-[12px] transition-colors ${bars >= 2 ? color : 'bg-slate-600'}`} />
                <div className={`w-[3px] rounded-sm h-[16px] transition-colors ${bars >= 3 ? color : 'bg-slate-600'}`} />
            </div>
        </div>
    );
});

StatusOverlay.displayName = 'StatusOverlay';
