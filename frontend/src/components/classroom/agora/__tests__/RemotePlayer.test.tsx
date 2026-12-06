import React from 'react';
import { render, screen } from '@testing-library/react';
import type { IAgoraRTCRemoteUser, IRemoteAudioTrack, IRemoteVideoTrack } from 'agora-rtc-sdk-ng';
import { RemotePlayer } from '../RemotePlayer';

function createMockUser({
    audioPlaying = false,
    videoPlaying = false,
    hasVideo = true,
    hasAudio = true,
}: {
    audioPlaying?: boolean;
    videoPlaying?: boolean;
    hasVideo?: boolean;
    hasAudio?: boolean;
} = {}) {
    const audioTrack = {
        isPlaying: audioPlaying,
        play: jest.fn(),
        stop: jest.fn(),
    } as unknown as IRemoteAudioTrack;

    const videoTrack = {
        isPlaying: videoPlaying,
        play: jest.fn(),
        stop: jest.fn(),
    } as unknown as IRemoteVideoTrack;

    const user = {
        uid: 101,
        hasAudio,
        hasVideo,
        audioTrack,
        videoTrack,
    } as unknown as IAgoraRTCRemoteUser;

    return { user, audioTrack, videoTrack };
}

describe('RemotePlayer', () => {
    it('plays audioTrack when isPlaying is false and avoids redundant play() when isPlaying is true', () => {
        const { user, audioTrack } = createMockUser({ audioPlaying: false, videoPlaying: false });

        const { rerender } = render(<RemotePlayer user={user} />);
        expect(audioTrack.play).toHaveBeenCalledTimes(1);

        // Simulate track already playing on subsequent re-render
        Object.defineProperty(audioTrack, 'isPlaying', { value: true, configurable: true });
        rerender(<RemotePlayer user={user} networkQuality={2} />);

        expect(audioTrack.play).toHaveBeenCalledTimes(1);
    });

    it('stops videoTrack and shows weak-connection overlay when isForceDisabled flips to true', () => {
        const { user, videoTrack } = createMockUser({ audioPlaying: true, videoPlaying: false });

        const { rerender } = render(<RemotePlayer user={user} isForceDisabled={false} />);
        expect(videoTrack.play).toHaveBeenCalledTimes(1);
        expect(videoTrack.stop).not.toHaveBeenCalled();

        // Mark videoTrack as currently playing, then flip isForceDisabled to true
        Object.defineProperty(videoTrack, 'isPlaying', { value: true, configurable: true });
        rerender(<RemotePlayer user={user} isForceDisabled={true} />);

        expect(videoTrack.stop).toHaveBeenCalledTimes(1);
        expect(screen.getByText('اتصال ضعيف جداً')).toBeInTheDocument();
        expect(
            screen.getByText('تم إيقاف استقبال الفيديو مؤقتاً للحفاظ على استقرار الصوت')
        ).toBeInTheDocument();
    });
});
