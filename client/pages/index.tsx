import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Image from 'next/image';
import { Search, Bell, Calendar, ChevronDown, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';

export default function Home() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    // Access localStorage only on the client
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('tf_token');
    if (token) {
      setIsAuthenticated(true);
      // redirect to boards if already authenticated
      router.replace('/boards');
    } else {
      setIsAuthenticated(false);
    }
  }, [router]);

  // While determining auth state, avoid rendering client-only UI to prevent SSR issues
  if (isAuthenticated === null) {
    return <div />;
  }

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Left side */}
            <div className="flex items-center gap-8">
              <Image src="/logo.png" alt="TaskFlow" width={140} height={32} className="mr-8" />
              {!isAuthenticated && (
                <div className="hidden md:flex md:items-center md:space-x-6">
                  <Link href="/features" className="text-muted-foreground hover:text-foreground">
                    Features
                  </Link>
                  <Link href="/pricing" className="text-muted-foreground hover:text-foreground">
                    Pricing
                  </Link>
                  <Link href="/about" className="text-muted-foreground hover:text-foreground">
                    About
                  </Link>
                </div>
              )}
            </div>

            {/* Right side */}
            <div className="flex items-center gap-4">
              {!isAuthenticated ? (
                <>
                  <Button variant="outline" asChild>
                    <Link href="/login">Sign In</Link>
                  </Button>
                  <Button asChild>
                    <Link href="/register">Sign Up</Link>
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="ghost" size="icon">
                    <Search className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon">
                    <Bell className="h-5 w-5" />
                  </Button>
                  <Avatar>
                    <AvatarImage src="/avatar.jpg" />
                    <AvatarFallback>IK</AvatarFallback>
                  </Avatar>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="container flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] text-center py-16">
        <div className="max-w-3xl space-y-8">
          <h1 className="text-4xl font-bold sm:text-5xl">Manage tasks with ease using TaskFlow</h1>
          <p className="text-xl text-muted-foreground">
            A modern task management platform that helps teams stay organized,
            collaborate effectively, and deliver projects on time.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link href="/register">Get Started</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/demo">View Demo</Link>
            </Button>
          </div>
        </div>

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="p-6 text-left">
            <Calendar className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Task Management</h3>
            <p className="text-muted-foreground">
              Create, organize, and track tasks with a simple and intuitive interface.
            </p>
          </Card>
          <Card className="p-6 text-left">
            <Users className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Team Collaboration</h3>
            <p className="text-muted-foreground">
              Work together seamlessly with real-time updates and shared workspaces.
            </p>
          </Card>
          <Card className="p-6 text-left">
            <ChevronDown className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Progress Tracking</h3>
            <p className="text-muted-foreground">
              Monitor project progress with visual boards and detailed analytics.
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}
