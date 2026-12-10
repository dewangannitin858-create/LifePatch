import { useCallback, useEffect, useRef, useState } from "react";

export function useVoiceControl({
  enabled,
  textToSpeak,
  onNext,
  onBack,
  onStartTimer,
  onPauseTimer,
}) {
  const [lastCommand, setLastCommand] = useState("");
  const [isListening, setIsListening] = useState(false);

  const hasRecognition =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const hasSynthesis =
    typeof window !== "undefined" && "speechSynthesis" in window;

  const callbacksRef = useRef({ onNext, onBack, onStartTimer, onPauseTimer });
  callbacksRef.current = { onNext, onBack, onStartTimer, onPauseTimer };

  const textRef = useRef(textToSpeak);
  textRef.current = textToSpeak;

  const isSpeakingRef = useRef(false);
  const recognitionRef = useRef(null);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const speak = useCallback(
    (text) => {
      if (!hasSynthesis || !text) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.02;
        utterance.pitch = 1.0;
        utterance.onstart = () => {
          isSpeakingRef.current = true;
        };
        utterance.onend = () => {
          isSpeakingRef.current = false;
        };
        utterance.onerror = () => {
          isSpeakingRef.current = false;
        };
        window.speechSynthesis.speak(utterance);
      } catch {
        isSpeakingRef.current = false;
      }
    },
    [hasSynthesis]
  );

  // Speak step text whenever voice mode turns on or the step text changes
  useEffect(() => {
    if (enabled && textToSpeak) {
      speak(textToSpeak);
    } else if (!enabled && hasSynthesis) {
      window.speechSynthesis.cancel();
      isSpeakingRef.current = false;
    }
  }, [enabled, textToSpeak, speak, hasSynthesis]);

  // Manage SpeechRecognition lifecycle
  useEffect(() => {
    if (!enabled || !hasRecognition) {
      setIsListening(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors
        }
        recognitionRef.current = null;
      }
      return undefined;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      if (isSpeakingRef.current) return;
      const lastResult = event.results[event.results.length - 1];
      if (!lastResult || !lastResult.isFinal) return;
      const transcript = lastResult[0].transcript.trim().toLowerCase();

      if (/\b(next|forward|done)\b/.test(transcript)) {
        setLastCommand("Next");
        callbacksRef.current.onNext?.();
      } else if (/\b(back|previous|prev)\b/.test(transcript)) {
        setLastCommand("Back");
        callbacksRef.current.onBack?.();
      } else if (/\b(repeat|again|read)\b/.test(transcript)) {
        setLastCommand("Repeat");
        speak(textRef.current);
      } else if (/\b(start timer|timer|start)\b/.test(transcript)) {
        setLastCommand("Start Timer");
        callbacksRef.current.onStartTimer?.();
      } else if (/\b(pause timer|stop timer|pause)\b/.test(transcript)) {
        setLastCommand("Pause Timer");
        callbacksRef.current.onPauseTimer?.();
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setIsListening(false);
        enabledRef.current = false;
      }
    };

    recognition.onend = () => {
      if (enabledRef.current) {
        try {
          recognition.start();
        } catch {
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }

    return () => {
      try {
        recognition.onend = null;
        recognition.stop();
      } catch {
        // Ignore cleanup errors
      }
      recognitionRef.current = null;
      setIsListening(false);
      if (hasSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [enabled, hasRecognition, hasSynthesis, speak]);

  const repeatNow = useCallback(() => {
    setLastCommand("Repeat");
    speak(textRef.current);
  }, [speak]);

  return {
    supported: hasRecognition || hasSynthesis,
    hasRecognition,
    hasSynthesis,
    isListening,
    lastCommand,
    repeatNow,
  };
}
