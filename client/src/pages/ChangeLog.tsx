import PageLayout from '../components/PageLayout';

export default function ChangeLog() {
  return (
    <PageLayout title="Change Log">
      <div className="bg-slate-900 border border-green-500/30 rounded-3xl shadow-[0_0_50px_rgba(34,197,94,0.1)] p-8 md:p-12">
        <div className="space-y-12">
          
          <div className="relative pl-8 border-l-2 border-green-500">
            <div className="absolute -left-[11px] top-1 w-5 h-5 bg-green-500 rounded-full border-4 border-slate-900 shadow-[0_0_15px_rgba(34,197,94,0.5)]" />
            <h3 className="text-2xl md:text-3xl font-black text-white mb-2 tracking-wide">v2.0 - The Visual Overhaul</h3>
            <span className="text-sm font-bold text-green-400 uppercase tracking-widest block mb-6">July 26, 2026</span>
            <ul className="space-y-4 text-gray-300 text-lg">
              <li className="flex items-start gap-3">
                <span className="text-green-500 mt-1">✦</span> 
                <span>Added fully responsive Sidebar Navigation with beautiful dual-tone SVGs.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-green-500 mt-1">✦</span> 
                <span>Implemented Player Profiles directly in the Landing Page.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-green-500 mt-1">✦</span> 
                <span>Dedicated pages for Leaderboards, Change Logs, Rules, and Preferences.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-green-500 mt-1">✦</span> 
                <span>Brand new transparent favicon with edge refinement.</span>
              </li>
            </ul>
          </div>

          <div className="relative pl-8 border-l-2 border-gray-700">
            <div className="absolute -left-[11px] top-1 w-5 h-5 bg-gray-600 rounded-full border-4 border-slate-900" />
            <h3 className="text-2xl md:text-3xl font-black text-gray-400 mb-2 tracking-wide">v1.1 - Multiplayer Core</h3>
            <span className="text-sm font-bold text-gray-500 uppercase tracking-widest block mb-6">July 10, 2026</span>
            <ul className="space-y-4 text-gray-500 text-lg">
              <li className="flex items-start gap-3">
                <span className="text-gray-600 mt-1">✦</span> 
                <span>WebSockets integrated for real-time multiplayer synchronization.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-gray-600 mt-1">✦</span> 
                <span>Room creation and word category selection.</span>
              </li>
            </ul>
          </div>

        </div>
      </div>
    </PageLayout>
  );
}
