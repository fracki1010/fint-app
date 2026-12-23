import { AppShellSkeleton } from "@shared/components/skeleton/screens";
import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import PlanGuard from "@shared/components/PlanGuard";
import { useAuth } from "@features/auth/hooks/useAuth";

const MobileLayout = lazy(() => import("@shared/layouts/MobileLayout"));
const FinancialLayout = lazy(
  () => import("@features/financial/components/FinancialLayout"),
);
const DashboardPage = lazy(() => import("@features/dashboard/pages/Dashboard"));
const ProductsPage = lazy(() => import("@features/products/pages/Products"));
const ClientsPage = lazy(() => import("@features/clients/pages/Clients"));
const SalesPage = lazy(() => import("@features/sales/pages/Sales"));
const CashClosingPage = lazy(
  () => import("@features/cash-closing/pages/CashClosing"),
);
const MovementsPage = lazy(() => import("@features/products/pages/Movements"));
const MovementDetailPage = lazy(
  () => import("@features/products/pages/MovementDetail"),
);
const SettingsPage = lazy(() => import("@features/settings/pages/Settings"));
const ProfilePage = lazy(() => import("@features/auth/pages/Profile"));
const NewOperationPage = lazy(
  () => import("@features/sales/pages/NewOperation"),
);
const LoginPage = lazy(() => import("@features/auth/pages/Login"));
const ActivatePage = lazy(() => import("@features/auth/pages/Activate"));
const ForgotPasswordPage = lazy(
  () => import("@features/auth/pages/ForgotPassword"),
);
const PurchasesPage = lazy(() => import("@features/purchases/pages/Purchases"));
const SupplierAccountPage = lazy(
  () => import("@features/purchases/pages/SupplierAccount"),
);
const BillOfMaterialsPage = lazy(
  () => import("@features/bill-of-materials/pages/BillOfMaterials"),
);
const CombosPage = lazy(() => import("@features/combos/pages/CombosPage"));
const SuppliersPage = lazy(() => import("@features/suppliers/pages/Suppliers"));
const TeamPage = lazy(() => import("@features/team/pages/Team"));
const MemberProfilePage = lazy(
  () => import("@features/team/pages/MemberProfile"),
);
const AdminDashboard = lazy(
  () => import("@features/admin/pages/AdminDashboard"),
);
const CompanyPage = lazy(() => import("@features/admin/pages/CompanyPage"));
const ComplementsPage = lazy(
  () => import("@features/admin/pages/ComplementsPage"),
);
const LocationsPage = lazy(
  () => import("@features/locations/pages/LocationsPage"),
);
const LocationDetailPage = lazy(
  () => import("@features/locations/pages/LocationDetailPage"),
);
const LocationProductPage = lazy(
  () => import("@features/locations/pages/LocationProductPage"),
);
const ClientAccountPage = lazy(
  () => import("@features/clients/pages/ClientAccount"),
);
const ClientAccountDetailPage = lazy(
  () => import("@features/clients/pages/ClientAccountDetail"),
);
const SupplierAccountDetailPage = lazy(
  () => import("@features/purchases/pages/SupplierAccountDetail"),
);
const QuickSalePage = lazy(() => import("@features/sales/pages/QuickSale"));
const NotFoundPage = lazy(() => import("@features/shared/pages/NotFound"));
const FinancialDashboardPage = lazy(
  () => import("@features/financial/pages/FinancialDashboard"),
);
const AccountingStatementsPage = lazy(
  () => import("@features/financial/pages/AccountingStatements"),
);
const ProductAnalysisPage = lazy(
  () => import("@features/financial/pages/ProductAnalysis"),
);
const SpeculationsProjectionsPage = lazy(
  () => import("@features/financial/pages/SpeculationsProjections"),
);
const PurchasesDashboardPage = lazy(
  () => import("@features/financial/pages/PurchasesDashboard"),
);
const IvaReportsPage = lazy(
  () => import("@features/financial/pages/IvaReports"),
);
const PaymentOrdersPage = lazy(
  () => import("@features/purchases/pages/PaymentOrders"),
);
const PaymentOrderFormPage = lazy(
  () => import("@features/purchases/pages/PaymentOrderForm"),
);
const TreasuryDashboardPage = lazy(
  () => import("@features/financial/pages/TreasuryDashboard"),
);
const CostCentersPage = lazy(
  () => import("@features/financial/pages/CostCenters"),
);
const CashMovementsPage = lazy(
  () => import("@features/financial/pages/CashMovements"),
);
const SuperAdminDashboardPage = lazy(
  () => import("@features/superadmin/pages/SuperAdminDashboard"),
);
const TenantListPage = lazy(
  () => import("@features/superadmin/pages/TenantList"),
);
const TenantCreatePage = lazy(
  () => import("@features/superadmin/pages/TenantCreate"),
);
const TenantDetailPage = lazy(
  () => import("@features/superadmin/pages/TenantDetail"),
);
const AuditLogPage = lazy(
  () => import("@features/superadmin/pages/AuditLogPage"),
);
const PricingPage = lazy(
  () => import("@features/superadmin/pages/PricingPage"),
);
const BankAccountsPage = lazy(
  () => import("@features/banking/pages/BankAccounts"),
);
const BankTransactionsPage = lazy(
  () => import("@features/banking/pages/BankTransactions"),
);
const ReconciliationPage = lazy(
  () => import("@features/banking/pages/Reconciliation"),
);
const QuotesPage = lazy(() => import("@features/quotes/pages/Quotes"));
const QuoteDetailPage = lazy(
  () => import("@features/quotes/pages/QuoteDetail"),
);
const QuoteFormPage = lazy(() => import("@features/quotes/pages/QuoteForm"));

function FullScreenLoader() {
  return <AppShellSkeleton />;
}

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <FullScreenLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate replace to="/login" />;
  }

  return <>{children}</>;
}

function SuperAdminRouteGuard() {
  const { user } = useAuth();

  if (!user?.isSuperAdmin) {
    return <Navigate replace to="/" />;
  }

  return <Outlet />;
}

// A sucursal user only gets sales and its own place's stock. Everything else goes to Ventas.
const SUCURSAL_ALLOWED_PATHS = [
  "/sales",
  "/new-operation",
  "/quick-sale",
  "/locations",
  "/perfil",
];

function RegularRouteGuard({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (user?.isSuperAdmin) {
    return <Navigate replace to="/superadmin" />;
  }
  // A sucursal user goes straight to its own place instead of the places list.
  if (user?.role === "sucursal" && user.location && pathname === "/locations") {
    return <Navigate replace to={`/locations/${user.location}`} />;
  }
  const allowed = SUCURSAL_ALLOWED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (user?.role === "sucursal" && !allowed) {
    return <Navigate replace to="/sales" />;
  }

  return <>{children}</>;
}

function App() {
  const { isAuthenticated, user } = useAuth();

  return (
    <Suspense fallback={<FullScreenLoader />}>
      <Routes>
        <Route
          element={
            isAuthenticated ? (
              user?.isSuperAdmin ? (
                <Navigate replace to="/superadmin" />
              ) : (
                <Navigate replace to="/" />
              )
            ) : (
              <LoginPage />
            )
          }
          path="/login"
        />
        {/* Public: the invited person sets their password from the WhatsApp link. */}
        <Route element={<ActivatePage />} path="/activar" />
        <Route element={<ForgotPasswordPage />} path="/recuperar-contrasena" />

        {/* SuperAdmin Routes — separate from the regular app */}
        <Route
          element={
            <ProtectedLayout>
              <SuperAdminRouteGuard />
            </ProtectedLayout>
          }
        >
          <Route element={<SuperAdminDashboardPage />} path="/superadmin" />
          <Route element={<TenantListPage />} path="/superadmin/tenants" />
          <Route
            element={<TenantCreatePage />}
            path="/superadmin/tenants/new"
          />
          <Route
            element={<TenantDetailPage />}
            path="/superadmin/tenants/:tenantId"
          />
          <Route element={<AuditLogPage />} path="/superadmin/audit" />
          <Route element={<PricingPage />} path="/superadmin/pricing" />
        </Route>

        {/* Regular App Routes — superadmins can't access these */}
        <Route
          element={
            <ProtectedLayout>
              <RegularRouteGuard>
                <MobileLayout />
              </RegularRouteGuard>
            </ProtectedLayout>
          }
        >
          <Route element={<DashboardPage />} path="/" />
          <Route element={<ProductsPage />} path="/products" />
          <Route element={<ProductsPage />} path="/products/:productId" />
          <Route element={<ClientsPage />} path="/clients" />
          <Route element={<ClientsPage />} path="/clients/:clientId" />
          <Route element={<SalesPage />} path="/sales" />
          <Route element={<SalesPage />} path="/sales/:orderId" />
          <Route
            element={
              <PlanGuard feature="cash_management">
                <CashClosingPage />
              </PlanGuard>
            }
            path="/cash-closing"
          />
          <Route
            element={
              <PlanGuard feature="cash_management">
                <CashMovementsPage />
              </PlanGuard>
            }
            path="/financial/cash-movements"
          />
          <Route element={<MovementsPage />} path="/movements" />
          <Route
            element={<MovementDetailPage />}
            path="/movements/:movementId"
          />
          <Route element={<QuickSalePage />} path="/quick-sale" />
          <Route element={<NewOperationPage />} path="/new-operation" />
          <Route
            element={<Navigate replace to="/products?deprecated=supplies" />}
            path="/supplies"
          />
          <Route
            element={<Navigate replace to="/products?deprecated=supplies" />}
            path="/supplies/:supplyId"
          />
          <Route
            element={
              <PlanGuard feature="supplier_account">
                <PurchasesPage />
              </PlanGuard>
            }
            path="/purchases"
          />
          <Route
            element={
              <PlanGuard feature="supplier_account">
                <PurchasesPage />
              </PlanGuard>
            }
            path="/purchases/:purchaseId"
          />
          <Route
            element={
              <PlanGuard feature="supplier_account">
                <SupplierAccountPage />
              </PlanGuard>
            }
            path="/supplier-account"
          />
          <Route
            element={
              <PlanGuard feature="supplier_account">
                <SupplierAccountDetailPage />
              </PlanGuard>
            }
            path="/supplier-account/:supplierId"
          />
          <Route
            element={
              <PlanGuard feature="bill_of_materials">
                <BillOfMaterialsPage />
              </PlanGuard>
            }
            path="/recipes"
          />
          <Route
            element={
              <PlanGuard feature="bill_of_materials">
                <BillOfMaterialsPage />
              </PlanGuard>
            }
            path="/bill-of-materials"
          />
          <Route
            element={
              <PlanGuard feature="combos">
                <CombosPage />
              </PlanGuard>
            }
            path="/combos"
          />
          <Route
            element={
              <PlanGuard feature="supplier_account">
                <SuppliersPage />
              </PlanGuard>
            }
            path="/suppliers"
          />
          <Route element={<AdminDashboard />} path="/admin" />
          <Route
            element={
              <PlanGuard feature="team_management">
                <TeamPage />
              </PlanGuard>
            }
            path="/admin/team"
          />
          <Route element={<CompanyPage />} path="/admin/company" />
          <Route element={<ComplementsPage />} path="/complements" />
          <Route
            element={
              <PlanGuard feature="multi_location">
                <LocationsPage />
              </PlanGuard>
            }
            path="/locations"
          />
          <Route
            element={
              <PlanGuard feature="multi_location">
                <LocationDetailPage />
              </PlanGuard>
            }
            path="/locations/:locationId"
          />
          <Route
            element={
              <PlanGuard feature="multi_location">
                <LocationProductPage />
              </PlanGuard>
            }
            path="/locations/:locationId/products/:productId"
          />
          <Route
            element={
              <PlanGuard feature="team_management">
                <TeamPage />
              </PlanGuard>
            }
            path="/team"
          />
          <Route
            element={
              <PlanGuard feature="team_management">
                <PlanGuard feature="multi_location">
                  <MemberProfilePage />
                </PlanGuard>
              </PlanGuard>
            }
            path="/team/:memberId"
          />
          <Route
            element={
              <PlanGuard feature="client_account">
                <ClientAccountPage />
              </PlanGuard>
            }
            path="/client-account"
          />
          <Route
            element={
              <PlanGuard feature="client_account">
                <ClientAccountDetailPage />
              </PlanGuard>
            }
            path="/client-account/:clientId"
          />
          <Route element={<SettingsPage />} path="/settings" />
          <Route element={<ProfilePage />} path="/perfil" />
          <Route
            element={
              <PlanGuard feature="financial_center">
                <FinancialLayout />
              </PlanGuard>
            }
          >
            <Route
              element={<Navigate replace to="/financial/dashboard" />}
              path="/financial"
            />
            <Route
              element={<FinancialDashboardPage />}
              path="/financial/dashboard"
            />
            <Route
              element={<AccountingStatementsPage />}
              path="/financial/accounting"
            />
            <Route
              element={<ProductAnalysisPage />}
              path="/financial/product-analysis"
            />
            <Route
              element={<SpeculationsProjectionsPage />}
              path="/financial/projections"
            />
            <Route
              element={
                <PlanGuard feature="supplier_account">
                  <PurchasesDashboardPage />
                </PlanGuard>
              }
              path="/financial/purchases"
            />
            <Route
              element={<CostCentersPage />}
              path="/financial/cost-centers"
            />
            <Route element={<IvaReportsPage />} path="/financial/iva-reports" />
          </Route>
          <Route
            element={
              <PlanGuard feature="banking">
                <FinancialLayout />
              </PlanGuard>
            }
          >
            <Route
              element={<TreasuryDashboardPage />}
              path="/financial/treasury"
            />
          </Route>
          <Route
            element={
              <PlanGuard feature="banking">
                <BankAccountsPage />
              </PlanGuard>
            }
            path="/banking"
          />
          <Route
            element={
              <PlanGuard feature="banking">
                <BankTransactionsPage />
              </PlanGuard>
            }
            path="/banking/:id/transactions"
          />
          <Route
            element={
              <PlanGuard feature="banking">
                <ReconciliationPage />
              </PlanGuard>
            }
            path="/banking/:id/reconciliation"
          />
          <Route
            element={
              <PlanGuard feature="supplier_account">
                <PaymentOrdersPage />
              </PlanGuard>
            }
            path="/supplier-payments"
          />
          <Route
            element={
              <PlanGuard feature="supplier_account">
                <PaymentOrderFormPage />
              </PlanGuard>
            }
            path="/supplier-payments/new"
          />
          <Route
            element={
              <PlanGuard feature="quotes">
                <QuotesPage />
              </PlanGuard>
            }
            path="/quotes"
          />
          <Route
            element={
              <PlanGuard feature="quotes">
                <QuoteFormPage />
              </PlanGuard>
            }
            path="/quotes/new"
          />
          <Route
            element={
              <PlanGuard feature="quotes">
                <QuoteDetailPage />
              </PlanGuard>
            }
            path="/quotes/:id"
          />
          <Route
            element={
              <PlanGuard feature="quotes">
                <QuoteFormPage />
              </PlanGuard>
            }
            path="/quotes/:id/edit"
          />
          <Route element={<NotFoundPage />} path="*" />
        </Route>
      </Routes>
    </Suspense>
  );
}
export default App;
