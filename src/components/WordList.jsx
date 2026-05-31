import React, { useState, useMemo } from 'react';
import { Search, Volume2, Award, ChevronLeft, ChevronRight, ListFilter, Trash2 } from 'lucide-react';
import './WordList.css';

export default function WordList({ words, progress, onUpdateWordBox }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [cefrFilter, setCefrFilter] = useState('all');
  const [boxFilter, setBoxFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  // Speak word
  const handleSpeak = (vocab) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(vocab);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  };

  // Filter and search logic
  const filteredWords = useMemo(() => {
    setCurrentPage(1); // reset to first page on search/filter changes
    return words.filter(word => {
      const box = progress[word.vocab] || 1;
      const matchesSearch = 
        word.vocab.toLowerCase().includes(searchTerm.toLowerCase()) ||
        word.meaning.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesCefr = cefrFilter === 'all' || word.cefr.toLowerCase() === cefrFilter.toLowerCase();
      const matchesBox = boxFilter === 'all' || box.toString() === boxFilter;

      return matchesSearch && matchesCefr && matchesBox;
    });
  }, [words, progress, searchTerm, cefrFilter, boxFilter]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredWords.length / itemsPerPage));
  const paginatedWords = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return filteredWords.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredWords, currentPage]);

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(prev => prev + 1);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(prev => prev - 1);
  };

  // Toggle or edit Box level manually
  const handleBoxChange = (vocab, currentBox, direction) => {
    let newBox = currentBox;
    if (direction === 'up') newBox = Math.min(5, currentBox + 1);
    if (direction === 'down') newBox = Math.max(1, currentBox - 1);
    onUpdateWordBox(vocab, newBox);
  };

  return (
    <div className="wordlist-layout">
      {/* Search and Filters Header */}
      <div className="search-filter-panel glass-card">
        <div className="search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="ค้นหาคำศัพท์อังกฤษ หรือ ความหมายไทย..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="thai-text"
          />
        </div>

        <div className="filters-row-list">
          <div className="filter-group-list">
            <label className="thai-text">CEFR:</label>
            <select value={cefrFilter} onChange={(e) => setCefrFilter(e.target.value)}>
              <option value="all">ทั้งหมด</option>
              <option value="a1">A1</option>
              <option value="a2">A2</option>
              <option value="b1">B1</option>
              <option value="b2">B2</option>
            </select>
          </div>

          <div className="filter-group-list">
            <label className="thai-text">กล่อง Leitner:</label>
            <select value={boxFilter} onChange={(e) => setBoxFilter(e.target.value)}>
              <option value="all">ทั้งหมด</option>
              <option value="1">Box 1</option>
              <option value="2">Box 2</option>
              <option value="3">Box 3</option>
              <option value="4">Box 4</option>
              <option value="5">Box 5</option>
            </select>
          </div>
        </div>
      </div>

      {/* Pagination & Count Header */}
      <div className="list-controls-header">
        <div className="word-count-info thai-text">
          พบคำศัพท์ <strong>{filteredWords.length}</strong> คำ 
          {filteredWords.length > 0 && ` (แสดงหน้าที่ ${currentPage} / ${totalPages})`}
        </div>
        
        {totalPages > 1 && (
          <div className="pagination-buttons">
            <button onClick={handlePrevPage} disabled={currentPage === 1} className="pag-btn">
              <ChevronLeft size={16} />
            </button>
            <span className="pag-indicator">{currentPage} / {totalPages}</span>
            <button onClick={handleNextPage} disabled={currentPage === totalPages} className="pag-btn">
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Table view */}
      {paginatedWords.length > 0 ? (
        <div className="table-responsive glass-card">
          <table className="words-table">
            <thead>
              <tr className="thai-text">
                <th>คำศัพท์ (Vocab)</th>
                <th>คำอ่าน (IPA)</th>
                <th>ประเภท (POS)</th>
                <th>CEFR</th>
                <th>ความหมาย (Meaning)</th>
                <th>ระดับกล่อง (Leitner Box)</th>
                <th className="th-center">ฟังเสียง</th>
              </tr>
            </thead>
            <tbody>
              {paginatedWords.map((word) => {
                const box = progress[word.vocab] || 1;
                return (
                  <tr key={word.vocab} className="word-row">
                    <td className="td-vocab">{word.vocab}</td>
                    <td className="td-pron">{word.pron}</td>
                    <td className="td-pos"><span className="pos-badge-table">{word.pos}</span></td>
                    <td className="td-cefr">
                      <span className={`cefr-badge-table badge-${word.cefr.toLowerCase()}`}>
                        {word.cefr}
                      </span>
                    </td>
                    <td className="td-meaning thai-text">{word.meaning}</td>
                    <td className="td-box">
                      <div className="box-control-wrapper">
                        <button 
                          className="box-adj-btn" 
                          onClick={() => handleBoxChange(word.vocab, box, 'down')}
                          disabled={box === 1}
                        >
                          -
                        </button>
                        <span className={`box-number-display box-val-${box}`}>Box {box}</span>
                        <button 
                          className="box-adj-btn" 
                          onClick={() => handleBoxChange(word.vocab, box, 'up')}
                          disabled={box === 5}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="td-center">
                      <button className="speak-icon-btn" onClick={() => handleSpeak(word.vocab)} title="ออกเสียง">
                        <Volume2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-search glass-card">
          <ListFilter size={40} className="empty-filter-icon" />
          <h3 className="thai-text">ไม่พบคำศัพท์ตามที่คุณค้นหา</h3>
          <p className="thai-text">โปรดลองตรวจสอบคำค้นหาหรือเปลี่ยนเงื่อนไขตัวกรอง CEFR และกล่องความจำ</p>
        </div>
      )}

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="list-controls-footer">
          <div className="pagination-buttons">
            <button onClick={handlePrevPage} disabled={currentPage === 1} className="pag-btn">
              <ChevronLeft size={16} /> <span className="thai-text">ก่อนหน้า</span>
            </button>
            <span className="pag-indicator">{currentPage} / {totalPages}</span>
            <button onClick={handleNextPage} disabled={currentPage === totalPages} className="pag-btn">
              <span className="thai-text">ถัดไป</span> <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
