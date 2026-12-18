import { useEffect, useState, type RefObject } from "react";

// Tracks the width and height of an element, updating whenever it resizes
// (window resized, phone rotated, grid switching to one column, ...).
export const useDimensions = (ref: RefObject<HTMLElement | null>) => {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    // ResizeObserver calls this every time the element's size changes
    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setSize({ width, height });
    });

    observer.observe(element);

    // Stop watching when the component goes away
    return () => observer.disconnect();
  }, [ref]);

  return size;
};
