// Voice feature utility functions

class VoiceUtils {
  constructor() {
    this.synthesis = null;
    this.recognition = null;
    this.isSupported = {
      speechRecognition: false,
      speechSynthesis: false
    };
    
    this.initializeVoiceSupport();
  }

  initializeVoiceSupport() {
    // Check for speech recognition support
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      this.isSupported.speechRecognition = true;
    }
    
    // Check for speech synthesis support
    if ('speechSynthesis' in window) {
      this.isSupported.speechSynthesis = true;
      this.synthesis = window.speechSynthesis;
    }
  }

  createSpeechRecognition(lang = 'zh-CN') {
    if (!this.isSupported.speechRecognition) {
      throw new Error('Speech recognition is not supported in this browser');
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = lang;

    return recognition;
  }

  speak(text, lang = 'zh-CN', rate = 1.0, pitch = 1.0, volume = 1.0) {
    if (!this.isSupported.speechSynthesis) {
      console.warn('Speech synthesis is not supported in this browser');
      return Promise.reject(new Error('Speech synthesis not supported'));
    }

    return new Promise((resolve, reject) => {
      // Cancel any ongoing speech
      if (this.synthesis.speaking) {
        this.synthesis.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = rate;
      utterance.pitch = pitch;
      utterance.volume = volume;

      utterance.onend = () => resolve();
      utterance.onerror = (event) => reject(new Error(`Speech synthesis error: ${event.error}`));

      this.synthesis.speak(utterance);
    });
  }

  cleanTextForSpeech(text) {
    // Remove HTML tags and emojis for better speech synthesis
    return text
      .toString()
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}]/gu, '') // Remove emojis
      .trim();
  }

  async speakTextIfPossible(text, maxLength = 500) {
    if (!this.isSupported.speechSynthesis) {
      return false;
    }

    const cleanText = this.cleanTextForSpeech(text);
    
    if (cleanText && cleanText.length <= maxLength) {
      try {
        await this.speak(cleanText);
        return true;
      } catch (error) {
        console.error('Error during speech synthesis:', error);
        return false;
      }
    }
    
    return false;
  }
}

export default VoiceUtils;