import React from 'react';
import {
  BarChart3,
  BookOpen,
  Clock,
  History,
  LayoutDashboard,
  List,
  MessageSquareReply,
  Moon,
  PenTool,
  PlusCircle,
  Rocket,
  Send,
  Sun,
  User,
} from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import { NAV_GROUPS } from '@/lib/constants';
import { useTheme } from '@/context/ThemeContext';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';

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

export const CommandPalette = ({ open, onOpenChange, onNavigate }) => {
  const { isDark, toggleTheme } = useTheme();
  const { requestNavigation } = useUnsavedChangesGuard();

  const runAction = (fn) => {
    onOpenChange(false);
    fn();
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Quick navigation"
      description="Jump to any page or run a workspace action."
      className="overlay-glass sm:max-w-lg"
    >
      <CommandInput placeholder="Search pages or actions…" />
      <CommandList>
        <CommandEmpty>No matching page or command.</CommandEmpty>

        <CommandGroup heading="Quick Actions">
          <CommandItem
            value="Create post AI Content Studio"
            onSelect={() =>
              runAction(() => requestNavigation(() => onNavigate('/studio')))
            }
          >
            <PlusCircle className="text-primary" />
            <span>Create new post</span>
            <CommandShortcut>Studio</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="Toggle light dark theme"
            onSelect={() => runAction(toggleTheme)}
          >
            {isDark ? <Sun /> : <Moon />}
            <span>Switch to {isDark ? 'Light' : 'Dark'} mode</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        {NAV_GROUPS.map((group) => (
          <CommandGroup key={group.id} heading={group.label}>
            {group.items.map((item) => {
              const Icon = ICON_MAP[item.iconName] || LayoutDashboard;
              return (
                <CommandItem
                  key={item.path}
                  value={`${group.label} ${item.name} ${item.path}`}
                  onSelect={() =>
                    runAction(() => requestNavigation(() => onNavigate(item.path)))
                  }
                >
                  <Icon />
                  <span>{item.name}</span>
                  {item.shortcut && <CommandShortcut>{item.shortcut}</CommandShortcut>}
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
};
