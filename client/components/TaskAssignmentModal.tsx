'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import api from '@/lib/api';

interface User {
  id: string;
  email: string;
  username: string;
}

interface TaskAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  cardId: string;
  boardId: string;
  assignedUsers: User[];
  onAssign: (users: User[]) => void;
}

export default function TaskAssignmentModal({
  isOpen,
  onClose,
  cardId,
  boardId,
  assignedUsers,
  onAssign,
}: TaskAssignmentModalProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      loadBoardMembers();
      // Initialize selected users from props
      setSelectedUsers(new Set(assignedUsers.map(u => u.id)));
    }
  }, [isOpen, assignedUsers]);

  async function loadBoardMembers() {
    try {
      setLoading(true);
      const response = await api.get(`/boards/${boardId}/collaborators`);
      const allUsers = [
        response.data.owner,
        ...response.data.members.map((m: any) => m.user)
      ];
      setUsers(allUsers);
    } catch (error) {
      console.error('Failed to load board members:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleAssign() {
    try {
      const selectedUsersList = users.filter(user => selectedUsers.has(user.id));
      await api.post(`/cards/${cardId}/assignees`, {
        userIds: Array.from(selectedUsers)
      });
      onAssign(selectedUsersList);
      onClose();
    } catch (error) {
      console.error('Failed to assign users:', error);
    }
  }

  function toggleUser(userId: string) {
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedUsers(newSelected);
  }

  function getInitials(username: string) {
    return username
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase();
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Assign Task</DialogTitle>
          <DialogDescription>
            Select team members to assign to this task.
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="max-h-[300px] mt-4">
          {loading ? (
            <div className="py-4 text-center text-muted-foreground">
              Loading members...
            </div>
          ) : (
            <div className="space-y-4">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center space-x-4 py-2"
                >
                  <Checkbox
                    id={user.id}
                    checked={selectedUsers.has(user.id)}
                    onCheckedChange={() => toggleUser(user.id)}
                  />
                  <label
                    htmlFor={user.id}
                    className="flex items-center space-x-3 cursor-pointer"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback>
                        {getInitials(user.username)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium leading-none">
                        {user.username}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </label>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="mt-6 flex justify-end space-x-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleAssign} disabled={loading}>
            Assign
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}