import React, { useState, useEffect, useCallback } from 'react';
import { UnsavedChangesContext } from '@/hooks/unsaved-changes-context';

export const UnsavedChangesProvider = ({ children }) => {
  const [dirtyState, setDirtyState] = useState({
    isDirty: false,
    message: 'You have unsaved changes. If you leave now, your edits will be lost.',
  });
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => {
    if (!dirtyState.isDirty) return undefined;

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = dirtyState.message;
      return dirtyState.message;
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirtyState.isDirty, dirtyState.message]);

  const requestNavigation = useCallback(
    (action) => {
      if (!dirtyState.isDirty) {
        action();
        return;
      }
      setPendingAction(() => action);
    },
    [dirtyState.isDirty]
  );

  const confirmLeave = useCallback(() => {
    const action = pendingAction;
    setPendingAction(null);
    setDirtyState((prev) => ({ ...prev, isDirty: false }));
    if (action) action();
  }, [pendingAction]);

  const cancelLeave = useCallback(() => {
    setPendingAction(null);
  }, []);

  return (
    <UnsavedChangesContext.Provider
      value={{
        isDirty: dirtyState.isDirty,
        message: dirtyState.message,
        setDirtyState,
        requestNavigation,
        confirmLeave,
        cancelLeave,
        hasPendingNavigation: Boolean(pendingAction),
      }}
    >
      {children}
    </UnsavedChangesContext.Provider>
  );
};
