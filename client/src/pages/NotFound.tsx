import { Link } from 'react-router-dom';
import PageLayout from '../components/PageLayout';

export default function NotFound() {
  return (
    <PageLayout>
      <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-8xl md:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-amber-500 drop-shadow-sm mb-4">
          404
        </h1>
        
        <h2 className="text-3xl md:text-4xl font-bold text-slate-800 dark:text-white mb-6">
          The Chameleon Escaped!
        </h2>
        
        <p className="text-lg md:text-xl text-slate-600 dark:text-slate-400 max-w-lg mb-10">
          We couldn't find the page you're looking for. It might have been moved, deleted, or you might have mistyped the URL.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4">
          <Link 
            to="/"
            className="px-8 py-4 bg-green-500 hover:bg-green-400 text-white font-bold rounded-2xl shadow-[0_0_20px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-1 active:scale-95"
          >
            Go Home
          </Link>
          <Link 
            to="/lobby"
            className="px-8 py-4 bg-slate-800 hover:bg-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold rounded-2xl shadow-lg transition-all hover:-translate-y-1 active:scale-95"
          >
            Back to Lobby
          </Link>
        </div>
      </div>
    </PageLayout>
  );
}
