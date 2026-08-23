import { useRef, useState, useEffect } from 'react';

export function useDraggableScroll() {
  const scrollRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [hasMoved, setHasMoved] = useState(false);

  const handleMouseDown = (e) => {
    setIsDragging(true);
    setHasMoved(false);
    setStartX(e.clientX);
    setScrollLeft(scrollRef.current.scrollLeft);
  };

  const handleTouchStart = (e) => {
    setIsDragging(true);
    setHasMoved(false);
    setStartX(e.touches[0].clientX);
    setScrollLeft(scrollRef.current.scrollLeft);
  };

  useEffect(() => {
    const handleGlobalMove = (clientX) => {
      if (!isDragging || !scrollRef.current) return;
      
      const x = clientX;
      const walk = (x - startX); // Movimiento exacto 1:1 sin desfases
      
      if (Math.abs(walk) > 5) {
        setHasMoved(true);
      }

      const container = scrollRef.current;
      const newScrollLeft = scrollLeft - walk;
      const maxScrollLeft = container.scrollWidth - container.clientWidth;

      // Frena exactamente en el inicio izquierdo (0)
      container.scrollLeft = Math.max(0, Math.min(newScrollLeft, maxScrollLeft));
    };

    const handleMouseMove = (e) => handleGlobalMove(e.clientX);
    const handleTouchMove = (e) => handleGlobalMove(e.touches[0].clientX);

    const handleMouseUpOrLeave = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUpOrLeave);
      window.addEventListener('touchmove', handleTouchMove);
      window.addEventListener('touchend', handleMouseUpOrLeave);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUpOrLeave);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUpOrLeave);
    };
  }, [isDragging, startX, scrollLeft]);

  return {
    ref: scrollRef,
    onMouseDown: handleMouseDown,
    onTouchStart: handleTouchStart,
    style: {
      cursor: isDragging ? 'grabbing' : 'grab',
      overflowX: 'auto',
      userSelect: 'none',
      webkitUserSelect: 'none',
      boxSizing: 'border-box'
    },
    hasMoved
  };
}