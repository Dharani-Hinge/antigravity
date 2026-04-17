"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { startVoicePool, sendVoiceTurn, completeVoiceSession } from "@/actions/voice-interview";
import { 
  Mic, MicOff, Volume2, CheckCircle2, Loader2, 
  ChevronRight, Trophy, Lightbulb, MessageSquare, 
  RefreshCw, BarChart2 
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BarLoader } from "react-spinners";
import { formatDistanceToNow } from "date-fns";

// ─── Waveform Visualizer ──────────────────────────────────────────────────────
function WaveformVisualizer({ analyserRef, isRecording }) {
  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);

  useEffect(() => {
    if (!isRecording || !analyserRef.current || !canvasRef.current) return;
    const analyser = analyserRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animFrameRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = (canvas.width / bufferLength) * 2.5;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height;
        const alpha = 0.5 + (dataArray[i] / 255) * 0.5;
        ctx.fillStyle = `rgba(34, 197, 94, ${alpha})`;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        x += barWidth + 1;
      }
    };
    draw();
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [isRecording, analyserRef]);

  return (
    <canvas
      ref={canvasRef}
      width={280}
      height={60}
      className={`rounded-lg transition-opacity duration-300 ${isRecording ? "opacity-100" : "opacity-0"}`}
    />
  );
}

// ─── Score Result Card ────────────────────────────────────────────────────────
function VoiceScoreCard({ result, onStartNew }) {
  const score = result?.quizScore ?? 0;
  const scoreColor = score >= 75 ? "text-emerald-500" : score >= 50 ? "text-amber-500" : "text-red-500";
  const scoreBg = score >= 75 ? "bg-emerald-50 border-emerald-200" : score >= 50 ? "bg-amber-50 border-amber-200" : "bg-red-50 border-red-200";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-2xl mx-auto space-y-6"
    >
      <div className={`rounded-2xl border-2 p-8 text-center ${scoreBg}`}>
        <CheckCircle2 className={`h-12 w-12 mx-auto mb-3 ${scoreColor}`} />
        <h2 className="text-2xl font-bold text-slate-800 mb-1">Interview Complete!</h2>
        <p className="text-slate-500 text-sm mb-4">Voice Interview Session</p>
        <div className={`text-6xl font-black ${scoreColor}`}>{Math.round(score)}%</div>
        <p className="text-slate-500 text-sm mt-1">Overall Score</p>
      </div>

      {result?.strengths?.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" /> Strengths Observed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {result.strengths.map((s, i) => (
                <Badge key={i} variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                  {s}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {result?.improvementTip && (
        <Card className="border-blue-200 bg-blue-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 text-blue-700">
              <Lightbulb className="h-4 w-4" /> Improvement Tip
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-700">{result.improvementTip}</p>
          </CardContent>
        </Card>
      )}

      <Button onClick={onStartNew} className="w-full gap-2" size="lg">
        <RefreshCw className="h-4 w-4" /> Start New Session
      </Button>
    </motion.div>
  );
}

// ─── Main Session Component ───────────────────────────────────────────────────
export default function VoiceSession() {
  const [sessionState, setSessionState] = useState("idle"); // idle | loading | ready | recording | processing | speaking | complete | error
  const [questions, setQuestions] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [qaPairs, setQaPairs] = useState([]);
  const [result, setResult] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const analyserRef = useRef(null);
  const audioContextRef = useRef(null);
  const synthRef = useRef(typeof window !== "undefined" ? window.speechSynthesis : null);

  // ── Speech Synthesis (TTS) ──────────────────────────────────────────────────
  const speak = useCallback((text, onEnd) => {
    if (!synthRef.current) {
      onEnd?.();
      return;
    }
    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    // Prefer a natural-sounding English voice if available
    const voices = synthRef.current.getVoices();
    const preferred = voices.find(v => v.lang.startsWith("en") && (v.name.includes("Neural") || v.name.includes("Google") || v.name.includes("Samantha")));
    if (preferred) utterance.voice = preferred;

    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    synthRef.current.speak(utterance);
  }, []);

  // ── Start Session ───────────────────────────────────────────────────────────
  const handleStart = async () => {
    setSessionState("loading");
    setStatusMsg("Preparing your personalized questions…");
    try {
      const data = await startVoicePool();
      if (!data?.questions?.length) throw new Error("No questions returned");
      setQuestions(data.questions);
      setCurrentQ(0);
      setQaPairs([]);
      setResult(null);
      setSessionState("ready");
      // Speak intro then first question
      setStatusMsg("Get ready — the interview is starting…");
      speak("Hello! Welcome to your voice interview. I will ask you 10 questions. Please answer verbally after each question. Let's begin.", () => {
        setSessionState("speaking");
        setStatusMsg("Listening for question 1…");
        askQuestion(data.questions, 0);
      });
    } catch (err) {
      console.error(err);
      toast.error("Failed to start voice interview. Please try again.");
      setSessionState("error");
    }
  };

  // ── Ask a Question via TTS ──────────────────────────────────────────────────
  const askQuestion = useCallback((qs, idx) => {
    const q = qs[idx];
    setCurrentQ(idx);
    setSessionState("speaking");
    setStatusMsg(`Speaking question ${idx + 1} of ${qs.length}…`);
    speak(`Question ${idx + 1}: ${q}`, () => {
      setSessionState("ready");
      setStatusMsg("Tap the microphone to answer");
    });
  }, [speak]);

  // ── Start Recording ─────────────────────────────────────────────────────────
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Setup waveform analyser
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        audioContextRef.current?.close();
        await processAudioChunks(audioChunksRef.current);
      };
      recorder.start(250); // Collect chunks every 250ms
      mediaRecorderRef.current = recorder;
      setSessionState("recording");
      setStatusMsg("Recording… speak your answer, then click stop");
    } catch (err) {
      console.error("Mic access error:", err);
      toast.error("Microphone access denied. Please allow mic access and try again.");
    }
  };

  // ── Stop Recording ──────────────────────────────────────────────────────────
  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
      setSessionState("processing");
      setStatusMsg("Processing your answer…");
    }
  };

  // ── Convert audio blob → base64 text, send to backend ──────────────────────
  const processAudioChunks = async (chunks) => {
    try {
      const blob = new Blob(chunks, { type: "audio/webm" });

      // Convert blob to base64 string for JSON transport
      const base64Audio = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          // Strip the Data URL prefix "data:audio/webm;base64,"
          const base64 = reader.result.split(",")[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      const currentQuestion = questions[currentQ];
      const response = await sendVoiceTurn({
        question: currentQuestion,
        audio_base64: base64Audio,
        transcript: "", // Backend will transcribe from audio
        turn_index: currentQ,
        total_turns: questions.length,
      });

      if (!response) throw new Error("No response from server");

      const transcript = response.transcript || "";
      const responseText = response.response_text || "Thank you for your answer.";
      const isLast = response.is_last;

      // Record this Q&A pair
      const updatedPairs = [
        ...qaPairs,
        {
          question: currentQuestion,
          transcript,
          ai_response: responseText,
        },
      ];
      setQaPairs(updatedPairs);

      // AI speaks response
      setSessionState("speaking");
      setStatusMsg("AI is responding…");
      speak(responseText, async () => {
        if (isLast || currentQ + 1 >= questions.length) {
          // Session complete — score & save
          await finishSession(updatedPairs);
        } else {
          // Move to next question
          const nextIdx = currentQ + 1;
          askQuestion(questions, nextIdx);
        }
      });
    } catch (err) {
      console.error("Process audio error:", err);
      toast.error("Failed to process your answer. Moving to next question.");
      // Skip this question and move on
      if (currentQ + 1 < questions.length) {
        const nextIdx = currentQ + 1;
        const updatedPairs = [...qaPairs, { question: questions[currentQ], transcript: "", ai_response: "" }];
        setQaPairs(updatedPairs);
        askQuestion(questions, nextIdx);
      } else {
        await finishSession(qaPairs);
      }
    }
  };

  // ── Finish & Save Session ───────────────────────────────────────────────────
  const finishSession = async (finalPairs) => {
    setSessionState("processing");
    setStatusMsg("Calculating your score…");
    try {
      const saved = await completeVoiceSession({ qa_pairs: finalPairs });
      setResult(saved);
      setSessionState("complete");
      speak(`Your interview is complete. You scored ${Math.round(saved?.quizScore || 0)} percent. Well done!`);
    } catch (err) {
      console.error("Save session error:", err);
      toast.error("Failed to save results. Please try again.");
      setSessionState("error");
    }
  };

  const resetSession = () => {
    synthRef.current?.cancel();
    setSessionState("idle");
    setQuestions([]);
    setCurrentQ(0);
    setQaPairs([]);
    setResult(null);
    setStatusMsg("");
  };

  // ─── RENDER ─────────────────────────────────────────────────────────────────

  // Complete state
  if (sessionState === "complete" && result) {
    return <VoiceScoreCard result={result} onStartNew={resetSession} />;
  }

  // Idle / start screen
  if (sessionState === "idle") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto"
      >
        <Card className="border-0 shadow-xl ring-1 ring-border/50 bg-card/50 backdrop-blur-xl overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-purple-500 via-blue-500 to-cyan-500" />
          <CardHeader className="text-center pt-8 pb-4">
            <div className="mx-auto mb-4 p-5 rounded-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 w-fit border border-purple-500/20">
              <Mic className="h-10 w-10 text-purple-500" />
            </div>
            <CardTitle className="text-2xl font-bold">Voice Interview</CardTitle>
            <p className="text-muted-foreground mt-1">
              Practice real interview conversations with AI. Answer 10 spoken questions tailored to your profile.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 pb-8">
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { icon: MessageSquare, label: "10 Questions", sub: "Spoken aloud" },
                { icon: Volume2, label: "AI Responds", sub: "Cross-browser TTS" },
                { icon: BarChart2, label: "Scored & Saved", sub: "Shown on dashboard" },
              ].map(({ icon: Icon, label, sub }) => (
                <div key={label} className="p-3 rounded-xl bg-muted/50 border border-border/50">
                  <Icon className="h-5 w-5 mx-auto mb-1 text-primary" />
                  <p className="text-sm font-semibold">{label}</p>
                  <p className="text-xs text-muted-foreground">{sub}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground text-center">
              Microphone access required. Questions are tailored to your industry and experience level.
            </p>
            <Button onClick={handleStart} size="lg" className="w-full gap-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg shadow-purple-500/20">
              <Mic className="h-4 w-4" /> Start Voice Interview
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  // Loading / error screen
  if (sessionState === "loading" || sessionState === "error") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        {sessionState === "loading" ? (
          <>
            <BarLoader width="50%" color="hsl(var(--primary))" />
            <p className="text-muted-foreground animate-pulse">{statusMsg || "Loading…"}</p>
          </>
        ) : (
          <>
            <p className="text-red-500 font-medium">Something went wrong. Please try again.</p>
            <Button onClick={resetSession} variant="outline">Back to Start</Button>
          </>
        )}
      </div>
    );
  }

  // Active session screen (ready | recording | processing | speaking)
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Progress */}
      <div className="flex items-center gap-3">
        {questions.map((_, i) => (
          <div
            key={i}
            className={`flex-1 h-2 rounded-full transition-all duration-500 ${
              i < qaPairs.length
                ? "bg-emerald-500"
                : i === currentQ
                ? "bg-primary animate-pulse"
                : "bg-muted"
            }`}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground text-center">
        Question {currentQ + 1} of {questions.length}
      </p>

      {/* Question Card */}
      <Card className="border-0 shadow-xl ring-1 ring-border/50 bg-card/50 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="text-xs">Question {currentQ + 1}</Badge>
            {sessionState === "speaking" && (
              <Badge className="text-xs bg-blue-500/10 text-blue-500 border-blue-500/20 animate-pulse">
                <Volume2 className="h-3 w-3 mr-1" /> Speaking…
              </Badge>
            )}
            {sessionState === "recording" && (
              <Badge className="text-xs bg-red-500/10 text-red-500 border-red-500/20 animate-pulse">
                <Mic className="h-3 w-3 mr-1" /> Recording
              </Badge>
            )}
            {sessionState === "processing" && (
              <Badge className="text-xs bg-amber-500/10 text-amber-600 border-amber-500/20">
                <Loader2 className="h-3 w-3 mr-1 animate-spin" /> Processing
              </Badge>
            )}
          </div>
          <CardTitle className="text-xl font-semibold leading-relaxed">
            {questions[currentQ]}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Waveform */}
          <div className="flex justify-center">
            <WaveformVisualizer analyserRef={analyserRef} isRecording={sessionState === "recording"} />
          </div>

          {/* Status message */}
          <p className="text-center text-sm text-muted-foreground min-h-[20px]">{statusMsg}</p>

          {/* Mic Controls */}
          <div className="flex justify-center">
            {sessionState === "ready" && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={startRecording}
                className="flex flex-col items-center gap-2 p-6 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/30 hover:shadow-green-500/50 transition-shadow"
              >
                <Mic className="h-10 w-10" />
                <span className="text-xs font-medium">Tap to Speak</span>
              </motion.button>
            )}

            {sessionState === "recording" && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={stopRecording}
                className="flex flex-col items-center gap-2 p-6 rounded-full bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-lg shadow-red-500/30 animate-pulse"
              >
                <MicOff className="h-10 w-10" />
                <span className="text-xs font-medium">Tap to Stop</span>
              </motion.button>
            )}

            {(sessionState === "processing" || sessionState === "speaking") && (
              <div className="flex flex-col items-center gap-2 p-6 rounded-full bg-muted text-muted-foreground">
                <Loader2 className="h-10 w-10 animate-spin" />
                <span className="text-xs font-medium">Please wait…</span>
              </div>
            )}
          </div>

          {/* Past answers progress */}
          {qaPairs.length > 0 && (
            <div className="text-xs text-muted-foreground text-center">
              {qaPairs.length} answer{qaPairs.length > 1 ? "s" : ""} recorded
            </div>
          )}
        </CardContent>
      </Card>

      {/* Abort button */}
      <div className="text-center">
        <Button onClick={resetSession} variant="ghost" size="sm" className="text-muted-foreground">
          Cancel Session
        </Button>
      </div>
    </div>
  );
}
