import PageLayout from '../components/PageLayout';

export default function Rules() {
  return (
    <PageLayout title="How to Play">
      <div className="bg-slate-900 border border-green-500/30 rounded-3xl shadow-[0_0_50px_rgba(34,197,94,0.1)] overflow-hidden">
        <div className="p-8 md:p-12 space-y-10">
          
          <div className="flex items-start gap-6">
            <div className="w-12 h-12 rounded-full bg-green-500/10 text-green-400 flex items-center justify-center shrink-0 font-black border border-green-500/30 text-xl shadow-[0_0_15px_rgba(34,197,94,0.2)]">1</div>
            <div>
              <strong className="text-xl text-white block mb-2 font-black tracking-wide uppercase">The Secret Word</strong>
              <p className="text-gray-400 text-lg leading-relaxed">
                Everyone in the room receives a secret word, except for one person: <strong className="text-green-500 font-bold">The Chameleon</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-6">
            <div className="w-12 h-12 rounded-full bg-green-500/10 text-green-400 flex items-center justify-center shrink-0 font-black border border-green-500/30 text-xl shadow-[0_0_15px_rgba(34,197,94,0.2)]">2</div>
            <div>
              <strong className="text-xl text-white block mb-2 font-black tracking-wide uppercase">Prove You Know It</strong>
              <p className="text-gray-400 text-lg leading-relaxed">
                Going around the room, each player says exactly <strong className="text-white">one word</strong> related to the secret word to prove they aren't the Chameleon.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-6">
            <div className="w-12 h-12 rounded-full bg-green-500/10 text-green-400 flex items-center justify-center shrink-0 font-black border border-green-500/30 text-xl shadow-[0_0_15px_rgba(34,197,94,0.2)]">3</div>
            <div>
              <strong className="text-xl text-white block mb-2 font-black tracking-wide uppercase">Blend In</strong>
              <p className="text-gray-400 text-lg leading-relaxed">
                If you are the Chameleon, listen carefully to the other words, figure out the secret word, and say something convincing to blend in!
              </p>
            </div>
          </div>

          <div className="flex items-start gap-6">
            <div className="w-12 h-12 rounded-full bg-green-500/10 text-green-400 flex items-center justify-center shrink-0 font-black border border-green-500/30 text-xl shadow-[0_0_15px_rgba(34,197,94,0.2)]">4</div>
            <div>
              <strong className="text-xl text-white block mb-2 font-black tracking-wide uppercase">Vote & Reveal</strong>
              <p className="text-gray-400 text-lg leading-relaxed">
                After everyone speaks, the group votes on who they think is the Chameleon. If the Chameleon is caught, they have one final chance to steal the win by guessing the secret word!
              </p>
            </div>
          </div>

        </div>
      </div>
    </PageLayout>
  );
}
