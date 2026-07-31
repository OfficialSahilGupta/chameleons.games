import { useState } from 'react';
import PageLayout from '../components/PageLayout';
import { useAuthStore } from '../store/authStore';

export default function About() {
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackType, setFeedbackType] = useState('bug');
  const [feedbackEmail, setFeedbackEmail] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { user } = useAuthStore();

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackMessage.trim()) return;
    setSubmitting(true);
    try {
      // Get base URL from environment or fallback to localhost
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4001';
      const res = await fetch(`${baseUrl}/api/feedback`, { credentials: 'include', 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: feedbackType,
          message: feedbackMessage,
          email: feedbackEmail,
          username: user?.username || 'Guest',
          userId: user?.id || null
        })
      });
      if (res.ok) {
        setSubmitted(true);
        setTimeout(() => {
          setShowFeedbackModal(false);
          setSubmitted(false);
          setFeedbackMessage('');
          setFeedbackEmail('');
          setFeedbackType('bug');
        }, 2000);
      }
    } catch (err) {
      console.error('Feedback submission error:', err);
    }
    setSubmitting(false);
  };

  return (
    <PageLayout title="About Chameleons" fullWidth>
      <div className="w-full flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 w-full">
          {/* Left Column: About Chameleons */}
          <div className="flex flex-col text-left">
            <div className="space-y-4 text-sm sm:text-base md:text-lg text-slate-700 dark:text-gray-300 font-light leading-relaxed mb-12">
              <p>
                Chameleons is a fast-paced game of deception.
              </p>
              <p>
                One secret word. One player who has no idea what it is. Can you blend in with the crowd, or will your friends sniff out the imposter? Get ready for a hilarious battle of wits, wild accusations, and broken trust!
              </p>
              <p>
                This project started because I wanted a party game that brings everyone into the conversation. Over time, it has evolved into the unique experience you see today. We hope you enjoy the game!
              </p>
              <p>
                Chameleons is 100% free! No ads, no fees, nothing!
              </p>
            </div>

            <h3 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white uppercase tracking-wider mb-6">
              Special Thanks To
            </h3>
            <ul className="list-none space-y-3 text-sm sm:text-base md:text-lg text-slate-700 dark:text-gray-300 font-light">
              <li className="flex items-start gap-2">
                <span className="text-slate-400 mt-1">▪</span>
                <span><strong className="font-bold text-slate-900 dark:text-white">Sumit</strong> — for helping me test the game!</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-slate-400 mt-1">▪</span>
                <span><strong className="font-bold text-slate-900 dark:text-white">My friends</strong> — for endless playtesting and support!</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-slate-400 mt-1">▪</span>
                <span><strong className="font-bold text-slate-900 dark:text-white">You</strong> — for checking out the game!</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-slate-400 mt-1">▪</span>
                <span>... and all other testers and supporters!</span>
              </li>
            </ul>
          </div>

          {/* Right Column: About the Creator & Support */}
          <div className="flex flex-col gap-8 lg:gap-12 lg:pl-8">
            <div className="flex flex-row gap-6 items-center lg:items-start">
              {/* Picture Placeholder (Square with rounded corners) */}
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl bg-green-500/10 flex-shrink-0 flex items-center justify-center border border-green-500/30 overflow-hidden relative shadow-lg">
                <svg className="w-12 h-12 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              
              <div className="flex flex-col">
                <h4 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-wider mb-1 flex items-center gap-2">
                  Sahil
                  <span className="flex items-center text-[22px]">
                    <span>🇳🇵</span>
                    <span className="-ml-1.5">🇮🇳</span>
                  </span>
                </h4>
                <p className="text-sm md:text-base font-medium text-slate-600 dark:text-gray-400 mb-4">
                  Design and Development
                </p>
                <a href="#" className="text-sm md:text-base text-slate-500 hover:text-green-500 dark:text-gray-400 dark:hover:text-green-400 transition-colors flex items-center gap-2 font-medium underline underline-offset-4 w-fit">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg>
                  Website
                </a>
              </div>
            </div>

          {/* Support Us */}
          <div className="flex flex-col mt-2">
            <h3 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-wider mb-6">
              Support Us
            </h3>
            <button
              onClick={() => window.open('/support', '_self')}
              className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-3 transition-colors shadow-lg hover:shadow-xl w-full sm:w-auto max-w-[240px]"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" fill="currentColor" fillOpacity="0.3" />
                <line x1="6" y1="2" x2="6" y2="4" />
                <line x1="10" y1="2" x2="10" y2="4" />
                <line x1="14" y1="2" x2="14" y2="4" />
              </svg>
              <span className="text-lg">Buy me a coffee</span>
            </button>
          </div>

          {/* Feedback */}
          <div className="flex flex-col mt-8 lg:mt-10">
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white uppercase tracking-wider mb-4 flex items-center gap-3">
              Feedback
              <svg className="w-6 h-6 sm:w-8 sm:h-8 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </h3>
            <p className="text-sm md:text-base text-slate-600 dark:text-gray-400 font-medium leading-relaxed mb-5 max-w-[320px]">
              Found a bug? Have a brilliant idea? We'd love to hear from you. Your thoughts help shape the game!
            </p>
            <button
              onClick={() => setShowFeedbackModal(true)}
              className="bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-gray-300 font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-3 transition-colors w-full sm:w-auto max-w-[240px]"
            >
              <span className="text-base tracking-wide">Share Feedback</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
            </button>
          </div>
        </div>
      </div>

        {/* Footer Area */}
        <div className="w-full max-w-2xl mx-auto text-center pt-6 mt-8 border-t border-slate-200 dark:border-white/5 flex flex-col gap-3">
          <p className="text-xs font-medium text-gray-600 tracking-widest">VERSION 2.2.0</p>
        </div>
      </div>

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm animate-fade-in" onClick={() => !submitting && setShowFeedbackModal(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 shadow-2xl p-6 animate-in zoom-in-95 duration-200">
            <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-wider mb-2">Send Feedback</h3>
            <p className="text-sm text-slate-500 dark:text-gray-400 mb-6">Let us know what you think!</p>
            
            {submitted ? (
              <div className="flex flex-col items-center justify-center py-8 text-green-500">
                <svg className="w-12 h-12 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                <p className="text-lg font-bold">Thank you!</p>
              </div>
            ) : (
              <form onSubmit={handleFeedbackSubmit} className="flex flex-col gap-4">
                <div className="flex gap-2">
                  {(['bug', 'feature', 'other']).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFeedbackType(t)}
                      className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest rounded-lg border transition-colors ${
                        feedbackType === t 
                          ? 'bg-green-500/10 border-green-500 text-green-500' 
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-white/10 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <input
                  type="email"
                  value={feedbackEmail}
                  onChange={(e) => setFeedbackEmail(e.target.value)}
                  placeholder="Your email (optional)"
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-green-500 dark:text-white"
                />
                <textarea
                  value={feedbackMessage}
                  onChange={(e) => setFeedbackMessage(e.target.value)}
                  placeholder="Tell us what's on your mind..."
                  className="w-full h-32 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-green-500 resize-none dark:text-white"
                  required
                />
                <div className="flex justify-end gap-3 mt-2">
                  <button
                    type="button"
                    onClick={() => setShowFeedbackModal(false)}
                    className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-700 dark:hover:text-white transition-colors"
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !feedbackMessage.trim()}
                    className="px-6 py-2 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white text-sm font-bold rounded-lg transition-colors"
                  >
                    {submitting ? 'Sending...' : 'Send'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </PageLayout>
  );
}
