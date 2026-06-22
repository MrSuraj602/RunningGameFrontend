import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useGoogleMaps } from '../hooks/useGoogleMaps';
import { Coordinate } from '../types';
import { Play, Pause, Square, Award, AlertTriangle, RefreshCw } from 'lucide-react';

const MAP_DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#111827' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#111827' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6b7280' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1f2937' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#111827' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca3af' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#374151' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#1f2937' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#1e3a8a' }] }
];

// Helper to compute Haversine distance on frontend
function getHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Earth radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // meters
}

// Format duration to HH:MM:SS
function formatTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  const hStr = hours > 0 ? `${hours.toString().padStart(2, '0')}:` : '';
  const mStr = `${minutes.toString().padStart(2, '0')}:`;
  const sStr = seconds.toString().padStart(2, '0');
  
  return `${hStr}${mStr}${sStr}`;
}

export default function RunningPage() {
  const navigate = useNavigate();
  const isMapsLoaded = useGoogleMaps();

  // Map elements refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const polylineRef = useRef<google.maps.Polyline | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);

  // State variables
  const [runId, setRunId] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [distance, setDistance] = useState(0); // in km
  const [speed, setSpeed] = useState(0); // in km/h
  const [path, setPath] = useState<Coordinate[]>([]);
  const [readyToCapture, setReadyToCapture] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Modals status
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showFailureModal, setShowFailureModal] = useState(false);
  const [successData, setSuccessData] = useState<{ area: number; dist: number; time: string } | null>(null);
  const [finishing, setFinishing] = useState(false);

  // References to keep tracking variables
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const pathRef = useRef<Coordinate[]>([]);
  pathRef.current = path;

  // Initialize Run Session on Backend
  useEffect(() => {
    const initializeRun = async () => {
      try {
        const response = await api.post('/runs/start');
        setRunId(response.data.runId);
        setIsRunning(true);
        startTracking();
      } catch (err) {
        console.error('Failed to initialize run', err);
        alert('Could not establish run session with server. Returning to dashboard.');
        navigate('/dashboard');
      }
    };
    initializeRun();

    return () => {
      stopTracking();
    };
  }, []);

  // Timer effect
  useEffect(() => {
    if (isRunning && !isPaused) {
      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isPaused]);

  // Check loop closure on path change
  useEffect(() => {
    if (path.length >= 3) {
      const start = path[0];
      const end = path[path.length - 1];
      const distMeters = getHaversineDistance(start.lat, start.lng, end.lat, end.lng);
      setReadyToCapture(distMeters <= 50.0);
    } else {
      setReadyToCapture(false);
    }
  }, [path]);

  // Setup Google Map Polyline and map click mock points
  useEffect(() => {
    if (!isMapsLoaded || !mapContainerRef.current || mapInstanceRef.current) return;

    // Default center
    const center = path.length > 0 ? path[path.length - 1] : { lat: 37.7749, lng: -122.4194 };

    const map = new google.maps.Map(mapContainerRef.current, {
      center: center,
      zoom: 16,
      styles: MAP_DARK_STYLE,
      disableDefaultUI: true,
      zoomControl: false
    });

    mapInstanceRef.current = map;

    // Draw active path Polyline
    const polyline = new google.maps.Polyline({
      path: path,
      strokeColor: '#3B82F6',
      strokeOpacity: 0.9,
      strokeWeight: 4,
      map: map
    });

    polylineRef.current = polyline;

    // DEVELOPER HELP: Map Click to insert coordinates manually
    // This allows loop capturing tests from a desktop without physical movement.
    map.addListener('click', (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      const newPt = { lat: e.latLng.lat(), lng: e.latLng.lng() };
      handleNewCoordinate(newPt, 0); // simulated speed 0
    });
  }, [isMapsLoaded]);

  // Update Map Polyline and Markers on path change
  useEffect(() => {
    if (!polylineRef.current || !mapInstanceRef.current) return;

    // Update Polyline path
    polylineRef.current.setPath(path);

    // Update markers (Start Pin and current Location Pin)
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];

    const map = mapInstanceRef.current;

    if (path.length > 0) {
      // Start Marker (Green circle)
      const startMarker = new google.maps.Marker({
        position: path[0],
        map: map,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 6,
          fillColor: '#10B981',
          fillOpacity: 1,
          strokeColor: '#FFFFFF',
          strokeWeight: 1.5
        },
        title: 'Start Point'
      });
      markersRef.current.push(startMarker);

      // Current Marker (Blue pulsing circle)
      const currentMarker = new google.maps.Marker({
        position: path[path.length - 1],
        map: map,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#3B82F6',
          fillOpacity: 1,
          strokeColor: '#FFFFFF',
          strokeWeight: 2
        },
        title: 'Current Position'
      });
      markersRef.current.push(currentMarker);

      // Pan to current position
      map.panTo(path[path.length - 1]);
    }
  }, [path]);

  // Coordinate arrival processor
  const handleNewCoordinate = (coord: Coordinate, gpsSpeedMps: number | null) => {
    const currentPath = pathRef.current;
    
    // Ignore duplicates
    if (currentPath.length > 0) {
      const last = currentPath[currentPath.length - 1];
      if (last.lat === coord.lat && last.lng === coord.lng) return;
      
      // Calculate distance difference
      const stepMeters = getHaversineDistance(last.lat, last.lng, coord.lat, coord.lng);
      if (stepMeters < 1) return; // ignore sub-meter noise

      // Accumulate total distance (km)
      setDistance((prev) => prev + (stepMeters / 1000.0));
    }

    // Set speed (km/h)
    if (gpsSpeedMps !== null && gpsSpeedMps >= 0) {
      setSpeed(gpsSpeedMps * 3.6);
    } else if (currentPath.length > 0) {
      // Approximate fallback speed if not reported by GPS
      setSpeed(5.0); // constant jog
    } else {
      setSpeed(0.0);
    }

    setPath((prev) => [...prev, coord]);
  };

  // Start watchPosition Geolocation
  const startTracking = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser');
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const coord = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setGpsError(null);
        handleNewCoordinate(coord, position.coords.speed);
      },
      (error) => {
        console.warn('GPS Error code: ' + error.code, error.message);
        setGpsError('Weak GPS signal. Tracking might be delayed.');
      },
      options
    );
  };

  // Stop Geolocation watchPosition
  const stopTracking = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };

  const handlePause = () => {
    setIsPaused(true);
    stopTracking();
  };

  const handleResume = () => {
    setIsPaused(false);
    startTracking();
  };

  // Submit Run to Backend
  const handleFinish = async () => {
    if (!runId || path.length < 3) {
      alert('Not enough path points recorded. Please walk/run a bit further.');
      return;
    }

    setFinishing(true);
    stopTracking();

    try {
      const response = await api.post('/runs/end', {
        runId: runId,
        distance: distance,
        duration: seconds,
        path: path
      });

      const data = response.data;
      if (data.success) {
        setSuccessData({
          area: data.capturedArea,
          dist: distance,
          time: formatTime(seconds)
        });
        setShowSuccessModal(true);
      } else {
        setShowFailureModal(true);
      }
    } catch (err) {
      console.error('Failed ending run', err);
      alert('Network error trying to finish the run. Resuming tracking.');
      startTracking();
    } finally {
      setFinishing(false);
    }
  };

  const handleResumeFromFailure = () => {
    setShowFailureModal(false);
    startTracking();
  };

  const handleAbortRun = () => {
    stopTracking();
    navigate('/dashboard');
  };

  return (
    <div className="fixed inset-0 bg-[#070a13] z-50 flex flex-col">
      {/* Background Google Map */}
      <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />

      {/* Floating Header UI */}
      <div className="absolute top-4 left-4 right-4 z-10 flex flex-col md:flex-row gap-4 items-start pointer-events-none">
        
        {/* Left Side: Brand Logo */}
        <div className="glass-panel rounded-2xl px-5 py-3.5 flex items-center gap-2 shadow-2xl pointer-events-auto">
          <span className="w-6.5 h-6.5 rounded-lg bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center font-extrabold text-[11px] text-white">
            TR
          </span>
          <span className="text-sm font-black tracking-tight text-white">TerraRun Active</span>
        </div>

        {/* Center: Live GPS Error message */}
        {gpsError && (
          <div className="glass-panel border-yellow-500/20 bg-yellow-500/10 text-yellow-400 rounded-2xl px-4 py-3 text-xs font-semibold flex items-center gap-2 shadow-xl animate-pulse pointer-events-auto">
            <AlertTriangle size={14} />
            {gpsError}
          </div>
        )}
      </div>

      {/* Right side floating panel: Live Stats Dashboard */}
      <div className="absolute top-20 right-4 w-[280px] z-10 space-y-4 pointer-events-auto">
        <div className="glass-panel-heavy rounded-3xl p-5 shadow-2xl space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-2">
            Live Workout Metrics
          </h2>

          {/* Distance */}
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase">Distance Covered</span>
            <div className="text-3xl font-black text-white leading-none mt-1">
              {distance.toFixed(2)}{' '}
              <span className="text-xs font-semibold text-slate-400">km</span>
            </div>
          </div>

          {/* Time & Speed Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase">Duration</span>
              <div className="text-xl font-bold text-slate-200 mt-1">
                {formatTime(seconds)}
              </div>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase">Speed</span>
              <div className="text-xl font-bold text-slate-200 mt-1">
                {speed.toFixed(1)}{' '}
                <span className="text-[10px] text-slate-400 font-medium">km/h</span>
              </div>
            </div>
          </div>

          {/* Points & Status Grid */}
          <div className="grid grid-cols-2 gap-4 border-t border-slate-800/80 pt-3">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase">GPS Points</span>
              <div className="text-sm font-bold text-slate-300 mt-0.5">
                {path.length}
              </div>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase">Loop Status</span>
              <div className="mt-0.5">
                {readyToCapture ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded-full animate-pulse">
                    🟢 CAPTURE READY
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full">
                    ⭕ LOOP OPEN
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Developer testing tips */}
        <div className="glass-panel rounded-2xl p-4 text-[10px] font-medium text-slate-400 leading-relaxed shadow-xl">
          <span className="text-blue-400 font-bold block mb-1">🛠️ Desktop Developer Mode:</span>
          Click coordinates on the Google Map to draw a path and return back to the green starting circle to trigger <span className="text-green-400">Capture Ready</span> status.
        </div>
      </div>

      {/* Bottom Center: Controls Bar */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 w-full max-w-sm px-4">
        <div className="glass-panel-heavy rounded-2xl p-4 flex items-center justify-around shadow-2xl gap-4">
          {/* Pause / Resume Button */}
          {isPaused ? (
            <button
              onClick={handleResume}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs font-bold shadow-lg hover:opacity-95 cursor-pointer flex items-center justify-center gap-2"
            >
              <Play size={14} className="fill-white" />
              Resume
            </button>
          ) : (
            <button
              onClick={handlePause}
              className="flex-1 py-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold hover:bg-slate-750 cursor-pointer flex items-center justify-center gap-2"
            >
              <Pause size={14} className="fill-slate-200" />
              Pause
            </button>
          )}

          {/* Finish Button */}
          <button
            onClick={handleFinish}
            disabled={path.length < 3 || finishing}
            className={`flex-1 py-3 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition-all duration-300 ${
              readyToCapture
                ? 'bg-gradient-to-r from-green-500 to-emerald-600 animate-pulse hover:opacity-95 cursor-pointer'
                : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed opacity-50'
            }`}
          >
            {finishing ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Square size={12} className="fill-white" />
                Finish
              </>
            )}
          </button>
        </div>
      </div>

      {/* Success Modal */}
      {showSuccessModal && successData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel-heavy rounded-3xl p-8 shadow-2xl relative border border-green-500/20 text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-green-500/10 flex items-center justify-center mx-auto border border-green-500/25">
              <Award size={36} className="text-green-400" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-white">🎉 Territory Captured</h2>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Congratulations, Conqueror!</p>
            </div>

            {/* Stats block */}
            <div className="grid grid-cols-3 gap-2 border-y border-slate-800/80 py-4 text-left">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase">Distance</span>
                <div className="text-sm font-extrabold text-white mt-1">
                  {successData.dist.toFixed(2)} km
                </div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase">Captured Area</span>
                <div className="text-sm font-extrabold text-blue-400 mt-1">
                  {successData.area.toFixed(4)} km²
                </div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase">Duration</span>
                <div className="text-sm font-extrabold text-white mt-1">
                  {successData.time}
                </div>
              </div>
            </div>

            {/* Buttons */}
            <div className="space-y-3 pt-2">
              <button
                onClick={() => navigate('/map')}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold text-xs shadow-lg hover:opacity-95 cursor-pointer"
              >
                View Territory
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="w-full py-3.5 rounded-xl border border-slate-800 bg-slate-900/40 hover:bg-slate-900/80 text-slate-400 hover:text-white font-semibold text-xs transition-colors"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Failure Modal */}
      {showFailureModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel-heavy rounded-3xl p-8 shadow-2xl relative border border-red-500/20 text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto border border-red-500/25">
              <AlertTriangle size={36} className="text-red-400 animate-bounce" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-white">Loop Not Completed</h2>
              <p className="text-slate-400 text-xs font-semibold">
                You must return near your starting coordinates (within 50 meters) to close the loop and claim territory.
              </p>
            </div>

            {/* Buttons */}
            <div className="space-y-3 pt-2">
              <button
                onClick={handleResumeFromFailure}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold text-xs shadow-lg hover:opacity-95 cursor-pointer"
              >
                Resume Run
              </button>
              <button
                onClick={handleAbortRun}
                className="w-full py-3.5 rounded-xl border border-red-950/30 bg-red-950/15 hover:bg-red-950/30 text-red-400 font-semibold text-xs cursor-pointer transition-colors"
              >
                Discard Run & Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
