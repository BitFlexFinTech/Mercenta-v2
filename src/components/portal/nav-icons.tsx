import { Building2, FileText, LayoutDashboard, Mail, Package, Plane, Truck, Undo2 } from 'lucide-react'

import type { NavIconName } from '@/config/portal-nav'

/** Resolves a nav icon NAME to its component. Client-side only, where functions are allowed. */
export const NAV_ICONS: Record<NavIconName, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  po: FileText,
  truck: Truck,
  claims: Undo2,
  catalog: Package,
  brands: Building2,
  plane: Plane,
  mail: Mail
}