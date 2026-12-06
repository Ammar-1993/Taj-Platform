import React from 'react';

// Note: 'gb-lon' (London) region has been deprecated by Agora/Netless.
// Any requests for 'gb-lon' will correctly fallback to 'eu' (Frankfurt) in the validation logic.
export type WhiteboardRegion = "cn-hz" | "us-sv" | "sg" | "in-mum" | "eu";

export interface SceneState {
    index: number;
    scenes: unknown[];
}

export interface WhiteboardRoomState {
    sceneState?: SceneState;
    globalState?: Record<string, unknown>;
}

export interface WhiteboardProps {
    appIdentifier: string;
    roomUuid: string;
    roomToken: string;
    uid: string;
    isTeacher: boolean;
    bookingId: string;
    region?: string;
    agoraChannel?: string;
    rtmToken?: string | null;
    isAbsoluteFocusMode?: boolean;
    onToggleFocusMode?: (targetState?: boolean) => void;
    onRemoteFocusModeToggle?: (focus: boolean) => void;
    onInteract?: () => void;
    showWhiteboard?: boolean;
    onRemoteToggle?: (show: boolean) => void;
}

export interface ToolButtonProps {
    icon: React.ReactNode;
    active?: boolean;
    onClick: () => void;
    label: string;
    variant?: 'primary' | 'danger';
    disabled?: boolean;
}
