import { useCallback, useRef, useState } from "react";

export function useConfirmDialog() {
  const [dialog, setDialog] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback((options) => {
    return new Promise((resolve) => {
      resolver.current = resolve;
      setDialog(options);
    });
  }, []);

  const finish = useCallback((result) => {
    resolver.current?.(result);
    resolver.current = null;
    setDialog(null);
  }, []);

  return { dialog, confirm, finish };
}
