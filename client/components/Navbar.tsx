'use client';

import { SearchBar } from '@/components/ui/search-bar';
import { cn } from '@/lib/utils';

export default function Navbar() {
  return (
    <nav className="fixed top-0 w-full h-16 px-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-full items-center justify-center gap-4">
        <SearchBar className="max-w-2xl" />
      </div>
    </nav>
  );
}
