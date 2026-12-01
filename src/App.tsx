import { lazy, Suspense } from "react";
import { Loader2 } from "lucide-react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import PlanGuard from "@shared/components/PlanGuard";
import ModeGuard from "@shared/components/ModeGuard";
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
const NewOperationPage = lazy(
  () => import("@features/sales/pages/NewOperation"),
);
const LoginPage = lazy(() => import("@features/auth/pages/Login"));
const PurchasesPage = lazy(() => import("@features/purchases/pages/Purchases"));
const SupplierAccountPage = lazy(
  () => import("@features/purchases/pages/SupplierAccount"),
);
const BillOfMaterialsPage = lazy(
  () => import("@features/bill-of-materials/pages/BillOfMaterials"),
);
const SuppliersPage = lazy(() => import("@features/suppliers/pages/Suppliers"));
const TeamPage = lazy(() => import("@features/team/pages/Team"));
const AdminDashboard = lazy(
  () => import("@features/admin/pages/AdminDashboard"),
);
const CompanyPage = lazy(() => import("@features/admin/pages/CompanyPage"));
const ComplementsPage = lazy(
  () => import("@features/admin/pages/ComplementsPage"),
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
const BranchStockPage = lazy(
  () => import("@features/locations/pages/BranchStock"),
);
const InventorySnapshotsPage = lazy(
  () => import("@features/inventory/pages/InventorySnapshots"),
);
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
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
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

// Routes a branch user (one tied to a location) may open. Everything else goes to Ventas.
const BRANCH_PATHS = ["/sales", "/new-operation", "/quick-sale", "/branch-stock"];

function RegularRouteGuard({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (user?.isSuperAdmin) {
    return <Navigate replace to="/superadmin" />;
  }

  const branchAllowed = BRANCH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  if (user?.location && !branchAllowed) {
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
              <ModeGuard minMode="full">
                <CashClosingPage />
              </ModeGuard>
            }
            path="/cash-closing"
          />
          <Route
            element={
              <ModeGuard minMode="intermediate">
                <MovementsPage />
              </ModeGuard>
            }
            path="/movements"
          />
          <Route
            element={
              <ModeGuard minMode="intermediate">
                <MovementDetailPage />
              </ModeGuard>
            }
            path="/movements/:movementId"
          />
          <Route
            element={
              <ModeGuard minMode="intermediate">
                <InventorySnapshotsPage />
              </ModeGuard>
            }
            path="/inventory"
          />
          <Route element={<QuickSalePage />} path="/quick-sale" />
          <Route element={<BranchStockPage />} path="/branch-stock" />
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
              <ModeGuard minMode="intermediate">
                <PurchasesPage />
              </ModeGuard>
            }
            path="/purchases"
          />
          <Route
            element={
              <ModeGuard minMode="intermediate">
                <PurchasesPage />
              </ModeGuard>
            }
            path="/purchases/:purchaseId"
          />
          <Route
            element={
              <ModeGuard minMode="intermediate">
                <PlanGuard feature="supplier_account">
                  <SupplierAccountPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/supplier-account"
          />
          <Route
            element={
              <ModeGuard minMode="intermediate">
                <PlanGuard feature="supplier_account">
                  <SupplierAccountDetailPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/supplier-account/:supplierId"
          />
          <Route
            element={
              <ModeGuard minMode="full">
                <PlanGuard feature="bill_of_materials">
                  <BillOfMaterialsPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/recipes"
          />
          <Route
            element={
              <ModeGuard minMode="full">
                <PlanGuard feature="bill_of_materials">
                  <BillOfMaterialsPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/bill-of-materials"
          />
          <Route
            element={
              <ModeGuard minMode="intermediate">
                <SuppliersPage />
              </ModeGuard>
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
              <PlanGuard feature="team_management">
                <TeamPage />
              </PlanGuard>
            }
            path="/team"
          />
          <Route
            element={
              <ModeGuard minMode="intermediate">
                <PlanGuard feature="client_account">
                  <ClientAccountPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/client-account"
          />
          <Route
            element={
              <ModeGuard minMode="intermediate">
                <PlanGuard feature="client_account">
                  <ClientAccountDetailPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/client-account/:clientId"
          />
          <Route element={<SettingsPage />} path="/settings" />
          <Route
            element={
              <ModeGuard minMode="full">
                <PlanGuard feature="financial_center">
                  <FinancialLayout />
                </PlanGuard>
              </ModeGuard>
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
              element={<PurchasesDashboardPage />}
              path="/financial/purchases"
            />
            <Route
              element={<TreasuryDashboardPage />}
              path="/financial/treasury"
            />
            <Route
              element={<CostCentersPage />}
              path="/financial/cost-centers"
            />
            <Route
              element={<CashMovementsPage />}
              path="/financial/cash-movements"
            />
            <Route element={<IvaReportsPage />} path="/financial/iva-reports" />
          </Route>
          <Route
            element={
              <ModeGuard minMode="full">
                <PlanGuard feature="banking">
                  <BankAccountsPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/banking"
          />
          <Route
            element={
              <ModeGuard minMode="full">
                <PlanGuard feature="banking">
                  <BankTransactionsPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/banking/:id/transactions"
          />
          <Route
            element={
              <ModeGuard minMode="full">
                <PlanGuard feature="banking">
                  <ReconciliationPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/banking/:id/reconciliation"
          />
          <Route
            element={
              <ModeGuard minMode="intermediate">
                <PlanGuard feature="supplier_account">
                  <PaymentOrdersPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/supplier-payments"
          />
          <Route
            element={
              <ModeGuard minMode="intermediate">
                <PlanGuard feature="supplier_account">
                  <PaymentOrderFormPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/supplier-payments/new"
          />
          <Route
            element={
              <ModeGuard minMode="full">
                <PlanGuard feature="quotes">
                  <QuotesPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/quotes"
          />
          <Route
            element={
              <ModeGuard minMode="full">
                <PlanGuard feature="quotes">
                  <QuoteFormPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/quotes/new"
          />
          <Route
            element={
              <ModeGuard minMode="full">
                <PlanGuard feature="quotes">
                  <QuoteDetailPage />
                </PlanGuard>
              </ModeGuard>
            }
            path="/quotes/:id"
          />
          <Route
            element={
              <ModeGuard minMode="full">
                <PlanGuard feature="quotes">
                  <QuoteFormPage />
                </PlanGuard>
              </ModeGuard>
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
