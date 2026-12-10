import { useCallback, useEffect, useRef, useState } from 'react';
import { PreferredLanguage } from '../types/interview';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function useSpeechRecognition(language: PreferredLanguage) {
  const [isListening, setIsListening] = useState(false);
  const [finalText, setFinalText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wantListeningRef = useRef(false);
  const isSupported = Boolean(getSpeechRecognitionCtor());

  const stopListening = useCallback(() => {
    wantListeningRef.current = false;
    setIsListening(false);
    setInterimText('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    }
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError('Live voice recognition is not supported in this browser. You can type your answer below.');
      return;
    }

    setError(null);
    wantListeningRef.current = true;

    if (!recognitionRef.current) {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let newFinals = '';
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const chunk = result[0]?.transcript || '';
          if (result.isFinal) {
            newFinals += chunk + ' ';
          } else {
            interim += chunk;
          }
        }
        if (newFinals.trim()) {
          setFinalText((prev) => `${prev} ${newFinals}`.replace(/\s+/g, ' ').trim());
        }
        setInterimText(interim.trim());
      };

      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          wantListeningRef.current = false;
          setIsListening(false);
          setError('Microphone permission is blocked. Please allow mic access or type your answer.');
        } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
          setError(`Speech recognition notice: ${ev.error}`);
        }
      };

      rec.onend = () => {
        setInterimText('');
        if (wantListeningRef.current) {
          try {
            rec.start();
          } catch {
            setIsListening(false);
          }
        } else {
          setIsListening(false);
        }
      };

      recognitionRef.current = rec;
    }

    recognitionRef.current.lang = language === 'Hindi' ? 'hi-IN' : 'en-IN';
    try {
      recognitionRef.current.start();
      setIsListening(true);
    } catch {
      // May already be running
      setIsListening(true);
    }
  }, [language]);

  const resetTranscript = useCallback(() => {
    setFinalText('');
    setInterimText('');
  }, []);

  useEffect(() => {
    return () => {
      wantListeningRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
    };
  }, []);

  const combinedTranscript = `${finalText} ${interimText}`.replace(/\s+/g, ' ').trim();

  return {
    isSupported,
    isListening,
    finalText,
    interimText,
    combinedTranscript,
    setFinalText,
    startListening,
    stopListening,
    resetTranscript,
    error,
  };
}
