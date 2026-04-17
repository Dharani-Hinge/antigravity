"use client";

import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { generateQuiz, saveQuizResult, generateAllQuizzes } from "@/actions/interview";
import useFetch from "@/app/hooks/use-fetch";
import { BarLoader } from "react-spinners";
import QuizResult from "./quiz-result";
import { AnimatePresence, motion } from "framer-motion";
import { Brain, Code, BookOpen, Users, ChevronRight, Zap, ShieldAlert, Progress } from "lucide-react";
import Link from "next/link";

const INTERVIEW_TYPES = [
  {
    id: "Technical",
    title: "Technical Interview",
    description: "Focus on core fundamentals, industry-specific knowledge, and system design.",
    icon: Brain,
    color: "bg-blue-500/10",
    iconColor: "text-blue-500",
  },
  {
    id: "Aptitude",
    title: "Aptitude Test",
    description: "Focus on logical reasoning, quantitative analysis, and mathematical problem-solving.",
    icon: BookOpen,
    color: "bg-purple-500/10",
    iconColor: "text-purple-500",
  },
];

export default function Quiz({ defaultType }) {
  const [selectedType, setSelectedType] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [textAnswer, setTextAnswer] = useState("");

  const [streak, setStreak] = useState(0);
  const [timeTaken, setTimeTaken] = useState(0); // In seconds
  const [planLimitReached, setPlanLimitReached] = useState(false);
  
  // Prevent the 404→start infinite loop: track if batch was already triggered
  const generationAttempted = useRef(false);

  const {
    fn: generateQuizFn, 
    data: quizData, 
    loading: generatingQuiz, 
    error: quizError, 
    setData: setQuizData
  } = useFetch(generateQuiz);

  const {
    fn: saveQuizResultFn, 
    data: resultData, 
    loading: savingResult, 
    setData: setResultData
  } = useFetch(saveQuizResult);

  const {
    fn: batchGenerateFn, 
    data: batchData, 
    loading: isBatching, 
    error: batchError
  } = useFetch(generateAllQuizzes);

  // Auto-start if defaultType is provided
  useEffect(() => {
    if (defaultType && !selectedType) {
      handleTypeSelect(defaultType);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultType]);

  // Trigger batch generation ONLY ONCE if pool is empty
  useEffect(() => {
    if (quizData === null && selectedType && !generatingQuiz && !isBatching && !generationAttempted.current) {
      generationAttempted.current = true;
      batchGenerateFn();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizData, selectedType]);

  // Once batching is successful, re-fetch the specific quiz
  useEffect(() => {
    if (batchData && selectedType) {
      generateQuizFn(selectedType);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchData]);

  useEffect(() => {
    if (quizError) {
      if (quizError.message?.includes("404") || quizError.message?.includes("not found")) {
        // Don't show error for 404 - pool not ready yet, batch generation is handling it
        console.log("[Quiz] Pool not ready yet, waiting for generation...");
      } else {
        toast.error(quizError.message || "Failed to load quiz");
      }
    }
  }, [quizError]);

  useEffect(() => {
    if (quizData) {
      setAnswers(new Array(quizData.length).fill(null));
      setResultData(null);
      setTextAnswer("");
    }
  }, [quizData, setResultData]);

  // Timer effect
  useEffect(() => {
    let interval;
    if (quizData && !resultData) {
      interval = setInterval(() => {
        setTimeTaken((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [quizData, resultData]);

  const handleAnswer = (answer) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestion] = answer;
    setAnswers(newAnswers);

    // Auto-advance for multiple choice questions (EXCEPT for the last question)
    if (quizData[currentQuestion].options && currentQuestion < quizData.length - 1) {
      setTimeout(() => {
        handleNext(newAnswers);
      }, 300); // Small delay for visual feedback
    }
  };

  const handleNext = (updatedAnswers = answers) => {
    // Check answer for streak update (moved from handleAnswer)
    if (updatedAnswers[currentQuestion] === quizData[currentQuestion].correctAnswer) {
      setStreak((prev) => prev + 1);
    } else {
      setStreak(0);
    }

    if (currentQuestion < quizData.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setTextAnswer("");
    } else {
      finishQuiz(updatedAnswers);
    }
  };

  const calculateScore = () => {
    let correct = 0;
    answers.forEach((answer, index) => {
      if (answer === quizData[index].correctAnswer) {
        correct++;
      }
    });
    return (correct / quizData.length) * 100;
  };

  const finishQuiz = async (finalAnswers = answers) => {
    const correctCount = finalAnswers.reduce((acc, ans, idx) => 
      ans === quizData[idx].correctAnswer ? acc + 1 : acc, 0
    );
    const score = (correctCount / quizData.length) * 100;
    
    // Enrich quiz data with user answers and correctness for persistence
    const enrichedQuizData = quizData.map((q, index) => ({
      ...q,
      userAnswer: finalAnswers[index],
      isCorrect: finalAnswers[index] === q.correctAnswer,
      answer: q.correctAnswer // Ensure consistently named for the results view
    }));

    try {
      const result = await saveQuizResultFn(enrichedQuizData, finalAnswers, score, selectedType);
      if (result) {
        setResultData(result);
      }
      toast.success("Quiz completed!");
    } catch (error) {
      toast.error(error.message || "Failed to save quiz results");
    }
  };

  const startNewQuiz = () => {
    setCurrentQuestion(0);
    setAnswers([]);
    setStreak(0);
    setTimeTaken(0);
    setSelectedType(null);
    setResultData(null);
    setQuizData(null);
  };

  const handleTypeSelect = async (type) => {
    setSelectedType(type);
    generateQuizFn(type);
  };

  if (generatingQuiz || isBatching) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <BarLoader className="mt-4" width={"50%"} color="gray" />
        <p className="text-muted-foreground animate-pulse">
          {isBatching 
            ? "AI is preparing your assessments (Technical, Aptitude)..." 
            : "Loading your questions..."}
        </p>
      </div>
    );
  }

  if (resultData) {
    return (
      <div className="mx-2">
        <QuizResult result={resultData} onStartNew={startNewQuiz} />
      </div>
    );
  }

  if (!quizData || !Array.isArray(quizData) || quizData.length === 0) {
    // If we are actively loading
    if (generatingQuiz || isBatching) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
          <BarLoader className="mt-4" width={"50%"} color="gray" />
          <p className="text-muted-foreground animate-pulse">
            {isBatching ? "AI is preparing your questons..." : `Preparing your ${selectedType || defaultType} questions...`}
          </p>
        </div>
      );
    }

    // If loading finished but data is empty, it's an error state
    if ((selectedType || defaultType) && !generatingQuiz && !isBatching) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4 text-center">
          <div className="p-4 rounded-full bg-red-500/10">
            <ShieldAlert className="h-10 w-10 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold">Generation Failed</h2>
          <p className="text-muted-foreground max-w-sm">
            We couldn't generate questions for this assessment right now. This can happen due to API limits or network issues.
          </p>
          <div className="flex gap-4 pt-4">
            <Button onClick={startNewQuiz} variant="outline">Choose Another</Button>
            <Button onClick={() => handleTypeSelect(selectedType || defaultType)}>Retry Generate</Button>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full max-w-4xl mx-auto space-y-8 px-4">
        {/* ... existing selection UI ... */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold gradient-title">Select Interview Type</h1>
          <p className="text-muted-foreground text-lg">
            Choose the focus of your assessment to generate targeted practice questions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {INTERVIEW_TYPES.map((type) => (
            <motion.button
              key={type.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleTypeSelect(type.id)}
              className="group relative flex flex-col p-6 rounded-2xl border bg-card/50 backdrop-blur-sm hover:border-primary/50 hover:bg-muted/50 transition-all text-left space-y-4 shadow-sm"
            >
              <div className={`p-4 rounded-xl w-fit ${type.color}`}>
                <type.icon className={`h-8 w-8 ${type.iconColor}`} />
              </div>
              
              <div className="space-y-2">
                <h3 className="text-xl font-bold group-hover:text-primary transition-colors">
                  {type.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {type.description}
                </p>
              </div>

              <div className="flex items-center text-primary font-medium text-sm pt-4">
                Start Assessment <ChevronRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </motion.button>
          ))}
        </div>

        <Card className="bg-muted/30 border-dashed">
          <CardContent className="py-6">
            <p className="text-center text-sm text-muted-foreground">
              Note: Each assessment contains 10 scenario-based questions tailored to your profile.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const question = quizData[currentQuestion];

  if (!question) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Question not found. Please try restarting the quiz.</p>
        <Button onClick={startNewQuiz} className="mt-4">Back to Selection</Button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 px-4">
      {/* Stats Header */}
      <div className="flex items-center justify-between bg-muted/50 p-4 rounded-xl border border-border/50 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Question</span>
            <span className="font-bold text-xl">{currentQuestion + 1}<span className="text-muted-foreground text-sm">/{quizData.length}</span></span>
          </div>
          <div className="h-8 w-px bg-border" />
          <div className="flex flex-col">
             <span className="text-xs text-muted-foreground uppercase tracking-wider">Streak</span>
             <span className="font-bold text-xl flex items-center gap-1">{streak} <span className="text-orange-500">🔥</span></span>
          </div>
        </div>
        
        <div className="flex flex-col items-end">
           <span className="text-xs text-muted-foreground uppercase tracking-wider">Time</span>
           <span className="font-mono font-bold text-xl">
             {Math.floor(timeTaken / 60)}:{String(timeTaken % 60).padStart(2, '0')}
           </span>
        </div>
      </div>

      {/* Question Card */}
      <Card className="border-0 shadow-xl ring-1 ring-border/50 bg-card/50 backdrop-blur-xl">
        <CardHeader>
           <div className="w-full bg-muted/50 h-2 rounded-full overflow-hidden mb-4">
             <motion.div 
               className="h-full bg-primary"
               initial={{ width: 0 }}
               animate={{ width: `${((currentQuestion + 1) / quizData.length) * 100}%` }}
               transition={{ duration: 0.5 }}
             />
           </div>
          <CardTitle className="text-2xl font-bold leading-relaxed">
            {question.question}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {question.options && question.options.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {question.options.map((option, index) => {
                const isSelected = answers[currentQuestion] === option;
                return (
                  <motion.button
                    key={index}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleAnswer(option)}
                    className={`
                      p-6 rounded-xl text-left transition-all duration-200 border-2
                      ${isSelected 
                        ? "border-primary bg-primary/10 shadow-lg ring-2 ring-primary/20" 
                        : "border-border hover:border-primary/50 hover:bg-muted/50"
                      }
                    `}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`
                        flex items-center justify-center w-8 h-8 rounded-full border-2 font-bold shrink-0
                        ${isSelected ? "border-primary text-primary bg-background" : "border-muted-foreground/30 text-muted-foreground"}
                      `}>
                        {index + 1}
                      </div>
                      <span className={`font-medium text-base break-words w-full ${isSelected ? "text-primary" : "text-foreground"}`}>
                        {option}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
               <Textarea 
                placeholder="Type your response here..."
                value={textAnswer}
                onChange={(e) => {
                  setTextAnswer(e.target.value);
                  handleAnswer(e.target.value);
                }}
                className="min-h-[200px] text-lg p-6 bg-muted/20 border-border focus:border-primary transition-all resize-none"
               />
               <p className="text-sm text-muted-foreground">
                 Professional Tip: Aim for a detailed response using the STAR method (Situation, Task, Action, Result) where applicable.
               </p>
            </div>
          )}
        </CardContent>

        {/* Action Footer - Only show for last question or if text answer */}
        {(currentQuestion === quizData.length - 1 || !question.options) && (
          <CardFooter className="flex justify-between pt-6 border-t border-border/50">
            <Button
              onClick={() => finishQuiz()}
              disabled={!answers[currentQuestion] || savingResult}
              className="ml-auto gap-2 px-8 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
              size="lg"
            >
              Finish Quiz
            </Button>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}