import type React from 'react';

export interface Project {
  title: string;
  description: string;
  imageUrl: string;
  imageHint: string;
  tags: string[];
  liveUrl?: string;
  repoUrl?: string;
  type: 'feature' | 'tool';
  moreInfo?: string;
  tagline?: string; // Short line shown on the card
  kind?: string; // Card badge, e.g. Game, Web App, Research
  room?: string; // Short room name on the office floor plan
  year?: number;
  shots?: string[]; // Screenshots of the live site, newest first
  icon?: React.ComponentType<{ className?: string }>; // Optional icon component
}
