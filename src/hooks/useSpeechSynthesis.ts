import { useCallback, useEffect, useRef, useState } from 'react';
import { InterviewerPersona, PreferredLanguage } from '../types/interview';

function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  language: PreferredLanguage,
  persona: InterviewerPersona
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const targetLangPrefix = language === 'Hindi' ? 'hi' : 'en';
  const langVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(targetLangPrefix));
  const pool = langVoices.length > 0 ? langVoices : voices;

  const femaleHints = ['maya', 'aria', 'jenny', 'samantha', 'zira', 'hazel', 'swara', 'neerja', 'lekha', 'google uk english female', 'female', 'natural'];
  const maleHints = ['guy', 'david', 'mark', 'daniel', 'rishi', 'madhur', 'prabhat', 'google uk english male', 'male', 'natural'];
  const hints = persona === 'Maya' ? femaleHints : maleHints;

  const scored = pool.map((voice) => {
    const name = voice.name.toLowerCase();
    let score = 0;
    if (name.includes('natural') || name.includes('neural') || name.includes('online')) score += 25;
    if (name.includes('google')) score += 15;
    if (name.includes('microsoft')) score += 12;
    if (language === 'English' && voice.lang.toLowerCase() === 'en-in') score += 6;
    if (language === 'English' && voice.lang.toLowerCase() === 'en-us') score += 8;
    for (let i = 0; i < hints.length; i++) {
      if (name.includes(hints[i])) {
        score += 18 - i * 0.5;
      }
    }
    return { voice, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.voice || null;
}

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [mouthEnergy, setMouthEnergy] = useState(0);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const rafRef = useRef<number | null>(null);
  const pulseTargetRef = useRef(0);
  const speakingRef = useRef(false);
  const resolveRef = useRef<(() => void) | null>(null);

  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!isSupported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) setVoices(list);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [isSupported]);

  // Smooth lip-sync animation loop while speaking
  useEffect(() => {
    if (!isSpeaking) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setMouthEnergy(0);
      return;
    }

    let t = 0;
    const tick = () => {
      t += 0.16;
      // Blend word boundary pulses with natural syllable cadence
      const cadence = 0.38 + 0.35 * Math.sin(t * 2.1) + 0.22 * Math.sin(t * 3.7);
      const boundaryBoost = pulseTargetRef.current;
      pulseTargetRef.current = Math.max(0, pulseTargetRef.current * 0.88);
      const next = Math.max(0.08, Math.min(1, cadence * 0.65 + boundaryBoost * 0.45));
      setMouthEnergy(next);
      if (speakingRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isSpeaking]);

  const stop = useCallback(() => {
    speakingRef.current = false;
    setIsSpeaking(false);
    setMouthEnergy(0);
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    if (resolveRef.current) {
      resolveRef.current();
      resolveRef.current = null;
    }
  }, [isSupported]);

  const speak = useCallback(
    (text: string, language: PreferredLanguage, persona: InterviewerPersona): Promise<void> => {
      return new Promise((resolve) => {
        if (!text.trim()) {
          resolve();
          return;
        }

        if (!isSupported) {
          // Simulate natural speaking duration if TTS is unsupported
          speakingRef.current = true;
          setIsSpeaking(true);
          const ms = Math.min(7000, Math.max(1800, text.split(' ').length * 260));
          setTimeout(() => {
            speakingRef.current = false;
            setIsSpeaking(false);
            resolve();
          }, ms);
          return;
        }

        window.speechSynthesis.cancel();
        resolveRef.current = resolve;

        const utterance = new SpeechSynthesisUtterance(text);
        const currentVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
        const chosen = pickBestVoice(currentVoices, language, persona);
        if (chosen) {
          utterance.voice = chosen;
          utterance.lang = chosen.lang;
        } else {
          utterance.lang = language === 'Hindi' ? 'hi-IN' : 'en-US';
        }

        utterance.rate = speechRate;
        utterance.pitch = persona === 'Maya' ? 1.04 : 0.96;

        utterance.onstart = () => {
          speakingRef.current = true;
          setIsSpeaking(true);
        };

        utterance.onboundary = () => {
          pulseTargetRef.current = 0.92;
        };

        const finish = () => {
          speakingRef.current = false;
          setIsSpeaking(false);
          setMouthEnergy(0);
          if (resolveRef.current) {
            resolveRef.current();
            resolveRef.current = null;
          }
        };

        utterance.onend = finish;
        utterance.onerror = finish;

        // Safety fallback in case browser speechSynthesis stalls without firing onend
        const safetyMs = Math.max(8000, text.length * 110);
        const safetyTimer = setTimeout(() => {
          if (speakingRef.current) finish();
        }, safetyMs);

        utterance.onend = () => {
          clearTimeout(safetyTimer);
          finish();
        };
        utterance.onerror = () => {
          clearTimeout(safetyTimer);
          finish();
        };

        speakingRef.current = true;
        setIsSpeaking(true);
        window.speechSynthesis.speak(utterance);
      });
    },
    [isSupported, speechRate, voices]
  );

  useEffect(() => {
    return () => {
      if (isSupported) window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  return {
    isSupported,
    isSpeaking,
    mouthEnergy,
    speechRate,
    setSpeechRate,
    speak,
    stop,
  };
}
