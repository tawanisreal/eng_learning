import React, { useState, useEffect } from 'react';
import { BookOpen, Brain, CheckCircle, HelpCircle, List, Play, RefreshCw, Star, Zap } from 'lucide-react';
import './Dashboard.css';

export default function Dashboard({ words, progress, onNavigate, onResetProgress }) {
  // PWA installation states
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [showIosNotice, setShowIosNotice] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Detect iOS devices (Safari does not support beforeinstallprompt)
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (isIOS && !isStandalone) {
      setShowIosNotice(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === 'accepted') {
        setIsInstallable(false);
      }
      setDeferredPrompt(null);
    });
  };

  // Count cards in each Leitner Box
  // All words default to Box 1 if not in progress
  const boxCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  
  words.forEach(word => {
    const box = progress[word.vocab] || 1;
    boxCounts[box] = (boxCounts[box] || 0) + 1;
  });

  const totalWords = words.length || 1; // avoid division by zero
  const learnedCount = boxCounts[5];
  const learningCount = boxCounts[2] + boxCounts[3] + boxCounts[4];
  const newCount = boxCounts[1];

  const learnedPercent = Math.round((learnedCount / totalWords) * 100);
  const learningPercent = Math.round((learningCount / totalWords) * 100);
  const newPercent = Math.round((newCount / totalWords) * 100);

  const handleResetClick = () => {
    if (window.confirm("คุณแน่ใจหรือไม่ว่าต้องการล้างความคืบหน้าทั้งหมด? การตั้งค่ากล่องความจำของคำศัพท์ทั้งหมดจะถูกรีเซ็ตกลับเป็นระดับ 1")) {
      onResetProgress();
    }
  };

  return (
    <div className="dashboard-fade">
      {/* Hero Welcome Panel */}
      <div className="dashboard-hero glass-card">
        <div className="hero-content">
          <span className="welcome-badge">
            <Zap size={14} className="badge-icon" /> Welcome Back, Learner
          </span>
          <h1>ฝึกจำคำศัพท์ศัพท์อังกฤษ Oxford 3000</h1>
          <p className="thai-text">
            เพิ่มพูนทักษะภาษาอังกฤษด้วยระบบ Leitner (Spaced Repetition) 
            ที่จะคัดเลือกคำศัพท์ที่คุณยังจำไม่ได้มาทดสอบบ่อยขึ้น จนกว่าจะจดจำได้ขึ้นใจ
          </p>
          <div className="hero-buttons">
            <button className="primary-btn" onClick={() => onNavigate('flashcards')}>
              <Brain size={18} /> เริ่มฝึก Flashcards
            </button>
            <button className="secondary-btn" onClick={() => onNavigate('quiz')}>
              <Play size={18} /> เล่นเกมควิซศัพท์
            </button>
          </div>
        </div>
        <div className="hero-progress-ring">
          <svg width="150" height="150" viewBox="0 0 150 150">
            <circle cx="75" cy="75" r="60" stroke="rgba(255,255,255,0.03)" strokeWidth="12" fill="transparent" />
            <circle 
              cx="75" 
              cy="75" 
              r="60" 
              stroke="var(--color-primary)" 
              strokeWidth="12" 
              fill="transparent"
              strokeDasharray={376.9}
              strokeDashoffset={376.9 - (376.9 * learnedPercent) / 100}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 1s ease' }}
            />
            <text x="50%" y="46%" textAnchor="middle" dy=".3em" className="ring-text-percent">
              {learnedPercent}%
            </text>
            <text x="50%" y="68%" textAnchor="middle" dy=".3em" className="ring-text-label thai-text">
              จำสำเร็จ
            </text>
          </svg>
        </div>
      </div>

      {/* PWA Install Banner */}
      {isInstallable && (
        <div className="install-banner glass-card thai-text">
          <div className="install-banner-text">
            <strong>📲 ติดตั้งแอปบนมือถือของคุณ:</strong> ท่องจำศัพท์ได้รวดเร็วขึ้น ทำงานออฟไลน์ และเปิดเต็มจอโดยไม่มีแถบเบราว์เซอร์กวนใจ
          </div>
          <button className="primary-btn install-btn" onClick={handleInstallClick}>
            ติดตั้งแอป
          </button>
        </div>
      )}

      {showIosNotice && (
        <div className="install-banner glass-card thai-text">
          <div className="install-banner-text">
            <strong>📲 ติดตั้งแอปบน iPhone/iPad:</strong> แตะปุ่มแชร์ 📤 ในเว็บเบราว์เซอร์ Safari แล้วเลือก <strong>'เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)'</strong> เพื่อติดตั้งและเปิดใช้แบบเต็มหน้าจอ!
          </div>
        </div>
      )}

      {/* Statistics Section */}
      <h2 className="section-title thai-text">สถิติความจำสะสม</h2>
      <div className="stats-grid">
        <div className="stat-card glass-card border-blue">
          <div className="stat-icon-wrapper blue-glow">
            <BookOpen size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{newCount}</span>
            <span className="stat-label thai-text">คำศัพท์ใหม่ / คำที่ยังไม่ผ่าน</span>
          </div>
          <div className="stat-bar-bg">
            <div className="stat-bar-fill fill-blue" style={{ width: `${newPercent}%` }}></div>
          </div>
        </div>

        <div className="stat-card glass-card border-purple">
          <div className="stat-icon-wrapper purple-glow">
            <Brain size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{learningCount}</span>
            <span className="stat-label thai-text">กำลังเรียนรู้ (กล่อง 2 - 4)</span>
          </div>
          <div className="stat-bar-bg">
            <div className="stat-bar-fill fill-purple" style={{ width: `${learningPercent}%` }}></div>
          </div>
        </div>

        <div className="stat-card glass-card border-green">
          <div className="stat-icon-wrapper green-glow">
            <CheckCircle size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{learnedCount}</span>
            <span className="stat-label thai-text">จำขึ้นใจแล้ว (กล่อง 5)</span>
          </div>
          <div className="stat-bar-bg">
            <div className="stat-bar-fill fill-green" style={{ width: `${learnedPercent}%` }}></div>
          </div>
        </div>
      </div>

      {/* Leitner Box Breakdown */}
      <h2 className="section-title thai-text">รายละเอียดกล่องความทรงจำ (Leitner Boxes)</h2>
      <div className="boxes-container glass-card">
        <div className="boxes-grid">
          {[1, 2, 3, 4, 5].map((boxNum) => {
            const count = boxCounts[boxNum] || 0;
            const pct = Math.round((count / totalWords) * 100);
            
            return (
              <div key={boxNum} className={`box-item box-level-${boxNum}`}>
                <div className="box-header">
                  <span className="box-badge">Box {boxNum}</span>
                  <div className="box-stars">
                    {Array.from({ length: boxNum }).map((_, i) => (
                      <Star key={i} size={12} fill="currentColor" />
                    ))}
                  </div>
                </div>
                <div className="box-body">
                  <div className="box-count">{count} <span className="box-count-unit thai-text">คำ</span></div>
                  <div className="box-percentage">{pct}% ของทั้งหมด</div>
                </div>
                <div className="box-schedule-label thai-text">
                  {boxNum === 1 && "ต้องทบทวนบ่อยที่สุด"}
                  {boxNum === 2 && "ทบทวนทุกๆ 1 วัน"}
                  {boxNum === 3 && "ทบทวนทุกๆ 3 วัน"}
                  {boxNum === 4 && "ทบทวนทุกๆ 7 วัน"}
                  {boxNum === 5 && "จำได้ถาวร / ทบทวน 30 วัน"}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Secondary Actions / Settings */}
      <div className="dashboard-footer-actions">
        <button className="footer-action-btn thai-text" onClick={() => onNavigate('wordlist')}>
          <List size={16} /> เรียกดูคำศัพท์ทั้งหมด 3,000 คำ
        </button>
        <button className="footer-action-btn danger thai-text" onClick={handleResetClick}>
          <RefreshCw size={16} /> รีเซ็ตประวัติความก้าวหน้า
        </button>
      </div>
    </div>
  );
}
