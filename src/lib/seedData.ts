import { TodoItem, PackedEssential } from '../types';

export const DEFAULT_TODO_TEMPLATE: Omit<TodoItem, 'id'>[] = [
  { text: 'Check passport expiration & visa / entry requirements', timing: 'weeks_before', done: false },
  { text: 'Book airport transit & intercity trains', timing: 'weeks_before', done: false },
  { text: 'Arrange mail hold & plant / pet care', timing: 'week_of', done: false },
  { text: 'Download offline Google Maps for destination(s)', timing: 'week_of', done: false },
  { text: 'Confirm hotel check-in instructions & door codes', timing: 'week_of', done: false },
  { text: 'Online flight check-in (24h before departure)', timing: 'day_before', done: false },
  { text: 'Charge power bank, headphones & camera batteries', timing: 'day_before', done: false },
];

export const ESSENTIALS_TEMPLATES: Record<'weekend' | 'international', Omit<PackedEssential, 'id'>[]> = {
  weekend: [
    { name: 'Toothbrush & toothpaste', category: 'toiletries', packed: false },
    { name: 'Skincare & SPF', category: 'toiletries', packed: false },
    { name: 'Phone charger & cable', category: 'tech', packed: false },
    { name: 'Headphones', category: 'tech', packed: false },
    { name: 'ID & credit cards', category: 'documents', packed: false },
    { name: 'Sunglasses', category: 'gear', packed: false },
  ],
  international: [
    { name: 'Passport', category: 'documents', packed: false },
    { name: 'Travel insurance details', category: 'documents', packed: false },
    { name: 'Universal power adapter', category: 'tech', packed: false },
    { name: 'Portable power bank', category: 'tech', packed: false },
    { name: 'Phone charger & USB-C cables', category: 'tech', packed: false },
    { name: 'Noise-cancelling headphones', category: 'tech', packed: false },
    { name: 'Toiletries bag (TSA 100ml)', category: 'toiletries', packed: false },
    { name: 'Medications & electrolytes', category: 'health', packed: false },
    { name: 'Reusable tote & water bottle', category: 'gear', packed: false },
  ],
};
