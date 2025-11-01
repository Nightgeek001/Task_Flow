export type KanbanColor = {
  id: string;
  name: string;
  background: string;
  hover: string;
  border: string;
  text: string;
};

export const kanbanColors = {
  green: {
    id: 'green',
    name: 'Green',
    background: 'bg-emerald-500',
    hover: 'hover:bg-emerald-600',
    border: 'border-emerald-600',
    text: 'text-white'
  },
  blue: {
    id: 'blue',
    name: 'Blue',
    background: 'bg-blue-500',
    hover: 'hover:bg-blue-600',
    border: 'border-blue-600',
    text: 'text-white'
  },
  purple: {
    id: 'purple',
    name: 'Purple',
    background: 'bg-purple-500',
    hover: 'hover:bg-purple-600',
    border: 'border-purple-600',
    text: 'text-white'
  },
  yellow: {
    id: 'yellow',
    name: 'Yellow',
    background: 'bg-amber-500',
    hover: 'hover:bg-amber-600',
    border: 'border-amber-600',
    text: 'text-white'
  },
  red: {
    id: 'red',
    name: 'Red',
    background: 'bg-red-500',
    hover: 'hover:bg-red-600',
    border: 'border-red-600',
    text: 'text-white'
  },
  pink: {
    id: 'pink',
    name: 'Pink',
    background: 'bg-pink-500',
    hover: 'hover:bg-pink-600',
    border: 'border-pink-600',
    text: 'text-white'
  },
  indigo: {
    id: 'indigo',
    name: 'Indigo',
    background: 'bg-indigo-500',
    hover: 'hover:bg-indigo-600',
    border: 'border-indigo-600',
    text: 'text-white'
  },
  orange: {
    id: 'orange',
    name: 'Orange',
    background: 'bg-orange-500',
    hover: 'hover:bg-orange-600',
    border: 'border-orange-600',
    text: 'text-white'
  }
} as const;

export type KanbanColorKey = keyof typeof kanbanColors;