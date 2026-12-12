import { useEffect, useState } from 'react';
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from 'lucide-react';
import Avatar from './Avatar';
import { useSocket } from '../context/SocketContext';

export default function CallModal() {
  const {
    incomingCall,
    activeCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endActiveCall,
  } = useSocket();

  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (activeCall?.status !== 'connected' || !activeCall?.startedAt) {
      setElapsed(0);
      return;
    }
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - activeCall.startedAt) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeCall?.status, activeCall?.startedAt]);

  if (!incomingCall && !activeCall) return null;

  const formatDuration = (secs) => {
    const mins = String(Math.floor(secs / 60)).padStart(2, '0');
    const rem = String(secs % 60).padStart(2, '0');
    return `${mins}:${rem}`;
  };

  if (incomingCall) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
        <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center shadow-2xl">
          <div className="relative inline-flex mb-5">
            <span className="absolute -inset-2 rounded-full bg-brand-500/30 animate-ping" />
            <Avatar
              src={incomingCall.fromUser?.profilePicture}
              name={incomingCall.fromUser?.name}
              size="xl"
            />
          </div>
          <h3 className="text-xl font-bold text-white mb-1">
            {incomingCall.fromUser?.name}
          </h3>
          <p className="text-sm text-brand-400 font-medium mb-8">
            Incoming {incomingCall.callType === 'video' ? 'Video' : 'Voice'} Call...
          </p>
          <div className="flex items-center justify-center gap-6">
            <button
              type="button"
              onClick={rejectIncomingCall}
              className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg transition"
              title="Decline"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={acceptIncomingCall}
              className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-lg transition animate-bounce"
              title="Accept"
            >
              <Phone className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-slate-900 to-[#0B0F19] border border-slate-800 p-8 text-center shadow-2xl">
        <div className="mb-5 flex justify-center">
          <div className="relative">
            {activeCall.status === 'ringing' && (
              <span className="absolute -inset-2 rounded-full bg-accent-500/30 animate-ping" />
            )}
            <Avatar
              src={activeCall.targetUser?.profilePicture}
              name={activeCall.targetUser?.name}
              size="xl"
            />
          </div>
        </div>

        <h3 className="text-xl font-bold text-white mb-1">
          {activeCall.targetUser?.name}
        </h3>
        <p className="text-sm text-slate-400 mb-2">
          {activeCall.callType === 'video' ? 'CHATWAVE Video Call' : 'CHATWAVE Voice Call'}
        </p>
        <p className="text-xs font-mono font-semibold text-emerald-400 mb-8">
          {activeCall.status === 'connected'
            ? formatDuration(elapsed)
            : 'Ringing...'}
        </p>

        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition ${
              muted
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                : 'bg-slate-800 hover:bg-slate-700 text-white'
            }`}
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {activeCall.callType === 'video' && (
            <button
              type="button"
              onClick={() => setCameraOff((c) => !c)}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition ${
                cameraOff
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
              title={cameraOff ? 'Turn Camera On' : 'Turn Camera Off'}
            >
              {cameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
            </button>
          )}

          <button
            type="button"
            onClick={endActiveCall}
            className="w-14 h-12 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg transition"
            title="End Call"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
