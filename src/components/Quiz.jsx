import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Award, CheckCircle, XCircle, Timer, AlertCircle, RefreshCw, ChevronRight, Play } from 'lucide-react';
import './Quiz.css';

export default function Quiz({ words, progress, onUpdateWordBox, onNavigate }) {
  // Quiz states
  const [cefrFilter, setCefrFilter] = useState('all');
  const [numQuestions, setNumQuestions] = useState(10);
  const [quizState, setQuizState] = useState('setup'); // 'setup', 'playing', 'finished'
  
  // Game session states
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null); // { option, isCorrect }
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isAnswered, setIsAnswered] = useState(false);
  const [wrongAnswersList, setWrongAnswersList] = useState([]); // tracks words answered wrong
  const [correctAnswersList, setCorrectAnswersList] = useState([]); // tracks words answered correct
  
  const timerRef = useRef(null);

  // Sound TTS
  const handleSpeak = (vocab) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(vocab);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  };

  // Generate a quiz question
  const generateQuestions = () => {
    // 1. Filter words
    const filtered = words.filter(word => {
      return cefrFilter === 'all' || word.cefr.toLowerCase() === cefrFilter.toLowerCase();
    });

    if (filtered.length < 4) {
      alert("มีคำศัพท์ไม่เพียงพอในตัวกรองนี้ (ต้องการอย่างน้อย 4 คำสำหรับการสุ่มตัวเลือก) กรุณาเลือกตัวกรองอื่น");
      return;
    }

    // 2. Select random correct words
    const shuffled = [...filtered].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, Math.min(numQuestions, shuffled.length));

    // 3. For each selected word, build options
    const generated = selected.map(correctWord => {
      // Find 3 distractors
      const distractors = filtered
        .filter(w => w.vocab !== correctWord.vocab)
        .sort(() => 0.5 - Math.random())
        .slice(0, 3);

      const options = [correctWord, ...distractors].sort(() => 0.5 - Math.random());
      
      // Determine question type: 'en-to-th' (English word -> Thai meaning) or 'th-to-en' (Thai meaning -> English word)
      const questionType = Math.random() > 0.5 ? 'en-to-th' : 'th-to-en';

      return {
        correctWord,
        options,
        questionType
      };
    });

    setQuizQuestions(generated);
    setCurrentQuestionIdx(0);
    setScore(0);
    setWrongAnswersList([]);
    setCorrectAnswersList([]);
    setIsAnswered(false);
    setSelectedOption(null);
    setTimeLeft(15);
    setQuizState('playing');
  };

  // Start game timer
  useEffect(() => {
    if (quizState !== 'playing' || isAnswered) return;

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleTimeOut();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [quizState, currentQuestionIdx, isAnswered]);

  // Handle time out
  const handleTimeOut = () => {
    setIsAnswered(true);
    setSelectedOption({ option: null, isCorrect: false });
    const currentQ = quizQuestions[currentQuestionIdx];
    
    // Add to wrong list
    setWrongAnswersList(prev => [...prev, currentQ.correctWord]);
    
    // Demote word to Box 1 in Leitner System
    onUpdateWordBox(currentQ.correctWord.vocab, 1);
  };

  // Answer selection
  const handleSelectOption = (option) => {
    if (isAnswered) return;
    clearInterval(timerRef.current);
    
    const currentQ = quizQuestions[currentQuestionIdx];
    const isCorrect = option.vocab === currentQ.correctWord.vocab;
    
    setIsAnswered(true);
    setSelectedOption({ option, isCorrect });

    const wordBox = progress[currentQ.correctWord.vocab] || 1;

    if (isCorrect) {
      setScore(prev => prev + 1);
      setCorrectAnswersList(prev => [...prev, currentQ.correctWord]);
      
      // Promote word in Leitner Box
      const newBox = Math.min(5, wordBox + 1);
      onUpdateWordBox(currentQ.correctWord.vocab, newBox);
    } else {
      setWrongAnswersList(prev => [...prev, currentQ.correctWord]);
      
      // Demote word to Box 1
      onUpdateWordBox(currentQ.correctWord.vocab, 1);
    }
  };

  // Advance to next question
  const handleNextQuestion = () => {
    if (currentQuestionIdx < quizQuestions.length - 1) {
      setCurrentQuestionIdx(prev => prev + 1);
      setIsAnswered(false);
      setSelectedOption(null);
      setTimeLeft(15);
    } else {
      setQuizState('finished');
    }
  };

  // UI rendering based on state
  return (
    <div className="quiz-layout">
      {/* 1. SETUP SCREEN */}
      {quizState === 'setup' && (
        <div className="quiz-card-container glass-card">
          <div className="quiz-hero-header">
            <div className="quiz-icon-large">
              <Timer size={40} />
            </div>
            <h2 className="thai-text">แบบทดสอบจับเวลาความจำคำศัพท์</h2>
            <p className="thai-text">
              ทดสอบความแม่นยำและความเร็วในการระลึกคำศัพท์ การตอบถูกจะเลื่อนคำศัพท์ขึ้นกล่องความจำที่ยากขึ้น
              ส่วนการตอบผิดหรือหมดเวลาจะสลายความทรงจำและรีเซ็ตคำนั้นกลับไปสู่ Box 1 เสมอ
            </p>
          </div>

          <div className="quiz-form">
            <div className="form-group">
              <label className="thai-text">เลือกความยากตามระดับภาษา (CEFR):</label>
              <div className="cefr-select-grid">
                {['all', 'a1', 'a2', 'b1', 'b2'].map(level => (
                  <button 
                    key={level} 
                    type="button"
                    className={`level-pill-btn ${cefrFilter === level ? 'active' : ''}`}
                    onClick={() => setCefrFilter(level)}
                  >
                    {level.toUpperCase() === 'ALL' ? 'ทุกระดับ' : level.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="thai-text">จำนวนคำถาม:</label>
              <div className="num-select-row">
                {[10, 20, 30].map(num => (
                  <button
                    key={num}
                    type="button"
                    className={`num-btn ${numQuestions === num ? 'active' : ''}`}
                    onClick={() => setNumQuestions(num)}
                  >
                    {num} ข้อ
                  </button>
                ))}
              </div>
            </div>

            <button className="quiz-start-btn thai-text" onClick={generateQuestions}>
              <Play size={18} fill="currentColor" /> เริ่มทำแบบทดสอบ
            </button>
          </div>
        </div>
      )}

      {/* 2. PLAYING SCREEN */}
      {quizState === 'playing' && quizQuestions.length > 0 && (
        <div className="quiz-play-container">
          {/* Header Stats */}
          <div className="quiz-header-bar">
            <div className="quiz-progress-text thai-text">
              คำถามที่ {currentQuestionIdx + 1} จาก {quizQuestions.length}
            </div>
            <div className="quiz-score-badge thai-text">
              คะแนนสะสม: <span className="score-val">{score}</span>
            </div>
          </div>

          {/* Question Card */}
          <div className="quiz-question-card glass-card">
            {/* Timer Line */}
            <div className="timer-bar-container">
              <div 
                className={`timer-bar-fill ${timeLeft <= 5 ? 'critical' : ''}`} 
                style={{ width: `${(timeLeft / 15) * 100}%` }}
              ></div>
            </div>

            <div className="quiz-timer-numeric">
              <Timer size={16} className={timeLeft <= 5 ? 'pulse' : ''} />
              <span>{timeLeft} วินาที</span>
            </div>

            {/* Question Details */}
            {quizQuestions[currentQuestionIdx].questionType === 'en-to-th' ? (
              <div className="question-content">
                <span className="question-label thai-text">คำนี้แปลว่าอะไร?</span>
                <h1 className="question-vocab">{quizQuestions[currentQuestionIdx].correctWord.vocab}</h1>
                <button 
                  className="quiz-speak-btn"
                  onClick={() => handleSpeak(quizQuestions[currentQuestionIdx].correctWord.vocab)}
                >
                  <Volume2 size={16} /> ฟังเสียงอ่าน
                </button>
              </div>
            ) : (
              <div className="question-content">
                <span className="question-label thai-text">คำศัพท์ภาษาอังกฤษของคำแปลนี้คือ?</span>
                <h1 className="question-vocab thai-text">{quizQuestions[currentQuestionIdx].correctWord.meaning}</h1>
                <span className="pos-badge-quiz">{quizQuestions[currentQuestionIdx].correctWord.pos}</span>
              </div>
            )}

            {/* Multiple Choices */}
            <div className="choices-grid">
              {quizQuestions[currentQuestionIdx].options.map((option, idx) => {
                const isCorrectOption = option.vocab === quizQuestions[currentQuestionIdx].correctWord.vocab;
                const isSelected = selectedOption && selectedOption.option?.vocab === option.vocab;
                
                let btnClass = "";
                if (isAnswered) {
                  if (isCorrectOption) btnClass = "correct";
                  else if (isSelected && !selectedOption.isCorrect) btnClass = "incorrect";
                  else btnClass = "disabled";
                }

                return (
                  <button
                    key={idx}
                    className={`choice-btn ${btnClass}`}
                    onClick={() => handleSelectOption(option)}
                    disabled={isAnswered}
                  >
                    <span className="choice-number">{String.fromCharCode(65 + idx)}</span>
                    <span className="choice-text thai-text">
                      {quizQuestions[currentQuestionIdx].questionType === 'en-to-th' 
                        ? option.meaning 
                        : option.vocab
                      }
                    </span>
                  </button>
                );
              })}
            </div>

            {/* feedback panel / next question */}
            {isAnswered && (
              <div className={`feedback-panel ${selectedOption.isCorrect ? 'bg-success-glass' : 'bg-error-glass'}`}>
                <div className="feedback-message thai-text">
                  {selectedOption.option === null ? (
                    <>
                      <AlertCircle size={20} className="text-error" />
                      <span>หมดเวลาสะกดคำ! ระบบรีเซ็ตคำนี้ลงกล่องความจำ Box 1</span>
                    </>
                  ) : selectedOption.isCorrect ? (
                    <>
                      <CheckCircle size={20} className="text-success" />
                      <span>ถูกต้อง! คำศัพท์นี้ขยับระดับขึ้น (Box +1)</span>
                    </>
                  ) : (
                    <>
                      <XCircle size={20} className="text-error" />
                      <span>คำตอบไม่ถูกต้อง! ระบบรีเซ็ตคำนี้ลงกล่องความจำ Box 1</span>
                    </>
                  )}
                </div>

                <button className="quiz-next-btn thai-text" onClick={handleNextQuestion}>
                  {currentQuestionIdx < quizQuestions.length - 1 ? 'ข้อถัดไป' : 'ดูสรุปผลคะแนน'}
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. FINISHED / RESULTS SCREEN */}
      {quizState === 'finished' && (
        <div className="quiz-results-container glass-card">
          <div className="results-badge">
            <Award size={48} />
          </div>

          <h2 className="thai-text">สรุปผลการทดสอบ</h2>
          <div className="final-score-display">
            <span className="score-numerator">{score}</span>
            <span className="score-denominator">/ {quizQuestions.length}</span>
          </div>

          <p className="results-grade-text thai-text">
            {(score / quizQuestions.length) === 1 && "ยอดเยี่ยม! สมบูรณ์แบบมาก จำได้แม่นยำทุกคำ"}
            {(score / quizQuestions.length) >= 0.8 && (score / quizQuestions.length) < 1 && "เก่งมาก! อีกนิดเดียวความทรงจำจะสมบูรณ์แบบแล้ว"}
            {(score / quizQuestions.length) >= 0.5 && (score / quizQuestions.length) < 0.8 && "ผ่านเกณฑ์! ฝึกฝนทบทวนในระบบบ่อยขึ้นจะจำได้แม่นขึ้น"}
            {(score / quizQuestions.length) < 0.5 && "สู้ๆ นะ! ความจำต้องอาศัยการฝึกบ่อยๆ ลองทบทวนเพิ่มเติมอีกรอบ"}
          </p>

          {/* Answer Breakdown list */}
          <div className="results-breakdown-panel">
            <h3 className="thai-text">วิเคราะห์ความรอบรู้ในการทบทวนนี้</h3>
            
            {correctAnswersList.length > 0 && (
              <div className="breakdown-group">
                <h4 className="text-success thai-text">ตอบถูก ({correctAnswersList.length} คำ) — ได้เลื่อนระดับขึ้น</h4>
                <div className="words-badge-row">
                  {correctAnswersList.map((w, idx) => (
                    <span key={idx} className="result-word-pill correct">
                      {w.vocab} <span className="pill-pos">({w.pos})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {wrongAnswersList.length > 0 && (
              <div className="breakdown-group" style={{ marginTop: '1.25rem' }}>
                <h4 className="text-error thai-text">ตอบผิดหรือหมดเวลา ({wrongAnswersList.length} คำ) — ถูกส่งกลับ Box 1</h4>
                <div className="words-badge-row">
                  {wrongAnswersList.map((w, idx) => (
                    <span key={idx} className="result-word-pill incorrect">
                      {w.vocab} <span className="pill-pos">({w.pos})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="results-actions">
            <button className="primary-btn thai-text" onClick={generateQuestions}>
              <RefreshCw size={16} /> เล่นใหม่อีกครั้ง
            </button>
            <button className="secondary-btn thai-text" onClick={() => onNavigate('dashboard')}>
              กลับไปหน้า Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
