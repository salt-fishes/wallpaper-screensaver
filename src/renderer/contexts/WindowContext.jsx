import { createContext, useContext, useState } from 'react';

const WindowContext = createContext({ type: 'settings' });

export function WindowProvider({ children }) {
  const [type] = useState(() => {
    // MyGo loads the settings/screensaver pages with ?window=... in the URL.
    const params = new URLSearchParams(window.location.search);
    return params.get('window') === 'screensaver' ? 'screensaver' : 'settings';
  });

  return (
    <WindowContext.Provider value={{ type }}>
      {children}
    </WindowContext.Provider>
  );
}

export function useWindow() {
  return useContext(WindowContext);
}
