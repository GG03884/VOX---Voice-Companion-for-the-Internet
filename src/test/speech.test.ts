import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SpeechRecognitionService } from '../services/speechRecognition';
import { SpeechSynthesisService } from '../services/speechSynthesis';

describe('Speech Services (STT & TTS)', () => {
  describe('SpeechRecognitionService', () => {
    let stt: SpeechRecognitionService;

    beforeEach(() => {
      stt = new SpeechRecognitionService();
    });

    it('reports isSupported cleanly based on window presence', () => {
      expect(typeof stt.isSupported()).toBe('boolean');
    });

    it('handles start gracefully when API is unsupported with honest error', () => {
      vi.spyOn(stt, 'isSupported').mockReturnValue(false);
      const onError = vi.fn();
      const onTranscript = vi.fn();
      const onState = vi.fn();

      stt.start(onTranscript, onError, onState);
      expect(onError).toHaveBeenCalledWith(expect.stringContaining('not supported in this browser'));
      expect(stt.getIsListening()).toBe(false);
    });
  });

  describe('SpeechSynthesisService', () => {
    let tts: SpeechSynthesisService;

    beforeEach(() => {
      tts = new SpeechSynthesisService();
    });

    it('reports isSupported based on window.speechSynthesis', () => {
      expect(typeof tts.isSupported()).toBe('boolean');
    });

    it('handles stop cleanly without throwing errors', () => {
      expect(() => tts.stop()).not.toThrow();
      expect(tts.getStatus()).toBe('idle');
    });
  });

  describe('SpeechSynthesisService speaking state (Stop button visibility)', () => {
    type FakeUtterance = { text: string; onstart?: () => void; onend?: () => void; onerror?: (e: unknown) => void };
    let queue: FakeUtterance[];
    const originalSynth = (window as unknown as { speechSynthesis?: unknown }).speechSynthesis;
    const originalUtterance = (globalThis as unknown as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;

    beforeEach(() => {
      queue = [];
      // Fake browser TTS: cancel() fires onerror('interrupted') on queued utterances, like Chrome
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          getVoices: () => [],
          onvoiceschanged: null,
          speak: (u: FakeUtterance) => { queue.push(u); u.onstart?.(); },
          cancel: () => { const q = queue; queue = []; q.forEach((u) => u.onerror?.({ error: 'interrupted' })); },
          pause: vi.fn(),
          resume: vi.fn(),
        },
      });
      (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance =
        function (this: FakeUtterance, text: string) { this.text = text; } as unknown;
    });

    afterEach(() => {
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: originalSynth });
      (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = originalUtterance;
    });

    it('does not report idle when starting new speech (keeps Stop controls visible)', () => {
      const tts = new SpeechSynthesisService();
      const statuses: string[] = [];
      tts.speak('First answer', {}, (s) => statuses.push(s));
      tts.speak('Second answer', {}, (s) => statuses.push(s));

      expect(statuses[statuses.length - 1]).toBe('speaking');
      expect(statuses).not.toContain('idle');
      expect(tts.getStatus()).toBe('speaking');
    });

    it('reports idle when the user presses Stop', () => {
      const tts = new SpeechSynthesisService();
      const statuses: string[] = [];
      tts.speak('An answer', {}, (s) => statuses.push(s));
      tts.stop();

      expect(statuses[statuses.length - 1]).toBe('idle');
      expect(tts.getStatus()).toBe('idle');
    });
  });
});
