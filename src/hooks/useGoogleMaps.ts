import { useEffect, useState } from 'react';

let isScriptLoaded = false;
let isScriptCreated = false;
let callbacks: (() => void)[] = [];

export function useGoogleMaps() {
  const [loaded, setLoaded] = useState(isScriptLoaded);

  useEffect(() => {
    if (isScriptLoaded) {
      setLoaded(true);
      return;
    }

    const callback = () => setLoaded(true);
    callbacks.push(callback);

    if (!isScriptCreated) {
      isScriptCreated = true;
      const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
      if (!apiKey) {
        console.error('Google Maps API Key is missing. Check your VITE_GOOGLE_MAPS_API_KEY environment variable.');
        return;
      }
      
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=geometry`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        isScriptLoaded = true;
        callbacks.forEach((cb) => cb());
        callbacks = [];
      };
      document.head.appendChild(script);
    }

    return () => {
      callbacks = callbacks.filter((cb) => cb !== callback);
    };
  }, []);

  return loaded;
}
