import React, { useState, useEffect } from 'react';
import { Volume2, ChevronLeft, ChevronRight, HelpCircle, Award, Star, RefreshCw } from 'lucide-react';
import './Flashcards.css';

export default function Flashcards({ words, progress, onUpdateWordBox }) {
  const [cefrFilter, setCefrFilter] = useState('all');
  const [boxFilter, setBoxFilter] = useState('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionStats, setSessionStats] = useState({ remembered: 0, forgot: 0 });

  // Filter words based on selected filters
  const filteredWords = words.filter(word => {
    const box = progress[word.vocab] || 1;
    const matchesCefr = cefrFilter === 'all' || word.cefr.toLowerCase() === cefrFilter.toLowerCase();
    
    // เมื่อเลือก "ทั้งหมด" (all) จะทบทวนเฉพาะคำใน Box 1 - 4 ที่กำลังเรียนรู้
    // ส่วนคำที่จำขึ้นใจใน Box 5 จะเก็บเข้าคลังสะสมและนำออกจากการสุ่มทบทวนทั่วไป
    // เพื่อให้มีสมาธิกับคำใหม่ ยกเว้นผู้ใช้จงใจระบุเพื่อทบทวน Box 5 โดยตรง
    const matchesBox = boxFilter === 'all' ? box < 5 : box.toString() === boxFilter;
    
    return matchesCefr && matchesBox;
  });

  // Reset index when filters change
  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [cefrFilter, boxFilter]);

  const activeCard = filteredWords[currentIndex];

  const handleSpeak = (e, vocab) => {
    e.stopPropagation(); // Prevent card flip
    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(vocab);
      utterance.lang = 'en-US';
      utterance.rate = 0.85; // slightly slower for clarity
      
      // Find an English voice if possible
      const voices = window.speechSynthesis.getVoices();
      const enVoice = voices.find(voice => voice.lang.startsWith('en-'));
      if (enVoice) {
        utterance.voice = enVoice;
      }
      
      window.speechSynthesis.speak(utterance);
    } else {
      alert("ขออภัย เบราว์เซอร์ของคุณไม่รองรับระบบเสียงพูด (Text-to-Speech)");
    }
  };

  const handleLeitnerAction = (remembered) => {
    if (!activeCard) return;

    const currentBox = progress[activeCard.vocab] || 1;
    let newBox = 1;

    if (remembered) {
      newBox = Math.min(5, currentBox + 1);
      setSessionStats(prev => ({ ...prev, remembered: prev.remembered + 1 }));
    } else {
      newBox = 1; // back to box 1
      setSessionStats(prev => ({ ...prev, forgot: prev.forgot + 1 }));
    }

    // Save progress to parent / localStorage
    onUpdateWordBox(activeCard.vocab, newBox);

    // Auto-advance to next card or loop
    setIsFlipped(false);
    
    // Timeout to allow flip-back animation before moving to next card
    setTimeout(() => {
      if (currentIndex < filteredWords.length - 1) {
        setCurrentIndex(prev => prev + 1);
      } else {
        // Wrap around
        setCurrentIndex(0);
      }
    }, 200);
  };

  const handleNext = () => {
    if (filteredWords.length === 0) return;
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((currentIndex + 1) % filteredWords.length);
    }, 200);
  };

  const handlePrev = () => {
    if (filteredWords.length === 0) return;
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((currentIndex - 1 + filteredWords.length) % filteredWords.length);
    }, 200);
  };

  return (
    <div className="flashcards-layout">
      {/* Filtering Header Panel */}
      <div className="filter-panel glass-card">
        <h2 className="thai-text"><Award size={20} /> ทบทวนคำศัพท์ (Flashcards)</h2>
        <div className="filters-row">
          <div className="filter-group">
            <label className="thai-text">ระดับภาษา (CEFR):</label>
            <select value={cefrFilter} onChange={(e) => setCefrFilter(e.target.value)}>
              <option value="all">ทั้งหมด (All Levels)</option>
              <option value="a1">A1 - Basic</option>
              <option value="a2">A2 - Elementary</option>
              <option value="b1">B1 - Intermediate</option>
              <option value="b2">B2 - Upper-Intermediate</option>
            </select>
          </div>

          <div className="filter-group">
            <label className="thai-text">กล่องความจำ (Leitner Box):</label>
            <select value={boxFilter} onChange={(e) => setBoxFilter(e.target.value)}>
              <option value="all">ทั้งหมด (All Boxes)</option>
              <option value="1">Box 1 - ทบทวนบ่อยสุด</option>
              <option value="2">Box 2 - ทุก 1 วัน</option>
              <option value="3">Box 3 - ทุก 3 วัน</option>
              <option value="4">Box 4 - ทุก 7 วัน</option>
              <option value="5">Box 5 - จำขึ้นใจ</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Flashcard View */}
      {filteredWords.length > 0 && activeCard ? (
        <div className="flashcard-session">
          {/* Card Info & Session Summary */}
          <div className="session-header">
            <div className="card-counter thai-text">
              คำที่ {currentIndex + 1} จาก {filteredWords.length}
            </div>
            <div className="session-scores thai-text">
              รอบนี้: จำได้ <span className="text-success">{sessionStats.remembered}</span> | ลืม <span className="text-error">{sessionStats.forgot}</span>
            </div>
          </div>

          {/* 3D Flip Card */}
          <div className={`card-container ${isFlipped ? 'flipped' : ''}`} onClick={() => setIsFlipped(!isFlipped)}>
            <div className="card-3d">
              
              {/* FRONT OF CARD */}
              <div className="card-side card-front">
                <div className="card-badges">
                  <span className={`cefr-badge badge-${activeCard.cefr.toLowerCase()}`}>
                    {activeCard.cefr}
                  </span>
                  <span className="pos-badge">{activeCard.pos}</span>
                  <span className="box-badge">Box {progress[activeCard.vocab] || 1}</span>
                </div>
                
                <h1 className="card-vocab">{activeCard.vocab}</h1>
                
                <button className="speak-btn" onClick={(e) => handleSpeak(e, activeCard.vocab)}>
                  <Volume2 size={20} /> ออกเสียงอังกฤษ
                </button>
                
                <div className="flip-prompt thai-text">
                  <HelpCircle size={14} /> คลิกที่การ์ดเพื่อดูความหมาย
                </div>
              </div>

              {/* BACK OF CARD */}
              <div className="card-side card-back">
                <div className="card-badges">
                  <span className={`cefr-badge badge-${activeCard.cefr.toLowerCase()}`}>
                    {activeCard.cefr}
                  </span>
                  <span className="pos-badge">{activeCard.pos}</span>
                  <span className="box-badge">Box {progress[activeCard.vocab] || 1}</span>
                </div>

                <div className="card-vocab-back">{activeCard.vocab}</div>
                <div className="card-pron">{activeCard.pron}</div>
                
                <div className="card-divider"></div>
                
                <div className="card-meaning thai-text">{activeCard.meaning}</div>
                
                <div className="flip-prompt back thai-text">
                  คลิกที่การ์ดเพื่อกลับไปดูคำศัพท์
                </div>
              </div>

            </div>
          </div>

          {/* Navigation & Action Buttons */}
          <div className="flashcard-controls">
            <button className="nav-arrow-btn" onClick={handlePrev} disabled={filteredWords.length <= 1}>
              <ChevronLeft size={20} />
            </button>

            <div className="action-buttons">
              {isFlipped ? (
                <>
                  <button className="leitner-action-btn forgot thai-text" onClick={() => handleLeitnerAction(false)}>
                    ลืม / จำไม่ได้ (Box 1)
                  </button>
                  <button className="leitner-action-btn remember thai-text" onClick={() => handleLeitnerAction(true)}>
                    จำได้แล้ว (Box +1)
                  </button>
                </>
              ) : (
                <button className="reveal-btn thai-text" onClick={() => setIsFlipped(true)}>
                  ดูเฉลยคำแปล
                </button>
              )}
            </div>

            <button className="nav-arrow-btn" onClick={handleNext} disabled={filteredWords.length <= 1}>
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Tip */}
          <div className="srs-tip thai-text">
            💡 <strong>เคล็ดลับ:</strong> การตอบว่า "จำได้แล้ว" จะผลักดันคำศัพท์ให้เลื่อนระดับขึ้นทีละกล่อง, ส่วนคำที่ตอบว่า "ลืม" จะถูกส่งกลับไป Box 1 ทันทีเพื่อให้ทบทวนซ้ำ
          </div>
        </div>
      ) : (
        <div className="empty-cards-state glass-card">
          <div className="empty-icon-wrapper">
            <Award size={48} />
          </div>
          <h2 className="thai-text">ไม่มีคำศัพท์ตามเงื่อนไขที่เลือก</h2>
          <p className="thai-text">
            คำศัพท์ระดับ {cefrFilter.toUpperCase()} ใน {boxFilter === 'all' ? 'ทุกกล่อง' : `Box ${boxFilter}`} ยังไม่มีข้อมูล หรือคุณได้เคลียร์คำศัพท์กล่องนี้หมดแล้ว!
          </p>
          <div className="empty-actions">
            <button className="secondary-btn thai-text" onClick={() => { setCefrFilter('all'); setBoxFilter('all'); }}>
              <RefreshCw size={16} /> รีเซ็ตตัวกรองทั้งหมด
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
