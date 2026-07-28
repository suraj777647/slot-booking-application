import React, { createContext, useState, useEffect, useContext } from 'react';

const AccessibilityContext = createContext();

export const useAccessibility = () => useContext(AccessibilityContext);

export const AccessibilityProvider = ({ children }) => {
  const [contrastMode, setContrastMode] = useState(
    localStorage.getItem('accessibility_contrast') === 'true'
  );
  const [textScale, setTextScale] = useState(
    localStorage.getItem('accessibility_scale') || 'normal' // normal, large, xlarge
  );

  // Sync high contrast mode with HTML body class
  useEffect(() => {
    localStorage.setItem('accessibility_contrast', contrastMode);
    if (contrastMode) {
      document.body.classList.add('high-contrast');
    } else {
      document.body.classList.remove('high-contrast');
    }
  }, [contrastMode]);

  // Sync text scaling mode with HTML body class
  useEffect(() => {
    localStorage.setItem('accessibility_scale', textScale);
    document.body.classList.remove('scale-large', 'scale-xlarge');
    if (textScale === 'large') {
      document.body.classList.add('scale-large');
    } else if (textScale === 'xlarge') {
      document.body.classList.add('scale-xlarge');
    }
  }, [textScale]);

  const toggleContrast = () => {
    setContrastMode(prev => !prev);
  };

  const changeTextScale = (scale) => {
    if (['normal', 'large', 'xlarge'].includes(scale)) {
      setTextScale(scale);
    }
  };

  return (
    <AccessibilityContext.Provider value={{
      contrastMode,
      textScale,
      toggleContrast,
      changeTextScale
    }}>
      {children}
    </AccessibilityContext.Provider>
  );
};
