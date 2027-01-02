import React from 'react';
import { AppShell } from '@/layouts/AppShell';

/**
 * Compatibility bridge for pages not yet migrated directly to AppShell.
 */
const SidebarLayout = ({ children, title, subtitle, headerActions }) => {
  return (
    <AppShell title={title} subtitle={subtitle} headerActions={headerActions}>
      {children}
    </AppShell>
  );
};

export default SidebarLayout;
