import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import api from '../../lib/api';
import Modal from '../../components/Modal';
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from 'react-beautiful-dnd';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Bell, Search, LayoutGrid, Plus, MoreVertical } from 'lucide-react';
import CardActionMenu from '@/components/CardActionMenu';
import TaskAssignmentModal from '@/components/TaskAssignmentModal';
import { ColorPicker } from '@/components/ui/color-picker';
import { kanbanColors, type KanbanColorKey } from '@/lib/colors';
import { cn } from '@/lib/utils';

type Card = { 
  id: string; 
  title: string; 
  description?: string; 
  order: number;
  color?: KanbanColorKey;
  assignees?: Array<{ id: string; username: string; email: string }>;
};
type List = { 
  id: string; 
  title: string; 
  order: number; 
  color?: KanbanColorKey;
  cards: Card[] 
};
type Board = { 
  id: string; 
  title: string; 
  color?: KanbanColorKey;
  lists: List[] 
};

export default function BoardPage() {
  const router = useRouter();
  const { id } = router.query;
  const [board, setBoard] = useState<Board | null>(null);
  const [isCreateListOpen, setIsCreateListOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [newListColor, setNewListColor] = useState<KanbanColorKey>('blue');
  const [createListError, setCreateListError] = useState<string | null>(null);
  const [isCreateCardOpen, setIsCreateCardOpen] = useState(false);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardDescription, setNewCardDescription] = useState('');
  const [newCardColor, setNewCardColor] = useState<KanbanColorKey>('blue');
  const [createCardError, setCreateCardError] = useState<string | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  // Handler for creating a new list
  // Effect to load board data

  useEffect(() => {
    // Check authentication first
    const token = localStorage.getItem('tf_token');
    if (!token) {
      router.replace('/login');
      return;
    }

    if (!id) return;

    (async () => {
      try {
        const res = await api.get(`/boards/${id}`);
        setBoard(res.data);
      } catch (e: any) {
        console.error(e);
        // If we get a 401 or 404, redirect appropriately
        if (e.response?.status === 401) {
          localStorage.removeItem('tf_token');
          router.replace('/login');
        } else if (e.response?.status === 404) {
          router.replace('/boards');
        }
      }
    })();
  }, [id, router]);

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination || !board) return;
    const sourceDroppableId = result.source.droppableId;
    const destDroppableId = result.destination.droppableId;
    const sourceIndex = result.source.index;
    const destIndex = result.destination.index;

    // Find card id
    const sourceList = board.lists.find((l) => l.id === sourceDroppableId);
    if (!sourceList) return;
    const card = sourceList.cards[sourceIndex];
    if (!card) return;

    // Optimistic UI update
    const nextBoard: Board = JSON.parse(JSON.stringify(board));
    // Remove from source
    const src = nextBoard.lists.find((l) => l.id === sourceDroppableId)!;
    const [moved] = src.cards.splice(sourceIndex, 1);
    // Insert into dest
    const dst = nextBoard.lists.find((l) => l.id === destDroppableId)!;
    dst.cards.splice(destIndex, 0, moved);
    setBoard(nextBoard);

    // Send move to backend
    try {
      await api.put('/columns/cards/move', {
        cardId: card.id,
        sourceListId: sourceDroppableId,
        destinationListId: destDroppableId,
        newOrder: destIndex,
      });
    } catch (e) {
      console.error('Move failed, reverting', e);
      // Re-fetch board to revert
      const res = await api.get(`/boards/${id}`);
      setBoard(res.data);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('tf_token');
    router.replace('/login');
  };

  const handleAssign = (card: Card) => {
    setSelectedCard(card);
    setIsAssignModalOpen(true);
  };

  const handleAssignees = async (
    card: Card,
    users: Array<{ id: string; username: string; email: string }>
  ) => {
    try {
      await api.post(`/cards/${card.id}/assignees`, {
        userIds: users.map(u => u.id)
      });

      // Update board state with new assignees
      setBoard(prev => {
        if (!prev) return null;
        return {
          ...prev,
          lists: prev.lists.map(list => ({
            ...list,
            cards: list.cards.map(c =>
              c.id === card.id
                ? { ...c, assignees: users }
                : c
            )
          }))
        };
      });
    } catch (error) {
      console.error('Failed to update assignees:', error);
    }
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateListError(null);

    if (!newListTitle.trim()) {
      setCreateListError('List title is required');
      return;
    }

    try {
      console.log('Creating list with color:', newListColor);
      const res = await api.post(`/columns/${id}`, { 
        title: newListTitle.trim(),
        color: newListColor || 'blue'
      });
      
      const newList = { 
        ...res.data, 
        cards: [],
        color: res.data.color || newListColor || 'blue'
      };
      
      console.log('New list created:', newList);
      
      setBoard(prev => prev ? {
        ...prev,
        lists: [...prev.lists, newList]
      } : null);
      
      setNewListTitle('');
      setNewListColor('blue');
      setIsCreateListOpen(false);
    } catch (err: any) {
      console.error('Error creating list:', err);
      setCreateListError(err?.response?.data?.message || 'Failed to create list');
    }
  };

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateCardError(null);

    if (!newCardTitle.trim() || !selectedListId) {
      setCreateCardError('Card title and list selection are required');
      return;
    }

    try {
      const res = await api.post(`/columns/${selectedListId}/cards`, {
        title: newCardTitle.trim(),
        description: newCardDescription.trim(),
        color: newCardColor
      });

      setBoard(prev => {
        if (!prev) return null;
        return {
          ...prev,
          lists: prev.lists.map(list =>
            list.id === selectedListId
              ? { ...list, cards: [...list.cards, res.data] }
              : list
          )
        };
      });

      setNewCardTitle('');
      setNewCardDescription('');
      setIsCreateCardOpen(false);
      setSelectedListId(null);
    } catch (err: any) {
      setCreateCardError(err?.response?.data?.message || 'Failed to create card');
    }
  };

  if (!board) return (
    <>
      <nav className="nav">
        <div className="nav-content">
          <a href="/boards" className="logo">TaskFlow</a>
        </div>
      </nav>
      <div className="container">
        <div className="loading">Loading board...</div>
      </div>
    </>
  );

  return (
    <>
      {/* Top bar */}
      <div className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/boards" className="inline-flex items-center gap-2 text-base font-semibold">
              <LayoutGrid className="h-5 w-5" /> TaskFlow
            </Link>
            <nav className="hidden md:flex items-center gap-2 rounded-full border bg-muted/40 p-1 text-sm">
              <Link href="/boards" className="rounded-full px-3 py-1 bg-background text-foreground">Board</Link>
              <Link href="#" className="rounded-full px-3 py-1 text-muted-foreground hover:text-foreground">List</Link>
              <Link href="#" className="rounded-full px-3 py-1 text-muted-foreground hover:text-foreground">Schedule</Link>
              <Link href="#" className="rounded-full px-3 py-1 text-muted-foreground hover:text-foreground">Files</Link>
              <Link href="#" className="rounded-full px-3 py-1 text-muted-foreground hover:text-foreground">Report</Link>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon"><Search className="h-5 w-5" /></Button>
            <Button variant="ghost" size="icon"><Bell className="h-5 w-5" /></Button>
            <Avatar className="h-8 w-8">
              <AvatarImage src="/avatar1.jpg" />
              <AvatarFallback>TF</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        {/* Board header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Workspaces</span>
              <span>/</span>
              <span className="font-medium">Board</span>
            </div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold">{board.title}</h1>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-5 w-5" />
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              <Avatar className="h-8 w-8 ring-2 ring-background"><AvatarImage src="/avatar1.jpg" /><AvatarFallback>A</AvatarFallback></Avatar>
              <Avatar className="h-8 w-8 ring-2 ring-background"><AvatarImage src="/avatar2.jpg" /><AvatarFallback>B</AvatarFallback></Avatar>
              <Avatar className="h-8 w-8 ring-2 ring-background"><AvatarImage src="/avatar3.jpg" /><AvatarFallback>C</AvatarFallback></Avatar>
              <div className="h-8 w-8 rounded-full border bg-muted text-xs grid place-items-center">+4</div>
            </div>
            <Button onClick={() => {
              if (board.lists.length > 0) {
                setSelectedListId(board.lists[0].id);
                setIsCreateCardOpen(true);
              }
            }}>
              <Plus className="mr-2 h-4 w-4" /> Add task
            </Button>
            <Button variant="outline" onClick={() => setIsCreateListOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add list
            </Button>
          </div>
        </div>

        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-6 min-h-[calc(100vh-220px)]">
            {board.lists.map((list) => (
              <Droppable droppableId={list.id} key={list.id}>
                {(provided) => (
                  <div
                    className="w-[320px] shrink-0"
                    ref={provided.innerRef as any}
                    {...provided.droppableProps}
                  >
                    <Card className={cn(
                      "p-3",
                      list.color && kanbanColors[list.color].background,
                      list.color && "border-none shadow-sm",
                      "min-h-[120px]"
                    )}>
                      <div className="mb-3 flex items-center justify-between">
                        <div className={cn(
                          "flex items-center gap-3",
                          list.color ? kanbanColors[list.color].text : "text-foreground"
                        )}>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">{list.title}</span>
                            <span className={cn(
                              "rounded-full px-2 py-0.5 text-xs font-medium",
                              list.color ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                            )}>
                              {list.cards.length}
                            </span>
                          </div>
                        </div>
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className={cn(
                            "h-8 w-8 rounded-full",
                            list.color ? "hover:bg-white/20 text-white/80 hover:text-white" : "hover:bg-muted text-muted-foreground hover:text-foreground"
                          )}>
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </div>
                      <div>
                        {list.cards.map((c, idx) => (
                          <Draggable draggableId={c.id} index={idx} key={c.id}>
                            {(p) => (
                              <Card
                                ref={p.innerRef as any}
                                {...p.draggableProps}
                                {...p.dragHandleProps}
                                className={cn(
                                  "mb-3 cursor-grab shadow-sm overflow-hidden",
                                  c.color && kanbanColors[c.color].background,
                                  c.color ? "border-none" : "border hover:border-primary",
                                  "transform transition-all duration-200 hover:scale-[1.02] hover:shadow-md"
                                )}
                              >
                                <div className="p-3">
                                  <div className={cn(
                                    "text-sm font-medium flex items-center gap-2",
                                    c.color && kanbanColors[c.color].text
                                  )}>
                                    {c.title}
                                  </div>
                                  {c.description && (
                                    <div className={cn(
                                      "mt-2 text-xs",
                                      c.color ? "text-white/80" : "text-muted-foreground"
                                    )}>
                                      {c.description}
                                    </div>
                                  )}
                                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                                    <div className={cn(
                                      "h-full rounded-full",
                                      c.color ? "bg-white" : "bg-primary"
                                    )} style={{ width: '60%', transition: 'width 0.3s ease' }} />
                                  </div>
                                </div>
                                <div className={cn(
                                  "mt-3 pt-3 flex items-center justify-between",
                                  c.color ? "border-t border-white/10" : "border-t"
                                )}>
                                  <div className="flex items-center gap-2">
                                    <div className="flex -space-x-2">
                                      {c.assignees?.map((user) => (
                                        <Avatar 
                                          key={user.id} 
                                          className={cn(
                                            "h-6 w-6 ring-2",
                                            c.color ? "ring-black/10" : "ring-background"
                                          )}
                                        >
                                          <AvatarFallback className={cn(
                                            c.color ? "bg-white/20 text-white" : "bg-primary/10"
                                          )}>
                                            {user.username[0].toUpperCase()}
                                          </AvatarFallback>
                                        </Avatar>
                                      ))}
                                    </div>
                                    {(!c.assignees || c.assignees.length === 0) && (
                                      <span className={cn(
                                        "text-xs",
                                        c.color ? "text-white/60" : "text-muted-foreground"
                                      )}>
                                        No assignees
                                      </span>
                                    )}
                                  </div>
                                  <CardActionMenu 
                                    cardId={c.id}
                                    assignees={c.assignees || []}
                                    onAssign={() => handleAssign(c)}
                                    className={cn(
                                      c.color && "text-white/80 hover:text-white"
                                    )}
                                  />
                                </div>
                              </Card>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                        <Button
                          variant="ghost"
                          className={cn(
                            "mt-2 w-full justify-start font-normal",
                            list.color 
                              ? "text-white/80 hover:text-white hover:bg-white/10" 
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                          )}
                          onClick={() => {
                            setSelectedListId(list.id);
                            setIsCreateCardOpen(true);
                          }}
                        >
                          <Plus className="mr-2 h-4 w-4" /> Add task
                        </Button>
                      </div>
                    </Card>
                  </div>
                )}
              </Droppable>
            ))}

            {/* Add a new list button */}
            <div className="w-[320px] shrink-0">
              <Card className="flex h-full min-h-[120px] items-center justify-center border-dashed">
                <Button variant="outline" onClick={() => setIsCreateListOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Add list
                </Button>
              </Card>
            </div>
          </div>
        </DragDropContext>

        {/* Create List Modal */}
        <Modal
          isOpen={isCreateListOpen}
          onClose={() => {
            setIsCreateListOpen(false);
            setNewListTitle('');
            setCreateListError(null);
          }}
          title="Create New List"
        >
          <form onSubmit={handleCreateList} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  List Title
                </label>
                <input
                  type="text"
                  value={newListTitle}
                  onChange={(e) => setNewListTitle(e.target.value)}
                  placeholder="Enter list title"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1.5"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-sm font-medium">List Color</label>
                <ColorPicker
                  selected={newListColor}
                  onChange={setNewListColor}
                  className="mt-1"
                />
              </div>
            </div>

            {createListError && (
              <div className="error-message" style={{ marginBottom: 16 }}>
                {createListError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreateListOpen(false);
                  setNewListTitle('');
                  setNewListColor('blue');
                  setCreateListError(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit">
                Create List
              </Button>
            </div>
          </form>
        </Modal>

        {/* Create Card Modal */}
        <Modal
          isOpen={isCreateCardOpen}
          onClose={() => {
            setIsCreateCardOpen(false);
            setNewCardTitle('');
            setNewCardDescription('');
            setCreateCardError(null);
            setSelectedListId(null);
          }}
          title="Create New Card"
        >
          <form onSubmit={handleCreateCard} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Task Title
                </label>
                <input
                  type="text"
                  value={newCardTitle}
                  onChange={(e) => setNewCardTitle(e.target.value)}
                  placeholder="Enter task title"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1.5"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Description (optional)
                </label>
                <textarea
                  value={newCardDescription}
                  onChange={(e) => setNewCardDescription(e.target.value)}
                  placeholder="Add a more detailed description..."
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1.5 min-h-[80px] resize-vertical"
                />
              </div>

              <div>
                <label className="text-sm font-medium">Card Color</label>
                <ColorPicker
                  selected={newCardColor}
                  onChange={setNewCardColor}
                  className="mt-1"
                />
              </div>
            </div>

            {createCardError && (
              <div className="text-red-500 text-sm">
                {createCardError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreateCardOpen(false);
                  setNewCardTitle('');
                  setNewCardDescription('');
                  setNewCardColor('blue');
                  setCreateCardError(null);
                  setSelectedListId(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit">
                Create Task
              </Button>
            </div>
          </form>
        </Modal>

          {/* Task Assignment Modal */}
          {selectedCard && (
            <TaskAssignmentModal
              isOpen={isAssignModalOpen}
              onClose={() => {
                setIsAssignModalOpen(false);
                setSelectedCard(null);
              }}
              cardId={selectedCard.id}
              boardId={board.id}
              assignedUsers={selectedCard.assignees || []}
              onAssign={(users) => {
                handleAssignees(selectedCard, users);
                setIsAssignModalOpen(false);
                setSelectedCard(null);
              }}
            />
          )}

      </div>
    </>
  );
}
