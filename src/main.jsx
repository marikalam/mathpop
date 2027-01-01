import './viewAs.js';
import './muteGuard.js';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { startSky } from './skyTime.js';
import ViewAsBanner from './ViewAsBanner.jsx';
import { playOpeningSound } from './openingSound.js';
import { startHaptics } from './haptics.js';
// Fonts ship with the app (rather than loading from Google Fonts) so the
// iOS app looks right offline and doesn't contact a third party on launch.
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-sans/700.css';
import '@fontsource/ibm-plex-mono/500.css';
import './App.css';

playOpeningSound();
startHaptics();

startSky();
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ViewAsBanner />
    <App />
  </React.StrictMode>
);
