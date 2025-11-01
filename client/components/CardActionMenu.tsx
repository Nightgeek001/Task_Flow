import { MoreHorizontal, UserPlus, UserMinus, CheckCircle2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useState } from 'react';

interface CardActionMenuProps {
  cardId: string;
  onAssign: () => void;
  onRemoveAssignee?: (userId: string) => Promise<void>;
  onUpdateStatus?: (status: 'todo' | 'in-progress' | 'completed') => Promise<void>;
  assignees: Array<{ id: string; username: string }>;
  status?: 'todo' | 'in-progress' | 'completed';
  isLoading?: boolean;
}

export default function CardActionMenu({ 
  cardId, 
  onAssign, 
  onRemoveAssignee,
  onUpdateStatus,
  assignees,
  status = 'todo',
  isLoading = false
}: CardActionMenuProps) {
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  function getInitials(username: string) {
    return username
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase();
  }

  async function handleRemoveAssignee(userId: string, username: string) {
    if (!onRemoveAssignee) return;
    
    try {
      setActionInProgress(`remove-${userId}`);
      await onRemoveAssignee(userId);
    } catch (error) {
      console.error('Error removing assignee:', error);
    } finally {
      setActionInProgress(null);
    }
  }

  async function handleStatusUpdate(newStatus: 'todo' | 'in-progress' | 'completed') {
    if (!onUpdateStatus) return;
    
    try {
      setActionInProgress(`status-${newStatus}`);
      await onUpdateStatus(newStatus);
    } catch (error) {
      console.error('Error updating status:', error);
    } finally {
      setActionInProgress(null);
    }
  }

  const statusLabels = {
    'todo': 'To Do',
    'in-progress': 'In Progress',
    'completed': 'Completed'
  };

  return (
    <TooltipProvider>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild disabled={isLoading}>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>Card Actions</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Assignees</DropdownMenuLabel>
          <div className="px-2 py-1.5">
            {assignees.length > 0 ? (
              <div className="flex flex-col gap-2">
                {assignees.map((user) => (
                  <div key={user.id} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Avatar className="h-6 w-6 border-2 border-background">
                        <AvatarFallback className="text-xs">
                          {getInitials(user.username)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="ml-2 text-sm">{user.username}</span>
                    </div>
                    {onRemoveAssignee && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        disabled={actionInProgress === `remove-${user.id}`}
                        onClick={() => handleRemoveAssignee(user.id, user.username)}
                      >
                        <UserMinus className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No assignees</p>
            )}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={onAssign}
            disabled={isLoading || actionInProgress !== null}
          >
            <UserPlus className="mr-2 h-4 w-4" />
            <span>Assign Members</span>
          </DropdownMenuItem>

          {onUpdateStatus && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuSub>
                <DropdownMenuSubTrigger
                  disabled={isLoading || actionInProgress !== null}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  <span>Status: {statusLabels[status]}</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {Object.entries(statusLabels).map(([value, label]) => (
                    <DropdownMenuItem
                      key={value}
                      disabled={status === value || actionInProgress === `status-${value}`}
                      onClick={() => handleStatusUpdate(value as 'todo' | 'in-progress' | 'completed')}
                    >
                      <CheckCircle2 className={`mr-2 h-4 w-4 ${status === value ? 'opacity-100' : 'opacity-0'}`} />
                      <span>{label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </TooltipProvider>
  );
}