'use client';

import { Check } from 'lucide-react';
import { kanbanColors, type KanbanColorKey } from '@/lib/colors';
import { cn } from '@/lib/utils';

interface ColorPickerProps {
  selected?: KanbanColorKey;
  onChange?: (color: KanbanColorKey) => void;
  className?: string;
}

export function ColorPicker({ selected, onChange, className }: ColorPickerProps) {
  const colors = [
    { id: 'red', bg: 'bg-red-500' },
    { id: 'blue', bg: 'bg-blue-500' },
    { id: 'green', bg: 'bg-green-500' },
    { id: 'yellow', bg: 'bg-yellow-500' },
    { id: 'purple', bg: 'bg-purple-500' },
    { id: 'pink', bg: 'bg-pink-500' },
    { id: 'indigo', bg: 'bg-indigo-500' },
    { id: 'orange', bg: 'bg-orange-500' },
  ];

  return (
    <div className="grid grid-cols-4 gap-4">
      {colors.map((color) => (
        <button
          key={color.id}
          type="button"
          onClick={() => onChange?.(color.id as KanbanColorKey)}
          className={cn(
            'w-12 h-12 rounded-full',
            color.bg,
            selected === color.id && 'ring-2 ring-offset-2 ring-black',
          )}
          title={color.id.charAt(0).toUpperCase() + color.id.slice(1)}
        >
          {selected === color.id && (
            <Check className="h-6 w-6 text-white mx-auto" />
          )}
        </button>
      ))}
    </div>
  );
}