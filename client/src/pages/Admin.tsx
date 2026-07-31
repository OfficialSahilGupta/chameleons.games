import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export default function Admin() {
  const { user, token } = useAuthStore();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<any[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);
  const [newWordsInput, setNewWordsInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [activeTab, setActiveTab] = useState<'words' | 'feedback'>('words');
  const [feedbacks, setFeedbacks] = useState<any[]>([]);

  const showError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 3500);
  };

  useEffect(() => {
    if (!token || !user?.isAdmin) {
      navigate('/');
      return;
    }
    fetchCategories();
  }, [token, user, navigate]);

  const fetchCategories = async () => {
    try {
      const res = await fetch((import.meta.env.PROD ? "" : `http://${window.location.hostname}:4001`) + '/api/admin/categories', { credentials: 'include', 
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setCategories(data);
    } catch (err) {
      showError('Operation failed.');
    }
  };

  const fetchFeedbacks = async () => {
    try {
      const res = await fetch((import.meta.env.PROD ? "" : `http://${window.location.hostname}:4001`) + '/api/feedback', { credentials: 'include', 
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setFeedbacks(data);
    } catch (err) {
      showError('Failed to fetch feedback.');
    }
  };

  useEffect(() => {
    if (activeTab === 'feedback') {
      fetchFeedbacks();
    }
  }, [activeTab, token]);

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName) return;
    try {
      await fetch((import.meta.env.PROD ? "" : `http://${window.location.hostname}:4001`) + '/api/admin/categories', { credentials: 'include', 
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: newCategoryName })
      });
      setNewCategoryName('');
      fetchCategories();
    } catch (err) {
      showError('Operation failed.');
    }
  };

  const toggleCategory = async (id: string, isActive: boolean) => {
    try {
      await fetch(`${import.meta.env.PROD ? "" : `http://${window.location.hostname}:4001`}/api/admin/categories/${id}`, { credentials: 'include', 
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isActive: !isActive })
      });
      fetchCategories();
    } catch (err) {
      showError('Operation failed.');
    }
  };

  const addWords = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory || !newWordsInput) return;
    const wordsArray = newWordsInput.split(/[\n,]+/).map(w => w.trim()).filter(w => w);
    try {
      await fetch(`${import.meta.env.PROD ? "" : `http://${window.location.hostname}:4001`}/api/admin/categories/${selectedCategory._id}/words`, { credentials: 'include', 
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ words: wordsArray })
      });
      setNewWordsInput('');
      fetchCategories();
      // Update selected category view
      const updated = categories.find(c => c._id === selectedCategory._id);
      if (updated) setSelectedCategory(updated);
    } catch (err) {
      showError('Operation failed.');
    }
  };

  const toggleWord = async (categoryId: string, wordId: string, isActive: boolean) => {
    try {
      await fetch(`${import.meta.env.PROD ? "" : `http://${window.location.hostname}:4001`}/api/admin/categories/${categoryId}/words/${wordId}`, { credentials: 'include', 
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isActive: !isActive })
      });
      fetchCategories();
    } catch (err) {
      showError('Operation failed.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900 text-slate-900 dark:text-white p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-green-400 mb-8">Admin Dashboard - Word Bank</h1>

        {errorMsg && (
          <div className="mb-6 flex items-start gap-3 p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 backdrop-blur-md text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.15)] animate-[fade-up_0.3s_ease_forwards]">
            <svg className="w-5 h-5 shrink-0 mt-0.5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div className="text-sm font-bold tracking-wide">
              {errorMsg}
            </div>
          </div>
        )}
        
        <div className="flex gap-6 mb-8 border-b border-slate-200 dark:border-gray-800">
          <button 
            onClick={() => setActiveTab('words')}
            className={`text-lg font-bold pb-3 border-b-2 transition-colors ${activeTab === 'words' ? 'text-green-500 border-green-500' : 'text-slate-400 dark:text-gray-500 border-transparent hover:text-slate-600 dark:hover:text-gray-300'}`}
          >
            Word Bank
          </button>
          <button 
            onClick={() => setActiveTab('feedback')}
            className={`text-lg font-bold pb-3 border-b-2 transition-colors ${activeTab === 'feedback' ? 'text-green-500 border-green-500' : 'text-slate-400 dark:text-gray-500 border-transparent hover:text-slate-600 dark:hover:text-gray-300'}`}
          >
            Feedback
          </button>
        </div>

        {activeTab === 'words' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Categories List */}
          <div className="bg-slate-100 dark:bg-gray-800 rounded-xl p-6 shadow-xl col-span-1">
            <h2 className="text-xl font-semibold mb-4">Categories</h2>
            <form onSubmit={createCategory} className="flex gap-2 mb-4">
              <input 
                type="text" 
                value={newCategoryName}
                onChange={e => setNewCategoryName(e.target.value)}
                placeholder="New Category"
                className="flex-1 p-2 rounded bg-slate-200 dark:bg-gray-700 focus:outline-none"
              />
              <button type="submit" className="bg-green-600 px-4 py-2 rounded font-bold">+</button>
            </form>
            <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto pr-2">
              {categories.map(cat => (
                <div 
                  key={cat._id} 
                  className={`p-3 rounded cursor-pointer flex justify-between items-center transition-colors ${selectedCategory?._id === cat._id ? 'bg-gray-600' : 'bg-slate-200 dark:bg-gray-700 hover:bg-slate-300 dark:hover:bg-gray-600'}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  <span className={cat.isActive ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-gray-500 line-through'}>
                    {cat.name} ({cat.words.length})
                  </span>
                  <button 
                    onClick={(e) => { e.stopPropagation(); toggleCategory(cat._id, cat.isActive); }}
                    className={`text-xs px-2 py-1 rounded ${cat.isActive ? 'bg-red-900/50 text-red-400' : 'bg-green-900/50 text-green-400'}`}
                  >
                    {cat.isActive ? 'Disable' : 'Enable'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Words Editor */}
          <div className="bg-slate-100 dark:bg-gray-800 rounded-xl p-6 shadow-xl col-span-1 md:col-span-2">
            {selectedCategory ? (
              <>
                <h2 className="text-xl font-semibold mb-4">Words in "{selectedCategory.name}"</h2>
                
                <form onSubmit={addWords} className="mb-6 flex flex-col gap-2">
                  <textarea 
                    value={newWordsInput}
                    onChange={e => setNewWordsInput(e.target.value)}
                    placeholder="Paste words here (comma or newline separated)"
                    className="w-full p-3 rounded bg-slate-200 dark:bg-gray-700 focus:outline-none h-24"
                  />
                  <button type="submit" className="bg-green-600 hover:bg-green-500 font-bold py-2 px-4 rounded w-full sm:w-auto self-end">
                    Add Words
                  </button>
                </form>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[50vh] overflow-y-auto pr-2">
                  {categories.find(c => c._id === selectedCategory._id)?.words.map((word: any) => (
                    <div 
                      key={word._id} 
                      onClick={() => toggleWord(selectedCategory._id, word._id, word.isActive)}
                      className={`p-2 rounded text-center text-sm cursor-pointer border transition-colors ${word.isActive ? 'bg-slate-200 dark:bg-gray-700 border-slate-300 dark:border-gray-600 hover:border-red-500' : 'bg-slate-50 dark:bg-gray-900 text-slate-400 dark:text-gray-500 border-slate-300 dark:border-gray-800 line-through hover:border-green-500'}`}
                      title={word.isActive ? "Click to disable" : "Click to enable"}
                    >
                      {word.text}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-slate-400 dark:text-gray-500 h-full flex items-center justify-center">
                Select a category to view and edit words.
              </div>
            )}
          </div>
        </div>
        )}

        {activeTab === 'feedback' && (
          <div className="bg-slate-100 dark:bg-gray-800 rounded-xl p-6 shadow-xl">
            <h2 className="text-xl font-semibold mb-6">User Feedback</h2>
            {feedbacks.length === 0 ? (
              <div className="text-slate-400 dark:text-gray-500 text-center py-8">
                No feedback received yet.
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {feedbacks.map(fb => (
                  <div key={fb._id} className="p-4 rounded-lg bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-700 flex flex-col gap-2">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-1 text-xs font-bold uppercase rounded ${
                          fb.type === 'bug' ? 'bg-red-500/10 text-red-500' : 
                          fb.type === 'feature' ? 'bg-blue-500/10 text-blue-500' : 
                          'bg-slate-500/10 text-slate-500'
                        }`}>
                          {fb.type}
                        </span>
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-700 dark:text-gray-300 leading-none">{fb.username}</span>
                          {fb.email && <span className="text-xs text-slate-500 mt-0.5">{fb.email}</span>}
                        </div>
                        <span className="text-xs text-slate-400 dark:text-gray-500 self-start">{new Date(fb.createdAt).toLocaleString()}</span>
                      </div>
                      <span className={`px-2 py-1 text-xs font-bold uppercase rounded ${
                        fb.status === 'new' ? 'bg-yellow-500/10 text-yellow-500' : 
                        fb.status === 'reviewed' ? 'bg-purple-500/10 text-purple-500' : 
                        'bg-green-500/10 text-green-500'
                      }`}>
                        {fb.status}
                      </span>
                    </div>
                    <p className="text-slate-800 dark:text-gray-100 whitespace-pre-wrap mt-2">{fb.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
