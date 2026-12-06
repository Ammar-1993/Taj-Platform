import { DeviceType } from "white-web-sdk";

export const STROKE_COLORS = [
    { hex: '#000000', label: 'أسود' },
    { hex: '#2563EB', label: 'أزرق' },
    { hex: '#DC2626', label: 'أحمر' },
    { hex: '#16A34A', label: 'أخضر' },
    { hex: '#D97706', label: 'برتقالي' },
    { hex: '#7C3AED', label: 'بنفسجي' },
    { hex: '#DB2777', label: 'وردي' },
    { hex: '#FFFFFF', label: 'أبيض' },
];

export const STROKE_WIDTHS = [2, 4, 8, 14];
export const JOIN_ROOM_TIMEOUT_MS = 30000;

export const TOOL_HOTKEYS: Record<string, string> = {
    p: 'pencil',
    e: 'eraser',
    s: 'selector',
    r: 'rectangle',
    c: 'ellipse',
    t: 'text',
};

export function hexToRgb(hex: string): [number, number, number] {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
        ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
        : [0, 0, 0];
}

/**
 * Detect if the current device is a touch-primary device (tablet / phone).
 * We use this to pick the correct Netless DeviceType so that:
 *  - Desktop → pointer events, standard cursor UX
 *  - Touch   → touch events, pressure-sensitive drawing, pinch-zoom
 */
export function detectDeviceType(): DeviceType {
    if (typeof window === 'undefined') return DeviceType.Desktop;
    return ('ontouchstart' in window || navigator.maxTouchPoints > 0)
        ? DeviceType.Touch
        : DeviceType.Desktop;
}

interface LockableScreenOrientation {
    lock?: (orientation: string) => Promise<void>;
    unlock?: () => void;
}

interface CustomScreen {
    orientation?: LockableScreenOrientation;
}

export async function lockLandscapeOrientation(): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
        if (window.innerWidth < 768 && document.documentElement.requestFullscreen) {
            await document.documentElement.requestFullscreen();
            const screenObj = window.screen as unknown as CustomScreen;
            if (screenObj?.orientation && typeof screenObj.orientation.lock === 'function') {
                await screenObj.orientation.lock('landscape').catch(() => {});
            }
        }
    } catch {
        // Fullscreen or orientation lock may fail due to browser security restrictions
    }
}

export async function unlockScreenOrientation(): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
        if (document.fullscreenElement) {
            const screenObj = window.screen as unknown as CustomScreen;
            if (screenObj?.orientation && typeof screenObj.orientation.unlock === 'function') {
                screenObj.orientation.unlock();
            }
            await document.exitFullscreen().catch(() => {});
        }
    } catch {
        // Exit fullscreen may fail if not active or permitted
    }
}
