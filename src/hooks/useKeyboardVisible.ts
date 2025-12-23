import { useState, useEffect } from 'react';

export function useKeyboardVisible() {
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    // Method 1: Visual Viewport API (best for iOS Safari)
    if (typeof window !== 'undefined' && window.visualViewport) {
      const viewport = window.visualViewport;
      
      const handleResize = () => {
        // On iOS, when keyboard opens, visualViewport height decreases
        const heightDiff = window.innerHeight - viewport.height;
        const isOpen = heightDiff > 150; // Keyboard typically > 150px
        
        setIsKeyboardVisible(isOpen);
        setKeyboardHeight(isOpen ? heightDiff : 0);
      };

      viewport.addEventListener('resize', handleResize);
      viewport.addEventListener('scroll', handleResize);
      
      return () => {
        viewport.removeEventListener('resize', handleResize);
        viewport.removeEventListener('scroll', handleResize);
      };
    }

    // Fallback: Focus/blur detection
    const handleFocus = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        setIsKeyboardVisible(true);
      }
    };

    const handleBlur = () => {
      // Small delay to check if focus moved to another input
      setTimeout(() => {
        const activeElement = document.activeElement;
        if (activeElement?.tagName !== 'INPUT' && activeElement?.tagName !== 'TEXTAREA') {
          setIsKeyboardVisible(false);
          setKeyboardHeight(0);
        }
      }, 100);
    };

    document.addEventListener('focusin', handleFocus);
    document.addEventListener('focusout', handleBlur);

    return () => {
      document.removeEventListener('focusin', handleFocus);
      document.removeEventListener('focusout', handleBlur);
    };
  }, []);

  return { isKeyboardVisible, keyboardHeight };
}
