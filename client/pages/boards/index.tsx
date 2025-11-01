import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import api from '../../lib/api';
import Link from 'next/link';
import Modal from '../../components/Modal';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Plus, Search, Bell, LayoutGrid } from 'lucide-react';
import { SearchBar } from '@/components/ui/search-bar';

import { ColorPicker } from '@/components/ui/color-picker';
import { kanbanColors, type KanbanColorKey } from '@/lib/colors';
import { cn } from '@/lib/utils';

type Board = { 
  id: string; 
  title: string; 
  color?: KanbanColorKey;
};

export default function BoardsPage() {
  const router = useRouter();
  const [boards, setBoards] = useState<Board[]>([]);
  const [filteredBoards, setFilteredBoards] = useState<Board[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newBoardTitle, setNewBoardTitle] = useState('');
  const [newBoardColor, setNewBoardColor] = useState<KanbanColorKey>('blue');
  const [createError, setCreateError] = useState<string | null>(null);

  // Filter boards based on search query
  useEffect(() => {
    const filtered = boards.filter(board =>
      board.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredBoards(filtered);
  }, [searchQuery, boards]);

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('tf_token');
    if (!token) {
      router.replace('/login');
      return;
    }

    // Fetch boards if authenticated
    (async () => {
      try {
        const res = await api.get('/boards');
        console.log('Fetched boards:', res.data);
        setBoards(res.data || []);
      } catch (e: any) {
        console.error(e);
        // If we get a 401, redirect to login
        if (e.response?.status === 401) {
          localStorage.removeItem('tf_token');
          router.replace('/login');
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('tf_token');
    router.replace('/login');
  };

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!newBoardTitle.trim()) {
      setCreateError('Board title is required');
      return;
    }

    try {
      // Get token to verify we're authenticated
      const token = localStorage.getItem('tf_token');
      if (!token) {
        setCreateError('You are not logged in. Please log in and try again.');
        return;
      }

      const boardData = {
        title: newBoardTitle.trim(),
        color: newBoardColor || 'blue'
      };
      
      console.log('Sending request to create board:', boardData);
      
      const res = await api.post('/boards', boardData);
      console.log('Server response:', res.data);
      
      // Add the new board to the state with the correct color
      const newBoard = {
        ...res.data,
        color: res.data.color || newBoardColor || 'blue'
      };
      setBoards(prev => [...prev, newBoard]);
      
      setNewBoardTitle('');
      setNewBoardColor('blue');
      setIsCreateModalOpen(false);
    } catch (err: any) {
      console.error('Error creating board:', err.response?.data || err.message);
      setCreateError(
        err.response?.data?.message || 
        err.response?.data?.error || 
        err.message || 
        'Failed to create board'
      );
    }
  };

  return (
    <>
      {/* Top bar */}
      <div className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-14 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/boards" className="inline-flex items-center gap-2 text-base font-semibold">
            </Link>
          </div>
          <div className="flex-1 flex items-center justify-center max-w-3xl">
            <SearchBar 
              placeholder="Search boards..." 
              className="w-full max-w-xl"
              onChange={(e) => setSearchQuery(e.target.value)}
              value={searchQuery}
            />
          </div>
          <div className="ml-auto flex items-center gap-4">
            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
              <Bell className="h-5 w-5" />
            </Button>
            <Button 
              variant="ghost" 
              onClick={handleLogout}
              className="text-muted-foreground hover:text-foreground"
            >
              Logout
            </Button>
            <Avatar className="h-8 w-8 cursor-pointer">
              <AvatarImage src="/avatar1.jpg" />
              <AvatarFallback>TF</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold">Your boards</h1>
            <Button onClick={() => setIsCreateModalOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Create board
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="text-muted-foreground">Loading your boards...</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {boards.length === 0 ? (
              <Card className="col-span-full p-8 text-center text-muted-foreground">
                No boards yet — create your first board to get started.
              </Card>
            ) : filteredBoards.length === 0 ? (
              <Card className="col-span-full p-8 text-center text-muted-foreground">
                No boards found matching your search.
              </Card>
            ) : (
              filteredBoards.map((b) => {
                console.log('Board:', b);
                return (
                  <Link key={b.id} href={`/boards/${b.id}`}>
                    <Card 
                      className={cn(
                        "h-full p-6 transition-all hover:scale-105 duration-200 border",
                        b.color ? kanbanColors[b.color as KanbanColorKey].background : "",
                        b.color ? kanbanColors[b.color as KanbanColorKey].hover : "hover:bg-accent/10"
                      )}
                    >
                      <div className={cn(
                        "text-base font-semibold",
                        b.color ? kanbanColors[b.color as KanbanColorKey].text : "text-foreground"
                      )}>
                        {b.title}
                      </div>
                      <div className={cn(
                        "mt-1 text-sm",
                        b.color ? "text-white/80" : "text-muted-foreground"
                      )}>
                        Click to view board
                      </div>
                    </Card>
                  </Link>
                );
              })
            )}
          </div>
        )}

        {/* Create Board Modal */}
        <Modal
          isOpen={isCreateModalOpen}
          onClose={() => {
            setIsCreateModalOpen(false);
            setNewBoardTitle('');
            setCreateError(null);
          }}
          title="Create New Board"
        >
          <form onSubmit={handleCreateBoard} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Board Title
                </label>
                <input
                  type="text"
                  value={newBoardTitle}
                  onChange={(e) => setNewBoardTitle(e.target.value)}
                  placeholder="Enter board title"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1.5"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-sm font-medium leading-none mb-3 block">
                  Board Color
                </label>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <ColorPicker
                    selected={newBoardColor}
                    onChange={setNewBoardColor}
                  />
                </div>
              </div>
            </div>

            {createError && (
              <div className="text-red-500 text-sm">
                {createError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => {
                setIsCreateModalOpen(false);
                setNewBoardTitle('');
                setNewBoardColor('blue');
                setCreateError(null);
              }}>Cancel</Button>
              <Button type="submit">Create board</Button>
            </div>
          </form>
        </Modal>
      </div>
    </>
  );
}
