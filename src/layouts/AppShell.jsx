import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Globe,
  History,
  LayoutDashboard,
  List,
  LogOut,
  Menu,
  MessageSquareReply,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Plus,
  Rocket,
  Search,
  Send,
  Sun,
  User,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { CommandPalette } from '@/components/shared/CommandPalette';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useCommandPalette } from '@/hooks/use-command-palette';
import { useIsMobile } from '@/hooks/use-mobile';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
import { NAV_GROUPS, ROUTE_META } from '@/lib/constants';
import { cn } from '@/lib/utils';

const ICON_MAP = {
  LayoutDashboard,
  BookOpen,
  PenTool,
  Clock,
  Rocket,
  List,
  BarChart3,
  MessageSquareReply,
  History,
  Send,
  User,
};

function getInitials(name) {
  return (name || 'JM')
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export const AppShell = ({
  children,
  title,
  subtitle,
  breadcrumb,
  headerActions,
}) => {
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { open: commandOpen, setOpen: setCommandOpen } = useCommandPalette();
  const {
    requestNavigation,
    hasPendingNavigation,
    confirmLeave,
    cancelLeave,
    message: unsavedMessage,
  } = useUnsavedChangesGuard();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(
    () => localStorage.getItem('sidebar_collapsed') === 'true'
  );
  const [businessName, setBusinessName] = useState(
    () => localStorage.getItem('business_name') || 'JMS Automation'
  );
  const [userEmail, setUserEmail] = useState(
    () => localStorage.getItem('user_email') || ''
  );

  const routeMeta = ROUTE_META[location.pathname] || {};
  const resolvedTitle = title || routeMeta.title || 'Workspace';
  const resolvedSubtitle = subtitle ?? routeMeta.subtitle;
  const resolvedBreadcrumb = breadcrumb || routeMeta.breadcrumb || [];

  const sidebarWidth = isMobile ? '0px' : isCollapsed ? '72px' : '248px';

  useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-current-width', sidebarWidth);
    return () => {
      document.documentElement.style.setProperty('--sidebar-current-width', '0px');
    };
  }, [sidebarWidth]);

  useEffect(() => {
    // Only verify auth/me and meta/status once per session so page switches stay fast
    if (sessionStorage.getItem('jms_sidebar_verified') === 'true') {
      return undefined;
    }

    let cancelled = false;

    const verifySession = async () => {
      const token = localStorage.getItem('jwt_token');
      try {
        const meRes = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/me/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!cancelled && meRes.ok) {
          const data = await meRes.json();
          const name = data.business_name || 'JMS Automation';
          const email = data.email || '';
          setBusinessName(name);
          setUserEmail(email);
          localStorage.setItem('business_name', name);
          localStorage.setItem('user_email', email);
        }
      } catch (err) {
        console.error('Failed to fetch user info', err);
      }

      try {
        const metaRes = await fetch(`${import.meta.env.VITE_API_URL}/api/meta/status/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!cancelled && metaRes.ok) {
          const data = await metaRes.json();
          localStorage.setItem('meta_is_connected', String(Boolean(data.is_connected)));
          if (!data.is_connected) {
            showToast('No meta account added, please add one first.', 'info');
            navigate('/meta-connect');
          } else {
            sessionStorage.setItem('jms_sidebar_verified', 'true');
          }
        }
      } catch (err) {
        console.error('Failed to fetch Meta status', err);
      }
    };

    verifySession();
    return () => {
      cancelled = true;
    };
  }, [navigate, showToast]);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };

  const handleGuardedNavigate = (path) => {
    setMobileMenuOpen(false);
    if (location.pathname === path) return;
    requestNavigation(() => navigate(path));
  };

  const performLogout = async () => {
    setIsLoggingOut(true);
    try {
      const refresh = localStorage.getItem('jwt_refresh');
      if (refresh) {
        await fetch(`${import.meta.env.VITE_API_URL}/api/auth/logout/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh }),
        });
      }
    } catch (err) {
      console.error('Logout error', err);
    } finally {
      localStorage.removeItem('jwt_token');
      localStorage.removeItem('jwt_refresh');
      localStorage.removeItem('user_id');
      localStorage.removeItem('business_name');
      localStorage.removeItem('user_email');
      localStorage.removeItem('meta_is_connected');
      localStorage.removeItem('meta_page_id');
      localStorage.removeItem('meta_page_name');
      localStorage.removeItem('meta_ad_account_id');
      sessionStorage.clear();
      setIsLoggingOut(false);
      setLogoutDialogOpen(false);
      showToast('Logged out successfully', 'success');
      navigate('/auth');
    }
  };

  const isMetaConnected =
    localStorage.getItem('meta_is_connected') === 'true' ||
    sessionStorage.getItem('jms_sidebar_verified') === 'true';

  const initials = getInitials(businessName);

  const mobileTabs = [
    { label: 'Home', path: '/dashboard', icon: LayoutDashboard, match: '/dashboard' },
    { label: 'Studio', path: '/studio', icon: PenTool, match: '/studio' },
    { label: 'Ads', path: '/ad-campaigns/create', icon: Rocket, match: '/ad-campaigns' },
    { label: 'Replies', path: '/auto-reply/settings', icon: MessageSquareReply, match: '/auto-reply' },
  ];

  const renderSidebarLinks = (collapsed = false, onNavigateItem) => (
    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-2.5 py-3">
      {NAV_GROUPS.map((group) => (
        <div key={group.id} className="space-y-1">
          {!collapsed ? (
            <div className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {group.label}
            </div>
          ) : (
            <div className="mx-2 my-1 h-px bg-sidebar-border" />
          )}

          {group.items.map((item) => {
            const Icon = ICON_MAP[item.iconName] || LayoutDashboard;
            const isActive = location.pathname === item.path;

            const linkEl = (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={(event) => {
                  event.preventDefault();
                  if (onNavigateItem) {
                    onNavigateItem(item.path);
                  } else {
                    handleGuardedNavigate(item.path);
                  }
                }}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'group relative flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none',
                  collapsed && 'justify-center px-0',
                  isActive
                    ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
                    : 'text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground'
                )}
              >
                {isActive && !collapsed && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-primary"
                  />
                )}
                <Icon
                  className={cn(
                    'size-[18px] shrink-0 transition-colors',
                    isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-sidebar-foreground'
                  )}
                  aria-hidden="true"
                />
                {!collapsed && <span className="truncate">{item.name}</span>}
              </NavLink>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.path}>
                  <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                  <TooltipContent side="right" className="font-medium">
                    {item.name}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return linkEl;
          })}
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 md:flex',
          isCollapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b border-sidebar-border px-4',
            isCollapsed ? 'justify-center px-2' : 'justify-between'
          )}
        >
          <button
            type="button"
            onClick={() => handleGuardedNavigate('/dashboard')}
            className="flex items-center gap-2.5 rounded-lg p-1 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            aria-label="Go to Dashboard"
          >
            <img
              src="https://hrmsknowcraftstorage.blob.core.windows.net/media/JMS.png"
              alt="JMS Logo"
              className={cn('object-contain transition-all', isCollapsed ? 'h-6' : 'h-8')}
            />
            {!isCollapsed && (
              <span className="font-heading text-sm font-bold tracking-tight text-sidebar-foreground">
                Content AI
              </span>
            )}
          </button>
        </div>

        {renderSidebarLinks(isCollapsed)}

        {/* Sidebar Footer */}
        <div className="border-t border-sidebar-border p-3">
          {!isCollapsed ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/60 p-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar className="size-8 border border-border">
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">{businessName}</p>
                  {userEmail && (
                    <p className="truncate text-[11px] text-muted-foreground">{userEmail}</p>
                  )}
                </div>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={toggleCollapse}
                    aria-label="Collapse sidebar"
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                  >
                    <PanelLeftClose className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">Collapse sidebar</TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={toggleCollapse}
                    aria-label="Expand sidebar"
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <PanelLeftOpen className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">Expand sidebar</TooltipContent>
              </Tooltip>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={cn(
          'flex min-h-screen flex-col transition-[padding] duration-200',
          isCollapsed ? 'md:pl-[72px]' : 'md:pl-[248px]'
        )}
      >
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="size-11 shrink-0 md:hidden"
            >
              <Menu className="size-5" />
            </Button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {resolvedBreadcrumb.length > 0 ? (
                  resolvedBreadcrumb.map((crumb, idx) => (
                    <React.Fragment key={crumb}>
                      {idx > 0 && <ChevronRight className="size-3 opacity-60" aria-hidden="true" />}
                      <span
                        className={cn(
                          'truncate',
                          idx === resolvedBreadcrumb.length - 1 && 'font-medium text-foreground'
                        )}
                      >
                        {crumb}
                      </span>
                    </React.Fragment>
                  ))
                ) : (
                  <span className="truncate font-medium text-foreground">{resolvedTitle}</span>
                )}
              </div>
              <p className="font-heading truncate text-sm font-semibold text-foreground sm:hidden">
                {resolvedTitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCommandOpen(true)}
              aria-label="Open quick navigation (Ctrl+K)"
              className="hidden h-9 items-center gap-2 border-border bg-background/70 px-3 text-muted-foreground hover:text-foreground lg:inline-flex"
            >
              <Search className="size-3.5" aria-hidden="true" />
              <span className="text-xs">Search workspace…</span>
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                Ctrl K
              </kbd>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setCommandOpen(true)}
              aria-label="Quick search"
              className="size-11 text-muted-foreground hover:text-foreground sm:size-9 lg:hidden"
            >
              <Search className="size-4" />
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() => handleGuardedNavigate('/studio')}
              className="ai-gradient-btn h-10 gap-1.5 rounded-lg border-0 px-3 text-xs font-semibold sm:h-9 sm:px-3.5"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Create post</span>
              <span className="sm:hidden">Create</span>
            </Button>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={toggleTheme}
                  aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="size-11 shrink-0 sm:size-9"
                >
                  {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{isDark ? 'Light mode' : 'Dark mode'}</TooltipContent>
            </Tooltip>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11 gap-2 rounded-full px-1.5 sm:h-9"
                  aria-label="Account menu"
                >
                  <Avatar className="size-8 border border-border">
                    <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 rounded-xl p-1.5">
                <DropdownMenuLabel className="px-2.5 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-heading text-sm font-semibold">
                      {businessName}
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        'shrink-0 text-[10px]',
                        isMetaConnected
                          ? 'border-success/30 bg-success-soft text-success'
                          : 'border-warning/30 bg-warning-soft text-warning'
                      )}
                    >
                      {isMetaConnected ? 'Meta linked' : 'Setup Meta'}
                    </Badge>
                  </div>
                  {userEmail && (
                    <p className="mt-0.5 truncate text-xs font-normal text-muted-foreground">
                      {userEmail}
                    </p>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => handleGuardedNavigate('/profile')}
                  className="min-h-10 cursor-pointer rounded-lg sm:min-h-8"
                >
                  <User className="size-4" />
                  <span>Profile &amp; Meta Assets</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => handleGuardedNavigate('/meta-connect')}
                  className="min-h-10 cursor-pointer rounded-lg sm:min-h-8"
                >
                  <Globe className="size-4" />
                  <span>Meta Connection</span>
                  {isMetaConnected && (
                    <CheckCircle2 className="ml-auto size-3.5 text-success" aria-hidden="true" />
                  )}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => setLogoutDialogOpen(true)}
                  className="min-h-10 cursor-pointer rounded-lg text-danger-text focus:bg-danger-soft focus:text-danger-text sm:min-h-8"
                >
                  <LogOut className="size-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Container */}
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pt-5 pb-24 sm:px-6 md:pb-8">
          <PageHeader
            title={resolvedTitle}
            subtitle={resolvedSubtitle}
            actions={headerActions}
            className="mb-6 border-b border-border pb-4"
          />
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-border bg-card/95 px-1 py-1 backdrop-blur-md md:hidden"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = location.pathname.startsWith(tab.match);
          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => handleGuardedNavigate(tab.path)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-medium transition-colors',
                active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="size-[18px]" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground"
        >
          <MoreHorizontal className="size-[18px]" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Full Navigation Drawer */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="flex w-[280px] flex-col bg-sidebar p-0">
          <SheetHeader className="border-b border-sidebar-border px-4 py-3.5 text-left">
            <SheetTitle className="flex items-center gap-2.5 font-heading text-base font-bold">
              <img
                src="https://hrmsknowcraftstorage.blob.core.windows.net/media/JMS.png"
                alt="JMS"
                className="h-7 object-contain"
              />
              <span>JMS Content AI</span>
            </SheetTitle>
            <SheetDescription className="truncate text-xs">
              {businessName}
            </SheetDescription>
          </SheetHeader>

          {renderSidebarLinks(false, handleGuardedNavigate)}

          <div className="space-y-2 border-t border-sidebar-border p-3">
            <Button
              type="button"
              variant="outline"
              onClick={toggleTheme}
              className="min-h-11 w-full justify-start gap-2.5"
            >
              {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
              <span>Switch to {isDark ? 'Light' : 'Dark'} mode</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setMobileMenuOpen(false);
                setLogoutDialogOpen(true);
              }}
              className="min-h-11 w-full justify-start gap-2.5 text-danger-text hover:bg-danger-soft hover:text-danger-text"
            >
              <LogOut className="size-4" />
              <span>Sign out</span>
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Command Palette (Ctrl/Cmd + K) */}
      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        onNavigate={(path) => navigate(path)}
      />

      {/* Sign Out Confirmation */}
      <ConfirmDialog
        open={logoutDialogOpen}
        onOpenChange={setLogoutDialogOpen}
        title="Sign out of your account?"
        description="You will need to sign back in with your email and password to manage posts and campaigns."
        confirmLabel="Sign out"
        variant="destructive"
        isLoading={isLoggingOut}
        onConfirm={performLogout}
      />

      {/* Unsaved Changes Confirmation */}
      <ConfirmDialog
        open={hasPendingNavigation}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) cancelLeave();
        }}
        title="Leave without saving?"
        description={unsavedMessage}
        confirmLabel="Discard changes"
        cancelLabel="Stay on page"
        variant="destructive"
        onConfirm={confirmLeave}
      />
    </div>
  );
};
