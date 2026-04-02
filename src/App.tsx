import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  ArrowRight, 
  ArrowLeft, 
  Home, 
  Menu, 
  Save, 
  User, 
  Briefcase, 
  Users, 
  Info,
  ChevronRight,
  Sparkles,
  History,
  Trash2,
  Check
} from 'lucide-react';
import { questions, personalityDetails } from './data/mbtiData';
import { MBTIType, PersonalityDetail } from './types';

// --- Components ---

const ProgressBar = ({ current, total }: { current: number; total: number }) => {
  const progress = (current / total) * 100;
  return (
    <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden mb-8">
      <motion.div 
        className="bg-emerald-500 h-full"
        initial={{ width: 0 }}
        animate={{ width: `${progress}%` }}
        transition={{ duration: 0.5 }}
      />
    </div>
  );
};

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className = '',
  disabled = false
}: { 
  children: React.ReactNode; 
  onClick?: () => void; 
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  className?: string;
  disabled?: boolean;
}) => {
  const baseStyles = "px-6 py-3 rounded-2xl font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-md hover:shadow-lg",
    secondary: "bg-amber-100 text-amber-900 hover:bg-amber-200",
    outline: "border-2 border-stone-200 text-stone-600 hover:border-emerald-500 hover:text-emerald-600",
    ghost: "text-stone-500 hover:bg-stone-100"
  };

  return (
    <button 
      onClick={onClick} 
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

// --- Main App ---

export default function App() {
  const [view, setView] = useState<'home' | 'test' | 'result' | 'list' | 'questions' | 'history'>('home');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, 'A' | 'B'>>({});
  const [result, setResult] = useState<PersonalityDetail | null>(null);
  const [isReferenceMode, setIsReferenceMode] = useState(false);
  const [history, setHistory] = useState<{ id: string; type: MBTIType; date: string }[]>([]);
  const [previousView, setPreviousView] = useState<'home' | 'test' | 'result' | 'list' | 'questions' | 'history'>('home');

  // Load progress and history on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('mbti_history');
    if (savedHistory) setHistory(JSON.parse(savedHistory));

    const savedProgress = localStorage.getItem('mbti_progress');
    if (savedProgress) {
      const { answers: savedAnswers, index: savedIndex } = JSON.parse(savedProgress);
      setAnswers(savedAnswers);
      setCurrentQuestionIndex(savedIndex);
    }
  }, []);

  // Save progress whenever answers or index changes
  useEffect(() => {
    if (Object.keys(answers).length > 0 || currentQuestionIndex > 0) {
      localStorage.setItem('mbti_progress', JSON.stringify({ answers, index: currentQuestionIndex }));
    }
  }, [answers, currentQuestionIndex]);

  const navigateTo = (newView: 'home' | 'test' | 'result' | 'list' | 'questions' | 'history') => {
    setPreviousView(view);
    setView(newView);
  };

  const startTest = () => {
    // Check if there's existing progress
    const savedProgress = localStorage.getItem('mbti_progress');
    if (savedProgress && Object.keys(answers).length > 0) {
      navigateTo('test');
    } else {
      setCurrentQuestionIndex(0);
      setAnswers({});
      navigateTo('test');
    }
  };

  const resetTest = () => {
    localStorage.removeItem('mbti_progress');
    setCurrentQuestionIndex(0);
    setAnswers({});
    navigateTo('test');
  };

  const QUESTIONS_PER_PAGE = 10;
  const pageStart = Math.floor(currentQuestionIndex / QUESTIONS_PER_PAGE) * QUESTIONS_PER_PAGE;
  const pageQuestions = questions.slice(pageStart, pageStart + QUESTIONS_PER_PAGE);

  const handleAnswerSelection = (questionId: number, value: 'A' | 'B') => {
    const newAnswers = { ...answers, [questionId]: value };
    setAnswers(newAnswers);

    if (currentQuestionIndex < questions.length - 1) {
      // Auto move to next question after a short delay
      setTimeout(() => {
        const nextIndex = currentQuestionIndex + 1;
        
        // If the next question is on the same page, scroll to it
        const isNextOnSamePage = Math.floor(nextIndex / QUESTIONS_PER_PAGE) === Math.floor(currentQuestionIndex / QUESTIONS_PER_PAGE);
        
        setCurrentQuestionIndex(nextIndex);

        if (isNextOnSamePage) {
          const nextElement = document.getElementById(`question-${nextIndex + 1}`);
          if (nextElement) {
            nextElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        } else {
          // If it's a new page, scroll to top
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 400);
    } else {
      // All questions done
      setTimeout(() => {
        calculateResult(newAnswers);
      }, 600);
    }
  };

  const goToNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      calculateResult();
    }
  };

  const calculateResult = (finalAnswers = answers) => {
    const scores = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
    
    Object.entries(finalAnswers).forEach(([id, val]) => {
      const q = questions.find(q => q.id === parseInt(id));
      if (q) {
        const option = q.options.find(o => o.value === val);
        if (option) {
          // @ts-ignore
          scores[option.score]++;
        }
      }
    });

    const type = [
      scores.E >= scores.I ? 'E' : 'I',
      scores.S >= scores.N ? 'S' : 'N',
      scores.T >= scores.F ? 'T' : 'F',
      scores.J >= scores.P ? 'J' : 'P'
    ].join('') as MBTIType;

    setResult(personalityDetails[type]);
    setIsReferenceMode(false);
    localStorage.removeItem('mbti_progress'); // Clear progress on completion
    navigateTo('result');
  };

  const saveResult = () => {
    if (!result) return;
    const newEntry = { 
      id: Date.now().toString(),
      type: result.type, 
      date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    const updatedHistory = [newEntry, ...history];
    setHistory(updatedHistory);
    localStorage.setItem('mbti_history', JSON.stringify(updatedHistory));
    alert('Test results saved!');
  };

  const deleteHistoryEntry = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedHistory = history.filter(h => h.id !== id);
    setHistory(updatedHistory);
    localStorage.setItem('mbti_history', JSON.stringify(updatedHistory));
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b border-stone-100 z-50">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-2 cursor-pointer group"
            onClick={() => navigateTo('home')}
          >
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white group-hover:rotate-12 transition-transform">
              <Sparkles size={18} />
            </div>
            <span className="font-bold text-lg tracking-tight">心靈指南針</span>
          </div>
          <div className="flex gap-4">
            {/* Home button removed per user request */}
          </div>
        </div>
      </nav>

      <main className="pt-24 pb-12 px-6 max-w-4xl mx-auto">
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <section className="text-center space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium">
                  <Heart size={14} /> 歡迎來到您的性格探索之旅
                </div>
                <h1 className="text-5xl font-bold text-stone-900 leading-tight">
                  遇見更真實的自己，<br />
                  開啟一場溫暖的自我探索。
                </h1>
                <div className="max-w-2xl mx-auto text-left bg-white p-8 rounded-3xl border border-stone-100 shadow-sm space-y-4">
                  <p className="text-lg text-stone-600 leading-relaxed">
                    您好，我是這個網站的創辦人。在忙碌的生活中，我們常常忘記停下來傾聽內心的聲音。
                  </p>
                  <p className="text-lg text-stone-600 leading-relaxed">
                    建立這個空間的初衷，是希望能透過 MBTI 性格分析，提供一個友善且專業的工具。這不只是一個測試，更是一場與心靈的對話。
                  </p>
                  <p className="text-lg text-stone-600 leading-relaxed font-medium text-emerald-700">
                    在這裡，您可以：
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-stone-500">
                    <li className="flex items-center gap-2"><Sparkles size={16} className="text-emerald-500" /> 發現隱藏的天賦與潛能</li>
                    <li className="flex items-center gap-2"><Users size={16} className="text-emerald-500" /> 優化人際溝通與互動</li>
                    <li className="flex items-center gap-2"><Briefcase size={16} className="text-emerald-500" /> 尋找最適合的職涯方向</li>
                    <li className="flex items-center gap-2"><Heart size={16} className="text-emerald-500" /> 建立和諧的家庭關係</li>
                  </ul>
                </div>
                <div className="flex flex-col items-center gap-4 pt-4">
                  <div className="flex justify-center gap-4">
                    <Button onClick={startTest} className="px-10 py-4 text-lg">
                      {Object.keys(answers).length > 0 ? '繼續測試' : '開始測試'} <ArrowRight size={20} />
                    </Button>
                    <Button variant="outline" onClick={() => navigateTo('list')} className="px-10 py-4 text-lg">
                      了解 16 型人格
                    </Button>
                  </div>
                  {Object.keys(answers).length > 0 && (
                    <button 
                      onClick={resetTest}
                      className="text-stone-400 text-sm hover:text-rose-500 transition-colors underline underline-offset-4"
                    >
                      清除進度並重新開始
                    </button>
                  )}
                </div>
              </section>

              <section className="grid md:grid-cols-2 gap-8">
                <div className="p-8 bg-white rounded-3xl border border-stone-100 shadow-sm space-y-4">
                  <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600">
                    <Info size={24} />
                  </div>
                  <h3 className="text-xl font-bold">這個網站能做什麼？</h3>
                  <p className="text-stone-500 leading-relaxed">
                    我們提供專業的 93 題性格分析，幫助您釐清內心的偏好。
                    您將獲得關於職涯、人際關係、家庭生活等方面的全面建議。
                  </p>
                </div>
                <div className="p-8 bg-white rounded-3xl border border-stone-100 shadow-sm space-y-4">
                  <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
                    <History size={24} />
                  </div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold">您的探索紀錄</h3>
                    {history.length > 5 && (
                      <button 
                        onClick={() => navigateTo('history')}
                        className="text-emerald-600 text-sm font-medium hover:underline"
                      >
                        查看全部
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {history.length > 0 ? (
                      history.slice(0, 5).map((h, i) => (
                        <button 
                          key={h.id} 
                          onClick={() => {
                            setResult(personalityDetails[h.type]);
                            setIsReferenceMode(true);
                            navigateTo('result');
                          }}
                          className="w-full flex justify-between items-center text-sm py-2 px-3 rounded-xl hover:bg-emerald-50 transition-colors group"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-emerald-600">{h.type}</span>
                            <span className="text-stone-600">{personalityDetails[h.type]?.title.split(' - ')[0]}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-stone-400 text-[10px]">{h.date.split(' ')[0]}</span>
                            <ChevronRight size={14} className="text-stone-300 group-hover:text-emerald-500 transition-transform group-hover:translate-x-1" />
                          </div>
                        </button>
                      ))
                    ) : (
                      <p className="text-stone-400 text-sm italic p-4">目前還沒有測試紀錄。開始您的第一次探索吧！</p>
                    )}
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {view === 'test' && (
            <motion.div 
              key="test"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-3xl mx-auto"
            >
              <div className="mb-8 flex items-center justify-between">
                <span className="text-sm font-medium text-stone-400 uppercase tracking-widest">
                  測驗進度 {Object.keys(answers).length} / {questions.length}
                </span>
                <span className="text-sm font-medium text-emerald-600">
                  已完成 {Math.round((Object.keys(answers).length / questions.length) * 100)}%
                </span>
              </div>
              
              <ProgressBar current={Object.keys(answers).length} total={questions.length} />

              <div className="space-y-12 mt-12">
                {pageQuestions.map((question) => (
                  <motion.div 
                    key={question.id} 
                    id={`question-${question.id}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ 
                      opacity: currentQuestionIndex === question.id - 1 ? 1 : 0.4, 
                      y: 0,
                      scale: currentQuestionIndex === question.id - 1 ? 1 : 0.98
                    }}
                    className={`space-y-8 p-8 bg-white rounded-[40px] border transition-all duration-500 ${
                      currentQuestionIndex === question.id - 1 
                        ? 'border-emerald-200 shadow-lg' 
                        : 'border-stone-100 shadow-sm'
                    }`}
                  >
                    <div className="flex flex-col items-center text-center space-y-6">
                      <span className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl transition-colors ${
                        currentQuestionIndex === question.id - 1 ? 'bg-emerald-100 text-emerald-600' : 'bg-stone-100 text-stone-400'
                      }`}>
                        {question.id}
                      </span>
                      <h2 className={`text-2xl md:text-3xl font-bold leading-tight max-w-2xl transition-colors ${
                        currentQuestionIndex === question.id - 1 ? 'text-stone-900' : 'text-stone-400'
                      }`}>
                        {question.text}
                      </h2>
                    </div>

                    <div className="grid gap-4 max-w-xl mx-auto">
                      {question.options.map((option) => (
                        <button
                          key={option.value}
                          onClick={() => handleAnswerSelection(question.id, option.value as 'A' | 'B')}
                          className={`
                            p-6 text-left rounded-3xl border-2 transition-all group relative overflow-hidden
                            ${answers[question.id] === option.value 
                              ? 'border-emerald-500 bg-emerald-50 ring-4 ring-emerald-50' 
                              : 'border-stone-50 bg-stone-50/50 hover:border-emerald-200 hover:bg-white'}
                          `}
                        >
                          <div className="flex items-center justify-between relative z-10">
                            <span className={`text-lg font-medium ${answers[question.id] === option.value ? 'text-emerald-900' : 'text-stone-600'}`}>
                              {option.text}
                            </span>
                            {answers[question.id] === option.value && (
                              <div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center text-white">
                                <Check size={14} />
                              </div>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                ))}

                <div className="flex flex-col gap-8 pt-4">
                  <div className="flex justify-between items-center px-4">
                      <Button 
                        variant="ghost" 
                        onClick={() => {
                          const nextIndex = Math.max(0, currentQuestionIndex - 1);
                          const isPrevOnSamePage = Math.floor(nextIndex / QUESTIONS_PER_PAGE) === Math.floor(currentQuestionIndex / QUESTIONS_PER_PAGE);
                          setCurrentQuestionIndex(nextIndex);
                          if (isPrevOnSamePage) {
                            document.getElementById(`question-${nextIndex + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          } else {
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        disabled={currentQuestionIndex === 0}
                        className="rounded-2xl"
                      >
                        <ArrowLeft size={18} /> 上一題
                      </Button>
                      
                      <div className="text-stone-400 font-bold text-sm tracking-widest">
                        {currentQuestionIndex + 1} / {questions.length}
                      </div>
  
                      <Button 
                        variant="ghost" 
                        onClick={() => {
                          if (currentQuestionIndex < questions.length - 1) {
                            const nextIndex = currentQuestionIndex + 1;
                            const isNextOnSamePage = Math.floor(nextIndex / QUESTIONS_PER_PAGE) === Math.floor(currentQuestionIndex / QUESTIONS_PER_PAGE);
                            setCurrentQuestionIndex(nextIndex);
                            if (isNextOnSamePage) {
                              document.getElementById(`question-${nextIndex + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            } else {
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                          } else {
                            calculateResult();
                          }
                        }}
                        disabled={!answers[questions[currentQuestionIndex].id]}
                        className="rounded-2xl"
                      >
                        {currentQuestionIndex === questions.length - 1 ? '查看結果' : '下一題'} <ArrowRight size={18} />
                      </Button>
                    </div>
  
                    <div className="flex justify-center gap-4 border-t border-stone-100 pt-8">
                      <Button variant="ghost" onClick={() => navigateTo('questions')} className="text-sm rounded-2xl">
                        <Menu size={16} /> 題目目錄
                      </Button>
                    </div>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'questions' && (
            <motion.div 
              key="questions"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-8"
            >
              <div className="text-center space-y-4">
                <h1 className="text-4xl font-bold text-stone-900">題目目錄</h1>
                <p className="text-stone-500">您可以點擊題號快速跳轉</p>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {questions.map((q, idx) => (
                  <button
                    key={q.id}
                    onClick={() => {
                      setCurrentQuestionIndex(idx);
                      navigateTo('test');
                      setTimeout(() => {
                        document.getElementById(`question-${q.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }, 100);
                    }}
                    className={`
                      aspect-square rounded-xl flex items-center justify-center font-bold text-sm transition-all
                      ${idx === currentQuestionIndex 
                        ? 'bg-emerald-600 text-white ring-4 ring-emerald-100' 
                        : answers[q.id] 
                          ? 'bg-emerald-100 text-emerald-700' 
                          : 'bg-white border border-stone-200 text-stone-400 hover:border-emerald-300'}
                    `}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <div className="flex justify-center pt-8">
                <Button onClick={() => navigateTo('test')} variant="primary">
                  <ArrowLeft size={18} /> 返回測試
                </Button>
              </div>
            </motion.div>
          )}

          {view === 'result' && result && (
            <motion.div 
              key="result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              <div className="text-center space-y-4">
                <div className="inline-block p-4 bg-emerald-100 text-emerald-700 rounded-3xl font-black text-4xl mb-4">
                  {result.type}
                </div>
                <h1 className="text-4xl font-bold text-stone-900">{result.title}</h1>
                <p className="text-xl text-stone-500 leading-relaxed max-w-2xl mx-auto">
                  {result.description}
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="p-8 bg-white rounded-3xl border border-stone-100 shadow-sm space-y-4 md:col-span-2">
                  <div className="flex items-center gap-3 text-emerald-600 font-bold text-lg">
                    <Sparkles size={20} /> 您的核心優勢與能力
                  </div>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {result.strengths.map(s => (
                      <div key={s} className="flex items-center gap-2 p-3 bg-emerald-50 rounded-2xl text-emerald-700 font-medium">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                        {s}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-8 bg-white rounded-3xl border border-stone-100 shadow-sm space-y-4">
                  <div className="flex items-center gap-3 text-emerald-600 font-bold text-lg">
                    <Briefcase size={20} /> 適合的職業
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {result.careers.map(c => (
                      <span key={c} className="px-3 py-1 bg-stone-100 rounded-full text-sm text-stone-600">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-8 bg-white rounded-3xl border border-stone-100 shadow-sm space-y-4">
                  <div className="flex items-center gap-3 text-amber-600 font-bold text-lg">
                    <Users size={20} /> 人際關係建議
                  </div>
                  <p className="text-stone-600 text-sm leading-relaxed">
                    {result.interpersonalAdvice}
                  </p>
                </div>

                <div className="p-8 bg-white rounded-3xl border border-stone-100 shadow-sm space-y-4">
                  <div className="flex items-center gap-3 text-blue-600 font-bold text-lg">
                    <Briefcase size={20} /> 工作表現建議
                  </div>
                  <p className="text-stone-600 text-sm leading-relaxed">
                    {result.workAdvice}
                  </p>
                </div>

                <div className="p-8 bg-white rounded-3xl border border-stone-100 shadow-sm space-y-4">
                  <div className="flex items-center gap-3 text-rose-600 font-bold text-lg">
                    <Heart size={20} /> 家庭生活建議
                  </div>
                  <p className="text-stone-600 text-sm leading-relaxed">
                    {result.familyAdvice}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center gap-6 pt-8">
                {!isReferenceMode ? (
                  <div className="text-center space-y-2">
                    <p className="text-stone-500 font-medium">想要保留這次探索作為紀念嗎？</p>
                    <div className="flex gap-4 justify-center">
                      <Button onClick={saveResult} variant="primary" className="px-8">
                        <Save size={18} /> 儲存到紀錄
                      </Button>
                      <Button onClick={startTest} variant="outline" className="px-8">
                        重新測試
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center space-y-2">
                    <p className="text-stone-400 text-sm italic">
                      這是一份性格類型參考資料，希望能帶給您啟發。
                    </p>
                  </div>
                )}
                <Button variant="ghost" onClick={() => navigateTo(previousView === 'test' ? 'home' : previousView)}>
                  {previousView === 'home' ? '返回首頁' : '返回'}
                </Button>
              </div>
            </motion.div>
          )}

          {view === 'history' && (
            <motion.div 
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium">
                  <History size={14} /> 完整的探索旅程
                </div>
                <h1 className="text-4xl font-bold text-stone-900">您的探索紀錄</h1>
                <p className="text-stone-500">這裡記錄了每一次您與自己的對話</p>
              </div>

              <div className="bg-white rounded-3xl border border-stone-100 shadow-sm overflow-hidden">
                {history.length > 0 ? (
                  <div className="divide-y divide-stone-50">
                    {history.map((h) => (
                      <div 
                        key={h.id}
                        onClick={() => {
                          setResult(personalityDetails[h.type]);
                          setIsReferenceMode(true);
                          navigateTo('result');
                        }}
                        className="flex items-center justify-between p-6 hover:bg-stone-50 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-6">
                          <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-700 font-black text-xl">
                            {h.type}
                          </div>
                          <div>
                            <h3 className="font-bold text-lg text-stone-900">{personalityDetails[h.type]?.title}</h3>
                            <p className="text-stone-400 text-sm">{h.date}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <button 
                            onClick={(e) => deleteHistoryEntry(h.id, e)}
                            className="p-2 text-stone-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                            title="刪除此紀錄"
                          >
                            <Trash2 size={18} />
                          </button>
                          <ChevronRight className="text-stone-300 group-hover:text-emerald-500 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-12 text-center space-y-4">
                    <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center text-stone-300 mx-auto">
                      <History size={32} />
                    </div>
                    <p className="text-stone-400">目前還沒有探索紀錄。</p>
                    <Button onClick={startTest} variant="primary">
                      開始第一次測試
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex justify-center gap-4">
                <Button onClick={() => navigateTo('home')} variant="outline">
                  <ArrowLeft size={18} /> 返回首頁
                </Button>
                {history.length > 0 && (
                  <Button 
                    variant="ghost" 
                    onClick={() => {
                      if (window.confirm('您確定要清除所有紀錄嗎？此操作無法復原。')) {
                        setHistory([]);
                        localStorage.removeItem('mbti_history');
                      }
                    }}
                    className="text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 size={18} /> 清除所有紀錄
                  </Button>
                )}
              </div>
            </motion.div>
          )}

          {view === 'list' && (
            <motion.div 
              key="list"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-12"
            >
              <div className="text-center space-y-4">
                <h1 className="text-4xl font-bold text-stone-900">16 型人格詳細分析</h1>
                <p className="text-stone-500">探索每一種人格的獨特魅力與挑戰</p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {Object.values(personalityDetails).map((p) => (
                  <div 
                    key={p.type} 
                    className="p-6 bg-white rounded-2xl border border-stone-100 hover:border-emerald-200 transition-all cursor-pointer group"
                    onClick={() => {
                      setResult(p);
                      setIsReferenceMode(true);
                      navigateTo('result');
                    }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-2xl font-black text-emerald-600">{p.type}</span>
                      <ChevronRight className="text-stone-300 group-hover:text-emerald-500 transition-transform group-hover:translate-x-1" />
                    </div>
                    <h3 className="font-bold text-lg mb-2">{p.title}</h3>
                    <p className="text-stone-500 text-sm line-clamp-2">{p.description}</p>
                  </div>
                ))}
              </div>

              <section className="p-8 bg-stone-100 rounded-3xl space-y-6">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <History size={24} /> MBTI 的起源與歷史
                </h2>
                <div className="prose prose-stone max-w-none text-stone-600 leading-relaxed">
                  <p>
                    MBTI (Myers-Briggs Type Indicator) 是由美國心理學家 Katherine Cook Briggs 
                    及其女兒 Isabel Briggs Myers 在 1940 年代開發的。
                  </p>
                  <p>
                    其理論基礎源自瑞士心理學家卡爾·榮格 (Carl Jung) 的「心理類型」理論。
                    榮格認為，人類的行為並非隨機，而是由基本的心理偏好所驅動。
                  </p>
                  <p>
                    MBTI 將人格分為四個維度：
                  </p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li><strong>外向 (E) vs 內向 (I)</strong>：能量來源是外部世界還是內心世界。</li>
                    <li><strong>實感 (S) vs 直覺 (N)</strong>：獲取資訊的方式是關注細節還是大局。</li>
                    <li><strong>思考 (T) vs 情感 (F)</strong>：做決策的依據是邏輯還是價值觀。</li>
                    <li><strong>判斷 (J) vs 知覺 (P)</strong>：生活方式是有條理還是隨性靈活。</li>
                  </ul>
                </div>
              </section>

              <div className="flex justify-center gap-4">
                <Button onClick={() => navigateTo(previousView)} variant="outline">
                  <ArrowLeft size={18} /> 返回
                </Button>
                <Button onClick={() => navigateTo('home')} variant="ghost">
                  <Home size={18} /> 返回首頁
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="py-12 border-t border-stone-100 text-center text-stone-400 text-sm">
        <p>© 2026 心靈指南針 - 讓每個人遇見更好的自己</p>
        <p className="mt-2">資料來源：104 職場、遠見雜誌、16Personalities</p>
      </footer>
    </div>
  );
}
