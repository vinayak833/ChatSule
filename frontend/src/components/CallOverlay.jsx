import { useEffect, useRef, useState } from "react";
import { useCallStore } from "../store/callStore.js";
import { useAuthStore } from "../store/authStore.js";
import { getAnimalAvatar } from "../utils/avatar.js";
import { 
  Phone, 
  PhoneOff, 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Lock, 
  Volume2, 
  Maximize2,
  Minimize2,
  Sparkles,
  Loader2
} from "lucide-react";

export default function CallOverlay() {
  const {
    callState,
    callType,
    caller,
    receiver,
    isMuted,
    isCameraOff,
    connectionStatus,
    iceState,
    hasTurnServer,
    isRemoteVideoLive,
    errorMessage,
    localStream,
    remoteStream,
    callDuration,
    acceptCall,
    rejectCall,
    toggleMute,
    toggleCamera,
    endCall
  } = useCallStore();

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isAutoplayMuted, setIsAutoplayMuted] = useState(false);
  const [hasVideoFrames, setHasVideoFrames] = useState(false);

  const activePeer = callState === "ringing_incoming" ? caller : receiver;
  const isIceConnected = iceState === "connected" || iceState === "completed";
  const isRemoteVideoVisible = hasVideoFrames || (isRemoteVideoLive && isIceConnected);

  // Format call duration: HH:MM:SS or MM:SS
  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    const minStr = mins.toString().padStart(2, "0");
    const secStr = secs.toString().padStart(2, "0");

    if (hrs > 0) {
      return `${hrs.toString().padStart(2, "0")}:${minStr}:${secStr}`;
    }
    return `${minStr}:${secStr}`;
  };

  const playRemoteMedia = async (videoEl) => {
    if (!videoEl) return;
    try {
      videoEl.muted = false;
      await videoEl.play();
      setIsAutoplayMuted(false);
    } catch (err) {
      // Mobile browsers often block unmuted autoplay; start muted so video renders immediately
      console.warn("Remote autoplay blocked unmuted, retrying muted:", err?.message);
      try {
        videoEl.muted = true;
        await videoEl.play();
        setIsAutoplayMuted(true);
      } catch (mutedErr) {
        console.warn("Remote muted playback also blocked:", mutedErr?.message);
      }
    }
  };

  // Bind local stream
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
      localVideoRef.current.play?.().catch((err) => console.log("Local video autoplay caught:", err));
    }
  }, [localStream, isCameraOff, callState]);

  // Bind remote stream
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      if (remoteVideoRef.current.srcObject !== remoteStream) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      playRemoteMedia(remoteVideoRef.current);
    } else if (!remoteStream) {
      setIsAutoplayMuted(false);
      setHasVideoFrames(false);
    }
  }, [remoteStream, callState]);

  useEffect(() => {
    if (callState === "idle") {
      setHasVideoFrames(false);
      setIsAutoplayMuted(false);
    }
  }, [callState]);

  if (callState === "idle") return null;

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-2xl z-50 flex flex-col items-center justify-between p-3 sm:p-6 text-slate-100 font-sans select-none animate-in fade-in duration-200">
      
      {/* Top Bar: Connection details / Encryption badge */}
      <div className="w-full max-w-4xl flex items-center justify-between gap-2 bg-slate-900/80 border border-white/15 rounded-2xl px-3 py-2.5 sm:px-5 sm:py-3.5 backdrop-blur-xl shadow-xl">
        <div className="flex items-center gap-1.5 sm:gap-2 text-indigo-400 text-[11px] sm:text-xs font-bold tracking-wide uppercase min-w-0">
          <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-pulse shrink-0" />
          <span className="truncate">{callType === "video" ? "HD Video Link" : "Secure Voice Link"}</span>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-300 font-medium shrink-0">
          <Lock className="h-3.5 w-3.5 text-emerald-400" />
          <span className="hidden sm:inline text-[10px] text-emerald-400 font-bold uppercase tracking-widest">End-to-End Encrypted</span>
        </div>

        <div className="text-[11px] sm:text-xs font-mono text-white bg-slate-800/90 px-2.5 sm:px-3 py-1 rounded-full border border-white/15 shrink-0">
          {callState === "connected" && isIceConnected ? formatDuration(callDuration) : connectionStatus}
        </div>
      </div>

      {/* Main content viewport */}
      <div className="flex-1 w-full max-w-4xl flex items-center justify-center my-3 sm:my-6 relative overflow-hidden rounded-3xl border border-white/15 bg-slate-900/75 shadow-2xl backdrop-blur-xl">
        
        {/* Error Notification Alert */}
        {errorMessage && (
          <div className="absolute top-4 left-4 right-4 bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs py-3 px-4 rounded-xl text-center z-40 backdrop-blur-sm shadow-lg">
            {errorMessage}
          </div>
        )}

        {/* 1. RINGING INCOMING STATE */}
        {callState === "ringing_incoming" && (
          <div className="flex flex-col items-center text-center space-y-6 z-10 p-8">
            <div className="relative">
              {/* Outer pulsing ring wave */}
              <div className="absolute -inset-4 rounded-full bg-indigo-500/10 animate-ping" />
              <div className="absolute -inset-10 rounded-full bg-indigo-500/5 animate-pulse" />
              <img
                src={activePeer?.avatar || getAnimalAvatar(activePeer?.name)}
                alt={activePeer?.name}
                className="h-28 w-28 rounded-full border-4 border-indigo-500 shadow-2xl object-cover relative z-10"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="space-y-1 relative z-10">
              <h2 className="text-xl font-bold tracking-tight text-white">{activePeer?.name}</h2>
              <p className="text-sm text-indigo-300 animate-pulse font-medium">Incoming {callType} call...</p>
            </div>
          </div>
        )}

        {/* 2. RINGING OUTGOING STATE */}
        {callState === "ringing_outgoing" && (
          <div className="flex flex-col items-center text-center space-y-6 z-10 p-8">
            <div className="relative">
              <div className="absolute -inset-4 rounded-full bg-indigo-500/10 animate-pulse" />
              <img
                src={activePeer?.avatar || getAnimalAvatar(activePeer?.name)}
                alt={activePeer?.name}
                className="h-28 w-28 rounded-full border-4 border-slate-700 shadow-2xl object-cover relative z-10"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="space-y-1 relative z-10">
              <h2 className="text-xl font-bold tracking-tight text-white">{activePeer?.name}</h2>
              <p className="text-sm text-slate-400 font-medium">Calling & Ringing...</p>
            </div>
          </div>
        )}

        {/* 3. CONNECTED STATE */}
        {callState === "connected" && (
          <div className="absolute inset-0 flex items-center justify-center">
            
            {/* VIDEO CALL MODE */}
            {callType === "video" ? (
              <div className="w-full h-full relative bg-black">
                
                {/* Main Remote Video Stream */}
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  onLoadedMetadata={(e) => {
                    playRemoteMedia(e.currentTarget);
                    if (e.currentTarget.videoWidth > 0) setHasVideoFrames(true);
                  }}
                  onPlaying={(e) => {
                    if (e.currentTarget.videoWidth > 0) setHasVideoFrames(true);
                  }}
                  onResize={(e) => {
                    if (e.currentTarget.videoWidth > 0) setHasVideoFrames(true);
                  }}
                  className={`w-full h-full ${isFullscreen ? "object-contain" : "object-cover"} transition-all duration-300`}
                />

                {isAutoplayMuted && (
                  <button
                    type="button"
                    onClick={() => playRemoteMedia(remoteVideoRef.current)}
                    className="absolute top-4 left-4 flex items-center gap-2 bg-amber-500/90 hover:bg-amber-500 text-slate-950 text-xs font-bold px-3.5 py-2 rounded-xl shadow-lg cursor-pointer z-30 btn-spring"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Tap to Unmute Audio</span>
                  </button>
                )}

                {!isRemoteVideoVisible && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-xs z-10 space-y-3.5 px-5 pb-28 sm:pb-0 select-none">
                    <div className="relative">
                      <div className="absolute -inset-4 rounded-full bg-indigo-500/20 animate-ping" />
                      <img
                        src={activePeer?.avatar || getAnimalAvatar(activePeer?.name)}
                        alt={activePeer?.name}
                        className="h-20 w-20 sm:h-24 sm:w-24 rounded-full border-2 border-indigo-500/60 shadow-2xl object-cover relative z-10"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="text-center space-y-1.5 z-10 max-w-xs sm:max-w-sm">
                      <h3 className="text-base font-bold text-white tracking-tight">{activePeer?.name}</h3>
                      <div className="flex items-center justify-center gap-2 text-xs text-indigo-300">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>{isIceConnected ? "Waiting for peer camera stream..." : "Connecting video link..."}</span>
                      </div>
                      {callDuration >= 6 && !isIceConnected && (
                        <p className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2 mt-2 leading-relaxed">
                          {hasTurnServer
                            ? "Negotiating relay connection across networks..."
                            : "Cellular 4G/5G NAT blocked direct P2P video. Add TURN relay credentials in Render or switch both devices to Wi-Fi."}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Local Picture-in-Picture Floating Video */}
                <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 w-24 h-36 sm:w-32 sm:h-44 md:w-40 md:h-56 bg-slate-900 border border-slate-700/80 rounded-2xl overflow-hidden shadow-2xl z-30 group cursor-pointer">
                  {isCameraOff ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-800 text-slate-400 text-[10px] font-bold p-2 text-center">
                      <VideoOff className="h-5 w-5 mb-1.5 text-slate-500" />
                      <span>Camera Off</span>
                    </div>
                  ) : (
                    <video
                      ref={localVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover [transform:scaleX(-1)]"
                    />
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-bold text-white uppercase tracking-wider">
                    Your Stream
                  </div>
                </div>

                {/* Fullscreen Toggle Action */}
                <button
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="absolute top-4 right-4 bg-slate-900/80 hover:bg-slate-800 text-slate-300 p-2.5 rounded-xl border border-slate-800 backdrop-blur shadow-lg transition cursor-pointer z-20"
                  title={isFullscreen ? "Exit Fullscreen" : "Fullscreen View"}
                >
                  {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>

                {/* Overlay indicators on the video display */}
                {isMuted && (
                  <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-rose-500/80 text-white text-xs font-bold px-3 py-1.5 rounded-xl border border-rose-600 backdrop-blur shadow-lg">
                    <MicOff className="h-3.5 w-3.5" />
                    <span>MUTED</span>
                  </div>
                )}
              </div>
            ) : (
              /* VOICE CALL MODE */
              <div className="flex flex-col items-center justify-center space-y-6 p-8">
                {/* Beautiful active equalizer-like rings */}
                <div className="relative">
                  <div className="absolute -inset-4 rounded-full bg-emerald-500/10 animate-ping" />
                  <div className="absolute -inset-10 rounded-full bg-emerald-500/5 animate-pulse" />
                  
                  <img
                    src={activePeer?.avatar || getAnimalAvatar(activePeer?.name)}
                    alt={activePeer?.name}
                    className="h-32 w-32 rounded-full border-4 border-emerald-500 shadow-2xl object-cover relative z-10"
                    referrerPolicy="no-referrer"
                  />
                  
                  {isMuted && (
                    <div className="absolute -bottom-1 -right-1 bg-rose-500 border-2 border-slate-950 p-2 rounded-full text-white z-20 shadow-lg">
                      <MicOff className="h-4 w-4" />
                    </div>
                  )}
                </div>

                <div className="text-center space-y-1.5">
                  <h2 className="text-xl font-bold tracking-tight text-white">{activePeer?.name}</h2>
                  <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-400 font-semibold tracking-wider uppercase bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-1 rounded-full">
                    <Volume2 className="h-3.5 w-3.5 animate-bounce" />
                    <span>Voice Link Connected</span>
                  </div>
                </div>

                {isAutoplayMuted && (
                  <button
                    type="button"
                    onClick={() => playRemoteMedia(remoteVideoRef.current)}
                    className="flex items-center gap-2 bg-amber-500/90 hover:bg-amber-500 text-slate-950 text-xs font-bold px-3.5 py-2 rounded-xl shadow-lg cursor-pointer btn-spring"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Tap to Unmute Audio</span>
                  </button>
                )}

                {/* Hidden Audio element to bind stream for voice mode */}
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  onLoadedMetadata={(e) => playRemoteMedia(e.currentTarget)}
                  className="hidden"
                />
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="hidden"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Bar: Action buttons and controllers */}
      <div className="w-full max-w-md bg-slate-900/85 border border-white/15 rounded-full px-4 py-3 sm:px-6 sm:py-4 backdrop-blur-2xl shadow-2xl flex items-center justify-center gap-3 sm:gap-6">
        
        {/* INCOMING ACTION CALLPAD */}
        {callState === "ringing_incoming" ? (
          <>
            <button
              onClick={rejectCall}
              className="flex-1 flex flex-col items-center justify-center gap-2 p-3 rounded-2xl bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20 transition cursor-pointer btn-spring"
            >
              <div className="h-11 w-11 rounded-full bg-rose-600 flex items-center justify-center shadow-lg">
                <PhoneOff className="h-5 w-5 text-white" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider">Decline</span>
            </button>

            <button
              onClick={acceptCall}
              className="flex-1 flex flex-col items-center justify-center gap-2 p-3 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white border border-emerald-500/20 transition cursor-pointer btn-spring"
            >
              <div className="h-11 w-11 rounded-full bg-emerald-600 flex items-center justify-center shadow-lg animate-bounce">
                <Phone className="h-5 w-5 text-white" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider">Accept</span>
            </button>
          </>
        ) : (
          /* CONNECTED / OUTGOING ACTION BAR */
          <>
            {/* Microphone Mute Toggle */}
            <button
              onClick={toggleMute}
              disabled={callState !== "connected"}
              className={`h-12 w-12 rounded-full flex items-center justify-center border transition cursor-pointer disabled:opacity-30 btn-spring ${
                isMuted
                  ? "bg-rose-500/25 border-rose-500 text-rose-400 hover:bg-rose-500/40"
                  : "bg-slate-800/90 border-white/15 text-white hover:bg-slate-700"
              }`}
              title={isMuted ? "Unmute Mic" : "Mute Mic"}
            >
              {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>

            {/* Video Camera Toggle (Only for Video Calls) */}
            {callType === "video" && (
              <button
                onClick={toggleCamera}
                disabled={callState !== "connected"}
                className={`h-12 w-12 rounded-full flex items-center justify-center border transition cursor-pointer disabled:opacity-30 btn-spring ${
                  isCameraOff
                    ? "bg-rose-500/25 border-rose-500 text-rose-400 hover:bg-rose-500/40"
                    : "bg-slate-800/90 border-white/15 text-white hover:bg-slate-700"
                }`}
                title={isCameraOff ? "Turn Video On" : "Turn Video Off"}
              >
                {isCameraOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
              </button>
            )}

            {/* End Call Button */}
            <button
              onClick={() => endCall(true)}
              className="h-12 px-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center gap-2 border border-rose-500 shadow-lg shadow-rose-950/50 hover:shadow-rose-900/50 transition cursor-pointer btn-spring"
              title="End Call"
            >
              <PhoneOff className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wider">End Call</span>
            </button>
          </>
        )}
      </div>

    </div>
  );
}
