import { useRef, useState, useEffect } from 'react';

export function useDraggableScroll() {
  const scrollRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [hasMoved, setHasMoved] = useState(false); // Útil si quieres evitar clics accidentales al arrastrar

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

  // Efecto global para que el arrastre no se rompa si sales del contenedor o cambias de tamaño
  useEffect(() => {
    const handleGlobalMove = (clientX) => {
      if (!isDragging || !scrollRef.current) return;
      
      const x = clientX;
      const walk = (x - startX) * 1.5; // Ajusta la velocidad si lo sientes muy rápido/lento
      
      if (Math.abs(walk) > 5) {
        setHasMoved(true);
      }

      const container = scrollRef.current;
      const newScrollLeft = scrollLeft - walk;
      const maxScrollLeft = container.scrollWidth - container.clientWidth;

      // ¡Aquí está el truco! Math.max(0, ...) evita que se coma la izquierda forzándolo a 0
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

  const dragHandlers = {
    ref: scrollRef,
    onMouseDown: handleMouseDown,
    onTouchStart: handleTouchStart,
    style: {
      cursor: isDragging ? 'grabbing' : 'grab',
      overflowX: 'auto',
      userSelect: 'none', // Evita selección de texto molesta al arrastrar
      webkitUserSelect: 'none'
    },
    hasMoved // Lo puedes exportar por si necesitas validar si el usuario hizo drag antes de abrir una tarjeta
  };

  return dragHandlers;
}