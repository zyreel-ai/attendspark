'use client';
import { toast } from 'sonner';

// =================================================================
// 1. Ultrasonic Transmitter (Teacher Device)
// =================================================================

export class UltrasonicTransmitter {
  private audioContext: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private isTransmitting = false;
  private transmitInterval: any = null;

  private async initializeAudioContext() {
    if (!this.audioContext || this.audioContext.state === 'closed') {
      try {
        this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      } catch (e) {
        console.error("Could not create AudioContext:", e);
        throw new Error("AudioContext is not supported on this browser.");
      }
    }
  }

  public async transmitSessionCode(sessionCode: string, bitDuration = 100): Promise<void> {
    if (!this.audioContext) {
      await this.initializeAudioContext();
    }
    if (!this.audioContext) return;

    // Stop any previous transmission
    if (this.oscillator) {
        this.oscillator.stop();
    }
    
    this.oscillator = this.audioContext.createOscillator();
    this.gainNode = this.audioContext.createGain();
    
    this.oscillator.type = 'sine';
    this.gainNode.gain.value = 0.25; // Safe volume level for ultrasonic transmission
    
    this.oscillator.connect(this.gainNode);
    this.gainNode.connect(this.audioContext.destination);

    let currentTime = this.audioContext.currentTime;

    // Transmit start tone (19kHz)
    this.oscillator.frequency.setValueAtTime(19000, currentTime);
    currentTime += bitDuration / 1000;

    // Transmit encoded session bits
    for (let i = 0; i < sessionCode.length; i++) {
      const bit = sessionCode[i];
      const frequency = bit === '1' ? 19500 : 18800; // 1 = 19.5kHz, 0 = 18.8kHz
      this.oscillator.frequency.setValueAtTime(frequency, currentTime);
      currentTime += bitDuration / 1000;
    }

    // Final stop tone (back to 19kHz)
    this.oscillator.frequency.setValueAtTime(19000, currentTime);
    currentTime += bitDuration / 1000;

    this.oscillator.start();
    this.oscillator.stop(currentTime);
  }

  public async startContinuousTransmission(sessionCode: string, interval = 2000): Promise<void> {
    await this.initializeAudioContext();
    if (this.isTransmitting) {
      this.stopTransmission();
    }
    this.isTransmitting = true;
    console.log(`Starting continuous transmission for code: ${sessionCode}`);
    
    const transmitLoop = async () => {
      try {
        await this.transmitSessionCode(sessionCode);
      } catch (error) {
        console.error('Transmission error in loop:', error);
      }
    };

    transmitLoop(); // Transmit immediately
    this.transmitInterval = setInterval(transmitLoop, interval);
  }

  public stopTransmission(): void {
    if (this.transmitInterval) {
      clearInterval(this.transmitInterval);
      this.transmitInterval = null;
    }
    if (this.oscillator) {
      try {
        this.oscillator.stop();
      } catch (e) {
        // Oscillator might already be stopped
      }
      this.oscillator = null;
    }
    if (this.audioContext && this.audioContext.state !== 'closed') {
        this.audioContext.close();
        this.audioContext = null;
    }
    this.isTransmitting = false;
    console.log("Ultrasonic transmission stopped.");
  }
}

// =================================================================
// 2. Ultrasonic Receiver (Student Device)
// =================================================================

type SessionCodeCallback = (sessionCode: string) => void;

export class UltrasonicReceiver {
  private isListening = false;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private dataArray: Uint8Array | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private onSessionCodeReceived: SessionCodeCallback;
  private animationFrameId: number | null = null;

  // Decoding state
  private lastBit = '';
  private bitStartTime = 0;
  private startToneDetected = false;
  private receivedBits: string[] = [];
  
  constructor(callback: SessionCodeCallback) {
    this.onSessionCodeReceived = callback;
  }

  public async startListening(): Promise<void> {
    if (this.isListening) return;

    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 4096; // Higher resolution for better frequency discrimination
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);

      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      this.source = this.audioContext.createMediaStreamSource(this.stream);
      this.source.connect(this.analyser);

      this.isListening = true;
      this.processAudio();
      toast.info("Proximity check active.", { description: "Listening for ultrasonic classroom signal..."});
    } catch (error) {
      console.error('Error starting ultrasonic receiver:', error);
      toast.error("Microphone access denied.", { description: "Ultrasonic features will be disabled."});
      throw error;
    }
  }

  private processAudio(): void {
    if (!this.isListening || !this.analyser || !this.dataArray) return;

    this.analyser.getByteFrequencyData(this.dataArray);
    const dominantFrequency = this.findDominantFrequency(18500, 19800);

    if (dominantFrequency) {
      this.processDetectedFrequency(dominantFrequency);
    }
    
    this.animationFrameId = requestAnimationFrame(() => this.processAudio());
  }

  private processDetectedFrequency(frequency: number): void {
    const tolerance = 150; // Hz

    if (!this.startToneDetected && this.isInRange(frequency, 19000, tolerance)) {
        this.startToneDetected = true;
        this.receivedBits = [];
        this.lastBit = '';
        this.bitStartTime = Date.now();
        return;
    }
    
    if (this.startToneDetected) {
        let currentBit = '';
        if (this.isInRange(frequency, 19500, tolerance)) {
            currentBit = '1';
        } else if (this.isInRange(frequency, 18800, tolerance)) {
            currentBit = '0';
        }

        if(currentBit && currentBit !== this.lastBit) {
            this.receivedBits.push(currentBit);
            this.lastBit = currentBit;
            this.bitStartTime = Date.now();
        }

        // Timeout logic: if no new bit for a while, reset
        if(Date.now() - this.bitStartTime > 500) {
            this.startToneDetected = false;
        }

        // Check if we have a full code (e.g., 6 digits for this example)
        if (this.receivedBits.length >= 6) {
            const sessionCode = this.receivedBits.join('');
            this.handleReceivedSessionCode(sessionCode);
            // Reset for the next code
            this.receivedBits = [];
            this.startToneDetected = false;
        }
    }
  }

  private handleReceivedSessionCode(sessionCode: string): void {
    if (this.validateSessionCode(sessionCode)) {
      this.onSessionCodeReceived(sessionCode);
      toast.success("Proximity signal received!", { description: `Token: ${sessionCode}` });
      // Optional: stop listening after one successful reception
      // this.stopListening(); 
    }
  }

  private validateSessionCode(code: string): boolean {
    return code.length === 6 && /^[01]+$/.test(code);
  }

  private isInRange(detectedFreq: number, targetFreq: number, tolerance: number): boolean {
    return Math.abs(detectedFreq - targetFreq) <= tolerance;
  }

  private findDominantFrequency(minFreq: number, maxFreq: number): number | null {
    if (!this.analyser || !this.dataArray || !this.audioContext) return null;

    let maxMagnitude = -1;
    let dominantIndex = -1;
    
    const minIndex = Math.round(minFreq * this.analyser.fftSize / this.audioContext.sampleRate);
    const maxIndex = Math.round(maxFreq * this.analyser.fftSize / this.audioContext.sampleRate);

    for (let i = minIndex; i <= maxIndex; i++) {
        if (this.dataArray[i] > maxMagnitude) {
            maxMagnitude = this.dataArray[i];
            dominantIndex = i;
        }
    }

    // Threshold to avoid picking up random noise
    if (maxMagnitude > 100) { 
        return dominantIndex * this.audioContext.sampleRate / this.analyser.fftSize;
    }

    return null;
  }

  public stopListening(): void {
    if (!this.isListening) return;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.stream?.getTracks().forEach((track) => track.stop());
    this.source?.disconnect();
    this.audioContext?.close();
    
    this.isListening = false;
    this.audioContext = null;
    this.analyser = null;
    this.source = null;
    this.stream = null;
    console.log("Ultrasonic receiver stopped.");
  }
}