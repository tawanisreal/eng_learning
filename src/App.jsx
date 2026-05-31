import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Brain, Play, List, Zap, Award } from 'lucide-react';
import Dashboard from './components/Dashboard';
import Flashcards from './components/Flashcards';
import Quiz from './components/Quiz';
import WordList from './components/WordList';
import wordsData from './data/words.json';

export default function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [progress, setProgress] = useState({});

  // 1. Load progress from localStorage on mount
  useEffect(() => {
    try {
      const savedProgress = localStorage.getItem('leitner_progress');
      if (savedProgress) {
        setProgress(JSON.parse(savedProgress));
      }
    } catch (e) {
      console.error("Failed to load progress from localStorage:", e);
    }
  }, []);

  // 2. Helper to update a word's Leitner box and persist
  const handleUpdateWordBox = (vocab, newBox) => {
    setProgress(prev => {
      const updated = { ...prev, [vocab]: newBox };
      try {
        localStorage.setItem('leitner_progress', JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to save progress to localStorage:", e);
      }
      return updated;
    });
  };

  // 3. Reset progress for all words
  const handleResetProgress = () => {
    setProgress({});
    try {
      localStorage.removeItem('leitner_progress');
    } catch (e) {
      console.error("Failed to remove progress from localStorage:", e);
    }
  };

  return (
    <div className="glass-container">
      {/* Premium Header */}
      <header className="app-header glass-card">
        <div className="logo" onClick={() => setCurrentView('dashboard')} style={{ cursor: 'pointer' }}>
          <Brain size={28} />
          <span>Antigravity Vocab</span>
        </div>
        
        <nav className="nav-links">
          <button 
            className={`nav-btn thai-text ${currentView === 'dashboard' ? 'active' : ''}`}
            onClick={() => setCurrentView('dashboard')}
          >
            <LayoutDashboard size={16} /> แดชบอร์ด
          </button>
          
          <button 
            className={`nav-btn thai-text ${currentView === 'flashcards' ? 'active' : ''}`}
            onClick={() => setCurrentView('flashcards')}
          >
            <Brain size={16} /> แฟลชการ์ด
          </button>
          
          <button 
            className={`nav-btn thai-text ${currentView === 'quiz' ? 'active' : ''}`}
            onClick={() => setCurrentView('quiz')}
          >
            <Play size={16} /> เกมควิซ
          </button>
          
          <button 
            className={`nav-btn thai-text ${currentView === 'wordlist' ? 'active' : ''}`}
            onClick={() => setCurrentView('wordlist')}
          >
            <List size={16} /> ค้นหาศัพท์
          </button>
        </nav>
      </header>

      {/* Main Routing Body */}
      <main className="main-content">
        {currentView === 'dashboard' && (
          <Dashboard 
            words={wordsData} 
            progress={progress} 
            onNavigate={setCurrentView}
            onResetProgress={handleResetProgress}
          />
        )}
        
        {currentView === 'flashcards' && (
          <Flashcards 
            words={wordsData} 
            progress={progress} 
            onUpdateWordBox={handleUpdateWordBox}
          />
        )}
        
        {currentView === 'quiz' && (
          <Quiz 
            words={wordsData} 
            progress={progress} 
            onUpdateWordBox={handleUpdateWordBox}
            onNavigate={setCurrentView}
          />
        )}
        
        {currentView === 'wordlist' && (
          <WordList 
            words={wordsData} 
            progress={progress} 
            onUpdateWordBox={handleUpdateWordBox}
          />
        )}
      </main>

      {/* Premium Footer */}
      <footer style={{ 
        textAlign: 'center', 
        padding: '2rem 0 1rem 0', 
        color: 'var(--text-muted)', 
        fontSize: '0.8rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
          <span>Oxford 3000 Vocabulary Learning App</span>
          <span style={{ color: 'var(--color-primary)' }}>•</span>
          <span className="thai-text">ระบบ Leitner Spaced Repetition</span>
        </div>
        <div className="thai-text">จัดเก็บความก้าวหน้าอย่างปลอดภัยผ่านระบบเบราว์เซอร์ LocalStorage</div>
      </footer>
    </div>
  );
}
