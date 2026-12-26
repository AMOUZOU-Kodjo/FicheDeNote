import {
  BarChart3,
  FileText,
  LayoutDashboard,
  PenLine,
  School,
  Settings,
} from 'lucide-react';

export const NAVIGATION = Object.freeze([
  { to: '/tableau-de-bord', label: 'Tableau de bord', icon: LayoutDashboard },
  { to: '/classes', label: 'Classes', icon: School },
  { to: '/grades', label: 'Saisie des notes', icon: PenLine },
  { to: '/results', label: 'Résultats', icon: BarChart3 },
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/settings', label: 'Paramètres', icon: Settings },
]);
