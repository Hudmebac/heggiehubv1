import type React from 'react';

export interface Project {
  title: string;
  description: string;
  imageUrl: string; // Kept for potential future use or data completeness
  imageHint: string; // For AI hint
  tags: string[];
  liveUrl?: string;
  repoUrl?: string;
  type: 'feature' | 'tool';
  moreInfo?: string;
  tagline?: string; // Short line shown on the card
  kind?: string; // Card badge, e.g. Game, App, Book, Research
  year?: number;
  icon?: React.ComponentType<{ className?: string }>; // Optional icon component
}
