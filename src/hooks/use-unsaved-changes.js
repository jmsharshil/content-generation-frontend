import { useContext, useEffect } from 'react';
import { UnsavedChangesContext } from '@/hooks/unsaved-changes-context';

export function useUnsavedChangesGuard() {
  return useContext(UnsavedChangesContext);
}

/**
 * Registers dirty state on the active page while mounted.
 */
export function useUnsavedChanges(
  isDirty,
  message = 'You have unsaved changes. If you leave now, your edits will be lost.'
) {
  const { setDirtyState } = useUnsavedChangesGuard();

  useEffect(() => {
    setDirtyState({ isDirty: Boolean(isDirty), message });
    return () => {
      setDirtyState({ isDirty: false, message });
    };
  }, [isDirty, message, setDirtyState]);
}
