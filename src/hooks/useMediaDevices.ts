import { useCallback, useEffect, useRef, useState } from 'react';

export type PermissionState = 'idle' | 'requesting' | 'granted' | 'partial' | 'denied';

export function useMediaDevices() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [permissionState, setPermissionState] = useState<PermissionState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopAllMedia = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setStream(null);
    setAudioLevel(0);
  }, []);

  const setupAudioMeter = useCallback((mediaStream: MediaStream) => {
    const audioTracks = mediaStream.getAudioTracks();
    if (audioTracks.length === 0) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(mediaStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      audioCtxRef.current = ctx;

      const data = new Uint8Array(analyser.frequencyBinCount);
      const update = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const normalized = Math.min(100, Math.round((avg / 90) * 100));
        setAudioLevel(normalized);
        rafRef.current = requestAnimationFrame(update);
      };
      rafRef.current = requestAnimationFrame(update);
    } catch {
      // Ignore audio analyzer errors on restricted devices
    }
  }, []);

  const requestPermissions = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermissionState('denied');
      setErrorMessage('Camera/Microphone API requires HTTPS or localhost.');
      return false;
    }

    stopAllMedia();
    setPermissionState('requesting');
    setErrorMessage(null);

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = mediaStream;
      setStream(mediaStream);
      setCameraEnabled(true);
      setMicEnabled(true);
      setPermissionState('granted');
      setupAudioMeter(mediaStream);
      return true;
    } catch {
      // Try audio-only fallback (e.g., desktop PC without webcam)
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = audioOnly;
        setStream(audioOnly);
        setCameraEnabled(false);
        setMicEnabled(true);
        setPermissionState('partial');
        setErrorMessage('No camera detected — microphone is ready! You can still complete the interview with voice.');
        setupAudioMeter(audioOnly);
        return true;
      } catch {
        setPermissionState('denied');
        setCameraEnabled(false);
        setMicEnabled(false);
        setErrorMessage(
          'Camera or microphone permission was denied or unavailable. You can allow access in your browser address bar, or continue by typing your answers.'
        );
        return false;
      }
    }
  }, [setupAudioMeter, stopAllMedia]);

  const toggleCamera = useCallback(() => {
    if (!streamRef.current) return;
    const videoTracks = streamRef.current.getVideoTracks();
    if (videoTracks.length === 0) return;
    const next = !cameraEnabled;
    videoTracks.forEach((t) => {
      t.enabled = next;
    });
    setCameraEnabled(next);
  }, [cameraEnabled]);

  const toggleMic = useCallback(() => {
    if (!streamRef.current) return;
    const audioTracks = streamRef.current.getAudioTracks();
    if (audioTracks.length === 0) return;
    const next = !micEnabled;
    audioTracks.forEach((t) => {
      t.enabled = next;
    });
    setMicEnabled(next);
    if (!next) setAudioLevel(0);
  }, [micEnabled]);

  useEffect(() => {
    return () => {
      stopAllMedia();
    };
  }, [stopAllMedia]);

  return {
    stream,
    cameraEnabled,
    micEnabled,
    permissionState,
    errorMessage,
    audioLevel,
    requestPermissions,
    toggleCamera,
    toggleMic,
    stopAllMedia,
  };
}
