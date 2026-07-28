import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout';

export default function Rules() {
  const navigate = useNavigate();

  return (
    <PageLayout title="How to Play">
      <div className="w-full space-y-12 pb-12">
        {/* Video Placeholder Area */}
          <div className="w-full aspect-video bg-slate-200 dark:bg-black rounded-2xl border-2 border-dashed border-slate-300 dark:border-gray-700 flex flex-col items-center justify-center text-center p-6 group cursor-pointer hover:border-green-500/50 transition-colors relative overflow-hidden">
            {/* Play Button Icon */}
            <div className="w-20 h-20 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-green-500/30 transition-all z-10">
              <svg className="w-10 h-10 ml-2" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-slate-700 dark:text-gray-300 z-10">Video Tutorial Coming Soon</h3>
            <p className="text-slate-400 dark:text-gray-500 mt-2 z-10 max-w-sm">
              We'll embed a quick 1-minute YouTube tutorial right here to get you up to speed instantly.
            </p>
            {/* ambient glow in the placeholder */}
            <div className="absolute inset-0 bg-gradient-to-t from-green-500/5 to-transparent pointer-events-none" />
          </div>

          {/* Simple Step-by-Step Instructions */}
          <div className="space-y-8">
            <div className="flex items-start gap-5">
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-gray-300 flex items-center justify-center shrink-0 font-black border border-slate-200 dark:border-white/10 text-lg shadow-inner">1</div>
              <div>
                <strong className="text-xl text-slate-900 dark:text-white block mb-1 font-bold">The Secret Word</strong>
                <p className="text-slate-500 dark:text-gray-400 text-sm sm:text-base md:text-lg leading-relaxed">
                  Everyone receives the same secret word. Except for one person... <strong className="text-green-400 font-bold">The Chameleon!</strong> They have no idea what the word is.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-5">
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-gray-300 flex items-center justify-center shrink-0 font-black border border-slate-200 dark:border-white/10 text-lg shadow-inner">2</div>
              <div>
                <strong className="text-xl text-slate-900 dark:text-white block mb-1 font-bold">Give a Clue</strong>
                <p className="text-slate-500 dark:text-gray-400 text-sm sm:text-base md:text-lg leading-relaxed">
                  Take turns saying just <strong className="text-slate-900 dark:text-white">one single word</strong> related to the secret word. This proves you know it!
                </p>
              </div>
            </div>

            <div className="flex items-start gap-5">
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-gray-300 flex items-center justify-center shrink-0 font-black border border-slate-200 dark:border-white/10 text-lg shadow-inner">3</div>
              <div>
                <strong className="text-xl text-slate-900 dark:text-white block mb-1 font-bold">Blend In</strong>
                <p className="text-slate-500 dark:text-gray-400 text-sm sm:text-base md:text-lg leading-relaxed">
                  If you are the Chameleon, listen closely to what everyone else is saying and try to blend in without getting caught.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-5">
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-gray-300 flex items-center justify-center shrink-0 font-black border border-slate-200 dark:border-white/10 text-lg shadow-inner">4</div>
              <div>
                <strong className="text-xl text-slate-900 dark:text-white block mb-1 font-bold">Vote 'em Out!</strong>
                <p className="text-slate-500 dark:text-gray-400 text-sm sm:text-base md:text-lg leading-relaxed">
                  Vote on who you think is lying. If the Chameleon gets caught, they get one final chance to guess the secret word and steal the win!
                </p>
              </div>
            </div>
          </div>

          {/* Call to Action Button */}
          <div className="pt-8 border-t border-slate-200 dark:border-white/10 flex justify-center mt-8">
            <button
              onClick={() => navigate('/')}
              className="px-10 py-5 w-full md:w-auto bg-green-500 hover:bg-green-400 text-slate-950 font-black text-lg md:text-xl rounded-2xl shadow-[0_0_30px_rgba(34,197,94,0.3)] hover:shadow-[0_0_50px_rgba(74,222,128,0.5)] transition-all transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3 uppercase tracking-wide"
            >
              Ready? Let's Try it Out!
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
          </div>

      </div>
    </PageLayout>
  );
}
