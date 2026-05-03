import { useState, useRef, useCallback, forwardRef, useImperativeHandle, useEffect } from "react";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useApiConfig } from "@/lib/api-config";

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  onStateChange?: (isRecording: boolean) => void;
  className?: string;
  userRole?: string;
}

const VoiceInput = forwardRef<{ stopRecording: () => void }, VoiceInputProps>(({ onTranscript, onStateChange, className = "", userRole }, ref) => {
  const { apiBase } = useApiConfig();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    onStateChange?.(isRecording);
  }, [isRecording, onStateChange]);

  useImperativeHandle(ref, () => ({
    stopRecording
  }));

  const cleanup = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    chunksRef.current = [];
    setIsRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        setIsProcessing(true);
        try {
          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          const formData = new FormData();
          formData.append("audio", blob, "voice.webm");

          // NOTE: Endpoint inside gemini_routes.py under /gemini prefix
          const res = await fetch(`${apiBase}/gemini/transcribe`, {
            method: "POST",
            body: formData,
            credentials: "include",
          });

          if (!res.ok) {
            throw new Error("Transcription failed");
          }

          const data = await res.json();
          if (data.transcript) {
            onTranscript(data.transcript);
          }
        } catch (err) {
          toast({
            title: "Transcription error",
            description: String(err),
            variant: "destructive",
          });
        } finally {
          setIsProcessing(false);
          cleanup();
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch {
      toast({ title: "Microphone permission denied", variant: "destructive" });
      cleanup();
    }
  }, [apiBase, onTranscript, cleanup]);

  const stopRecording = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  const handleMicClick = useCallback(() => {
    if (isProcessing) return;
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [isRecording, isProcessing, startRecording, stopRecording]);

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {!isRecording && (
        <button
          type="button"
          onClick={handleMicClick}
          disabled={isProcessing}
          className={`relative w-7 h-7 flex items-center justify-center rounded-md transition-colors ${
            isProcessing
              ? "text-primary bg-primary/10 cursor-not-allowed opacity-50"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
          title={isProcessing ? "Processing..." : "Voice input"}
        >
          {isProcessing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Mic className="w-3.5 h-3.5" />
          )}
        </button>
      )}
      {isProcessing && (
        <span className="text-[10px] font-mono text-primary animate-pulse hidden sm:inline">
          Processing...
        </span>
      )}
    </div>
  );
});

export default VoiceInput;
