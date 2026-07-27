import PageLayout from '../components/PageLayout';

export default function About() {
  return (
    <PageLayout title="About Chameleons" fullWidth>
      <div className="w-full flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 w-full">
          {/* Left Column: About Chameleons */}
          <div className="flex flex-col text-left">
            <div className="space-y-4 text-base md:text-lg text-slate-700 dark:text-gray-300 font-light leading-relaxed mb-12">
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

            <h3 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white uppercase tracking-wider mb-6">
              Special Thanks To
            </h3>
            <ul className="list-none space-y-3 text-base md:text-lg text-slate-700 dark:text-gray-300 font-light">
              <li className="flex items-start gap-2">
                <span className="text-slate-400 mt-1">▪</span>
                <span><strong className="font-bold text-slate-900 dark:text-white">Alisha</strong> — the architect behind our database and the eye that perfected every pixel!</span>
              </li>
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
          <div className="flex flex-col gap-12 lg:pl-8">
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

          {/* Alisha — Contributor Card */}
          <div className="flex flex-row gap-6 items-center lg:items-start">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl bg-purple-500/10 flex-shrink-0 flex items-center justify-center border border-purple-500/30 overflow-hidden relative shadow-lg">
              <svg className="w-12 h-12 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>

            <div className="flex flex-col">
              <h4 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-wider mb-1 flex items-center gap-2">
                Alisha
                <span className="flex items-center text-[22px]">
                  <span>🇳🇵</span>
                  <span className="-ml-1.5">🇮🇳</span>
                  <span>🇺🇸</span>
                </span>
              </h4>
              <p className="text-sm md:text-base font-medium text-slate-600 dark:text-gray-400 mb-4">
                Database &amp; Design Polish
              </p>
              <a href="#" className="text-sm md:text-base text-slate-500 hover:text-purple-500 dark:text-gray-400 dark:hover:text-purple-400 transition-colors flex items-center gap-2 font-medium underline underline-offset-4 w-fit">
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


        </div>
      </div>

        {/* Footer Area */}
        <div className="w-full max-w-2xl mx-auto text-center pt-6 mt-8 border-t border-slate-200 dark:border-white/5 flex flex-col gap-3">
          <p className="text-xs font-medium text-gray-600 tracking-widest">VERSION 2.2.0</p>
        </div>
      </div>
    </PageLayout>
  );
}
