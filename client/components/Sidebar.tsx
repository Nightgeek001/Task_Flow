'use client';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/ui/logo';
import {
  LayoutDashboard,
  Users,
  ListTodo,
  Plus
} from 'lucide-react';

// Navigation items interface
interface NavItem {
  name: string;
  href: string;
  icon: JSX.Element;
}

export default function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    {
      name: 'Boards',
      href: '/boards',
      icon: <LayoutDashboard className="h-4 w-4" />
    },
    {
      name: 'People',
      href: '/people',
      icon: <Users className="h-4 w-4" />
    },
    {
      name: 'My Tasks',
      href: '/tasks',
      icon: <ListTodo className="h-4 w-4" />
    }
  ];

  return (
    <div className="h-full w-64 bg-background border-r flex flex-col">
      {/* Logo/Brand */}
      <div className="p-6">
        <Logo className="w-auto h-30" />
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <Button
                variant={isActive ? "secondary" : "ghost"}
                className={cn(
                  "w-full justify-start gap-2",
                  isActive && "bg-secondary"
                )}
              >
                {item.icon}
                {item.name}
              </Button>
            </Link>
          );
        })}
      </nav>

      {/* Create New Board Button */}
      <div className="px-4 py-4 border-t">
        <Link href="/boards/new">
          <Button variant="outline" className="w-full justify-start gap-2">
            <Plus className="h-4 w-4" />
            Create New Board
          </Button>
        </Link>
      </div>
    </div>
  );
}
