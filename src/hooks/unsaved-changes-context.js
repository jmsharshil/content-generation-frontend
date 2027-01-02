import { createContext } from 'react';

export const UnsavedChangesContext = createContext({
  isDirty: false,
  message: 'You have unsaved changes. Leave without saving?',
  setDirtyState: () => {},
  requestNavigation: (action) => action(),
  confirmLeave: () => {},
  cancelLeave: () => {},
  hasPendingNavigation: false,
});
