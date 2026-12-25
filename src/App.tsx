import { createBrowserRouter, Navigate, RouterProvider, useLocation, useParams } from 'react-router'
import { PortalLayout, PublicLayout, RootLayout } from './components/layout/Layout'
import { VendorProvider } from './context/VendorProvider'
import { AdminActivityPage } from './pages/admin/AdminActivityPage'
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage'
import { AdminListingPage } from './pages/admin/AdminListingPage'
import { AdminListingsPage } from './pages/admin/AdminListingsPage'
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage'
import { BrandPage } from './pages/BrandPage'
import { HomePage } from './pages/HomePage'
import { LandingPage } from './pages/LandingPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PortalLoginPage } from './pages/PortalLoginPage'
import { PrototypeTestPage } from './pages/PrototypeTestPage'
import { ComparePage } from './pages/student/ComparePage'
import { VendorHomePage } from './pages/vendor/VendorHomePage'
import { VendorPreviewPage } from './pages/vendor/VendorPreviewPage'
import { VendorDetailsPage } from './pages/VendorDetailsPage'
import { AdminShopEditPage, VendorEditPage } from './pages/VendorEditPage'
import { VendorsPage } from './pages/VendorsPage'

/** Old single-site URLs keep working: they now open the student or vendor portal. */
function RedirectToStudentVendors() {
  const { id } = useParams()
  const { search } = useLocation()
  return <Navigate to={`/student/vendors${id ? `/${id}` : ''}${search}`} replace />
}

// A data router is used so the listing editor can block navigation with unsaved changes.
const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <LandingPage /> },

      // Sign-in pages: one per portal, each in that portal's colours.
      { path: 'student/login', element: <PortalLoginPage role="student" /> },
      { path: 'vendor/login', element: <PortalLoginPage role="vendor" /> },
      { path: 'admin/login', element: <PortalLoginPage role="admin" /> },

      {
        path: 'student',
        element: <PortalLayout role="student" />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: 'dashboard', element: <HomePage /> },
          { path: 'vendors', element: <VendorsPage /> },
          { path: 'vendors/:id', element: <VendorDetailsPage /> },
          { path: 'compare', element: <ComparePage /> },
        ],
      },
      {
        path: 'vendor',
        element: <PortalLayout role="vendor" />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: 'dashboard', element: <VendorHomePage /> },
          { path: 'profile', element: <VendorEditPage mode="edit" /> },
          { path: 'onboarding', element: <VendorEditPage mode="new" /> },
          { path: 'preview', element: <VendorPreviewPage /> },
        ],
      },
      {
        path: 'admin',
        element: <PortalLayout role="admin" />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: 'dashboard', element: <AdminOverviewPage /> },
          { path: 'listings', element: <AdminListingsPage /> },
          { path: 'listings/:id', element: <AdminListingPage /> },
          { path: 'listings/:id/edit', element: <AdminShopEditPage mode="edit" /> },
          { path: 'shops/new', element: <AdminShopEditPage mode="new" /> },
          { path: 'categories', element: <AdminCategoriesPage /> },
          { path: 'activity', element: <AdminActivityPage /> },
        ],
      },

      { path: 'vendors', element: <RedirectToStudentVendors /> },
      { path: 'vendors/:id', element: <RedirectToStudentVendors /> },
      { path: 'vendor-dashboard/*', element: <Navigate to="/vendor/dashboard" replace /> },

      {
        element: <PublicLayout />,
        children: [
          { path: 'prototype', element: <PrototypeTestPage /> },
          { path: 'brand', element: <BrandPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])

export default function App() {
  return (
    <VendorProvider>
      <RouterProvider router={router} />
    </VendorProvider>
  )
}
