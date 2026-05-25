import { Lock } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';
import { motion } from 'framer-motion';

export function AdminAuth() {
  const handleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-natural-bg flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20">
        <div className="absolute -top-20 -left-20 w-96 h-96 bg-natural-sidebar rounded-full blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[1px] bg-gradient-to-r from-transparent via-natural-border to-transparent" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-[48px] shadow-2xl p-12 border border-natural-border text-center space-y-10 relative z-10"
      >
        <div className="space-y-2">
          <h1 className="text-4xl font-serif italic font-bold tracking-tight text-natural-primary">
            Ladies Corner
          </h1>
          <p className="text-[10px] uppercase tracking-[0.2em] text-natural-secondary font-bold">Administrator Portal</p>
        </div>

        <div className="p-8 bg-natural-sidebar/50 rounded-[32px] border border-natural-border/50 text-[13px] text-natural-primary/80 leading-relaxed font-medium italic">
          \"Experience refined management of the boutique catalogue. Authorized access granted only to verified sanctuary managers.\"
        </div>

        <div className="space-y-6">
          <button 
            onClick={handleLogin}
            className="w-full h-[64px] bg-natural-primary text-white rounded-full font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-4 hover:opacity-90 shadow-2xl shadow-natural-primary/20 transition-all active:scale-[0.98]"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" className="w-5 h-5 bg-white rounded-full p-0.5" />
            Sign in with Google
          </button>
          
          <p className="text-[10px] text-natural-secondary uppercase tracking-widest font-bold flex items-center justify-center gap-2">
            <Lock size={12} />
            Secure Authentication Layer
          </p>
        </div>

        <div className="pt-4 flex justify-center gap-2">
           <div className="w-1.5 h-1.5 rounded-full bg-natural-border" />
           <div className="w-1.5 h-1.5 rounded-full bg-natural-primary/40" />
           <div className="w-1.5 h-1.5 rounded-full bg-natural-border" />
        </div>
      </motion.div>
    </div>
  );
}
