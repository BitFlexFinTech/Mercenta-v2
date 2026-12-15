/**
 * Nav icons are stored as NAMES, never as components.
 * A server component cannot pass a function (a React component) to a client component, so
 * putting the icon here would crash the shell at RENDER time while still passing typecheck
 * and build. The name is resolved inside the client sidebar (nav-icons.tsx).
 */
export type NavIconName = 'overview' | 'po' | 'truck' | 'claims' | 'catalog' | 'brands' | 'plane' | 'mail'

export type PortalRole = 'admin' | 'brand'

export type NavItem = {
  title: string
  href: string
  icon: NavIconName

  /** exact: only this URL highlights. Without it, /dashboard would stay active on /dashboard/catalog. */
  exact?: boolean
}

export const brandNav: NavItem[] = [
  { title: 'Overview', href: '/dashboard', icon: 'overview', exact: true },
  { title: 'Purchase Orders', href: '/dashboard/purchase-orders', icon: 'po' },
  { title: 'Shipments', href: '/dashboard/shipments', icon: 'truck' },
  { title: 'Returns & Chargebacks', href: '/dashboard/returns-chargebacks', icon: 'claims' },
  { title: 'Catalog & SKUs', href: '/dashboard/catalog', icon: 'catalog' }
]

export const adminNav: NavItem[] = [
  { title: 'Control Tower', href: '/admin', icon: 'overview', exact: true },
  { title: 'Brands & SKU Approvals', href: '/admin/brands', icon: 'brands' },
  { title: 'DHL Logistics', href: '/admin/logistics', icon: 'plane' },
  { title: 'Mail', href: '/admin/mail', icon: 'mail' }
]

export function navForRole(role: PortalRole) {
  return role === 'admin' ? adminNav : brandNav
}

/** Single source of truth for "is this nav item the active one?" */
export function isNavItemActive(item: NavItem, pathname: string) {
  if (item.exact) return pathname === item.href

  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}