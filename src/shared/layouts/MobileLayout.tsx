import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useNotifications } from "@features/notifications/hooks/useNotifications";
import { useAuth } from "@features/auth/hooks/useAuth";
import { usePermissions } from "@features/auth/hooks/usePermissions";
import { usePlanFeatures } from "@shared/hooks/usePlanFeatures";
import { useDrawerGesture } from "@shared/hooks/useDrawerGesture";
import PlanLimitBanner from "@shared/components/PlanLimitBanner";
import CheckUpdateButton from "@shared/components/CheckUpdateButton";
import OfflineIndicator from "@shared/components/OfflineIndicator";
import {
  LayoutGrid,
  ClipboardList,
  ReceiptText,
  Users,
  Settings,
  ChartNoAxesCombined,
  Package,
  ArrowRightLeft,
  ShoppingCart,
  CreditCard,
  ChefHat,
  Boxes,
  Bell,
  Truck,
  UserCog,
  LogOut,
  Building2,
  MapPin,
  Landmark,
  Shield,
  DollarSign,
  Wallet,
  X,
  CheckCheck,
  Sun,
  Moon,
  Lock,
  Menu,
  Plus,
} from "lucide-react";
import { useThemeStore } from "@shared/stores/themeStore";

import logo from "@/assets/logo-ambar-7.svg";
import { formatDateTime } from "@shared/utils/date";

export default function MobileLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const mainRef = useRef<HTMLElement | null>(null);
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const { user, logout } = useAuth();
  const { can, roleLabel } = usePermissions();
  const { hasFeature } = usePlanFeatures();
  const isSucursal = user?.role === "sucursal";
  const sucursalPlacePath = user?.location
    ? `/locations/${user.location}`
    : "/locations";
  const { theme, toggleTheme } = useThemeStore();
  const {
    state: drawer,
    handlers: drawerHandlers,
    open: openDrawer,
    close: closeDrawer,
  } = useDrawerGesture();
  const handleDrawerNav = (path: string) => {
    navigate(path);
    closeDrawer();
  };

  const operationNav = isSucursal
    ? [
        { path: "/sales", label: "Ventas", icon: ReceiptText },
        { path: sucursalPlacePath, label: "Stock de mi lugar", icon: MapPin },
      ]
    : [{ path: "/", label: "Inicio", icon: LayoutGrid }];

  // ── Accordion groups for mobile drawer ──
  // The API gates /purchases, /suppliers and payment orders behind supplier_account.
  const comprasNav =
    isSucursal || !hasFeature("supplier_account")
      ? []
      : [
          {
            path: "/purchases",
            label: "Órdenes de Compra",
            icon: ShoppingCart,
          },
          { path: "/suppliers", label: "Proveedores", icon: Truck },
          {
            path: "/supplier-account",
            label: "Cta. Proveedores",
            icon: Building2,
          },
          {
            path: "/supplier-payments",
            label: "Órdenes de Pago",
            icon: DollarSign,
          },
        ];

  const ventasNav = isSucursal
    ? []
    : [
        { path: "/sales", label: "General", icon: ReceiptText },
        { path: "/clients", label: "Clientes", icon: Users },
        ...(hasFeature("client_account")
          ? [
              {
                path: "/client-account",
                label: "Cta. Clientes",
                icon: CreditCard,
              },
            ]
          : []),
      ];

  const stockNav = isSucursal
    ? []
    : [
        { path: "/products", label: "Artículos", icon: ClipboardList },
        { path: "/movements", label: "Movimientos", icon: ArrowRightLeft },
        ...(hasFeature("multi_location")
          ? [{ path: "/locations", label: "Lugares", icon: MapPin }]
          : []),
        ...(hasFeature("bill_of_materials")
          ? [{ path: "/recipes", label: "Lista de Materiales", icon: ChefHat }]
          : []),
        ...(hasFeature("combos")
          ? [{ path: "/combos", label: "Combos", icon: Boxes }]
          : []),
      ];

  // Without the bancos complement this section only holds cash movements, so it is called "Caja".
  const tesoreriaLabel = hasFeature("banking") ? "Tesorería" : "Caja";
  const tesoreriaNav = isSucursal
    ? []
    : [
        ...(hasFeature("banking")
          ? [
              {
                path: "/financial/treasury",
                label: "Tesorería",
                icon: DollarSign,
              },
            ]
          : []),
        ...(hasFeature("banking")
          ? [{ path: "/banking", label: "Cuentas", icon: Landmark }]
          : []),
        ...(hasFeature("cash_management")
          ? [
              {
                path: "/financial/cash-movements",
                label: "Mov. de Caja",
                icon: Wallet,
              },
            ]
          : []),
        ...(hasFeature("cash_management")
          ? [{ path: "/cash-closing", label: "Cierre de Caja", icon: Lock }]
          : []),
      ];

  const fullFinancialNav = isSucursal
    ? []
    : [
        {
          path: "/financial/dashboard",
          label: "Panel Financiero",
          icon: LayoutGrid,
        },
        {
          path: "/financial/accounting",
          label: "Contabilidad",
          icon: ReceiptText,
        },
        {
          path: "/financial/product-analysis",
          label: "Análisis Productos",
          icon: ChartNoAxesCombined,
        },
        {
          path: "/financial/cost-centers",
          label: "Centros de Costo",
          icon: Building2,
        },
        {
          path: "/financial/purchases",
          label: "Costos y Compras",
          icon: ShoppingCart,
        },
      ];

  // Sucursal has no Ajustes, so its account page lives here instead.
  const accountNav = isSucursal
    ? [{ path: "/perfil", label: "Mi perfil", icon: UserCog }]
    : [];

  const adminNav = isSucursal
    ? []
    : [
        ...(can.manageTeam && hasFeature("team_management")
          ? [{ path: "/admin/team", label: "Equipo", icon: UserCog }]
          : []),
        { path: "/admin/company", label: "Empresa", icon: Building2 },
        { path: "/settings", label: "Ajustes", icon: Settings },
        ...(user?.isSuperAdmin
          ? [{ path: "/superadmin", label: "SuperAdmin", icon: Shield }]
          : []),
      ];

  // On iOS the keyboard overlays the page instead of resizing it: bring the focused field into view.
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const el = e.target as HTMLElement;

      if (
        !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
      )
        return;
      window.setTimeout(
        () => el.scrollIntoView({ block: "center", behavior: "smooth" }),
        300,
      );
    };

    document.addEventListener("focusin", onFocusIn);

    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  const isActive = (path: string) =>
    path === "/"
      ? location.pathname === "/"
      : location.pathname === path || location.pathname.startsWith(`${path}/`);

  // Top bar (logo + bell) only on the tab-bar screens, not on detail pages.
  const mainTabPaths = isSucursal
    ? ["/sales", sucursalPlacePath]
    : ["/", "/sales", "/new-operation", "/products"];
  const isMainScreen = mainTabPaths.includes(location.pathname);

  const userInitials = user?.fullName
    ? user.fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "??";

  return (
    <div className="MobileAppWrapper flex h-dvh w-full bg-background font-sans text-foreground lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      {/* ── Desktop Sidebar ─────────────────────────────────────────── */}
      <aside className="hidden h-dvh overflow-hidden lg:flex lg:flex-col border-r border-white/8 bg-[color:color-mix(in_srgb,var(--heroui-content1)_92%,transparent)] backdrop-blur-xl">
        {/* Brand */}
        <div className="px-5 pt-6 pb-4 border-b border-white/8">
          <div className="flex items-center">
            <div className="h-[84px] w-[84px] overflow-hidden rounded-xl">
              <img
                alt="Logo"
                className="h-[110px] w-[110px] -m-[13px] object-cover"
                src={logo}
              />
            </div>
            <div className="-ml-3">
              <p className="text-[15px] font-bold leading-none tracking-tight text-foreground">
                Fint Suite
              </p>
              <p className="text-[11px] leading-none text-default-400">
                Panel Operativo
              </p>
            </div>
          </div>
        </div>

        {/* Nav sections */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 scrollbar-sidebar">
          <NavSection
            isActive={isActive}
            items={operationNav}
            label="Operación"
            navigate={navigate}
          />
          {comprasNav.length > 0 && (
            <NavSection
              accordion
              defaultOpen={false}
              icon={ShoppingCart}
              isActive={isActive}
              items={comprasNav}
              label="Compras"
              navigate={navigate}
            />
          )}
          <NavSection
            accordion
            defaultOpen={false}
            icon={ReceiptText}
            isActive={isActive}
            items={ventasNav}
            label="Ventas"
            navigate={navigate}
          />
          <NavSection
            accordion
            defaultOpen={false}
            icon={Package}
            isActive={isActive}
            items={stockNav}
            label="Stock"
            navigate={navigate}
          />
          {tesoreriaNav.length > 0 && (
            <NavSection
              accordion
              defaultOpen={false}
              icon={DollarSign}
              isActive={isActive}
              items={tesoreriaNav}
              label={tesoreriaLabel}
              navigate={navigate}
            />
          )}
          {can.viewFinancial &&
            hasFeature("financial_center") &&
            hasFeature("team_management") && (
              <NavSection
                accordion
                defaultOpen={false}
                isActive={isActive}
                items={fullFinancialNav}
                label="Centro Financiero"
                navigate={navigate}
              />
            )}
          <NavSection
            isActive={isActive}
            items={adminNav}
            label="Administración"
            navigate={navigate}
          />
          <NavSection
            isActive={isActive}
            items={accountNav}
            label="Cuenta"
            navigate={navigate}
          />
        </nav>

        {/* User footer */}
        <div className="border-t border-white/8 px-4 py-4">
          {/* Notifications + theme toggle row */}
          <div className="mb-3 flex items-center gap-2">
            <button
              className="flex flex-1 items-center gap-3 rounded-xl px-3 py-2 text-default-400 hover:bg-white/5 hover:text-foreground transition"
              type="button"
              onClick={() => setShowNotifications(true)}
            >
              <div className="relative">
                <Bell size={15} />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-danger text-[8px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </div>
              <span className="flex-1 text-left text-xs font-semibold">
                Notificaciones
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-danger/15 px-2 py-0.5 text-[10px] font-bold text-danger">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/8 text-default-400 hover:bg-white/5 hover:text-foreground transition"
              title={theme === "dark" ? "Cambiar a claro" : "Cambiar a oscuro"}
              type="button"
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>

          {/* User info */}
          <div className="flex items-center gap-3 rounded-xl bg-white/4 border border-white/8 px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-xs font-bold text-primary">
              {userInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {user?.fullName || "Usuario"}
              </p>
              <p className="truncate text-[10px] text-default-400">
                {roleLabel}
              </p>
            </div>
            <button
              className="shrink-0 rounded-lg p-1.5 text-default-400 hover:bg-white/8 hover:text-danger transition"
              title="Cerrar sesión"
              type="button"
              onClick={() => logout()}
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* ── Main content ─────────────────────────────────────────────── */}
        <main
          ref={mainRef}
          className="flex-1 overflow-y-auto transition-transform duration-300 ease-out lg:transform-none"
          style={{
            transform:
              drawer.progress > 0
                ? `translateX(${drawer.progress * 80}px)`
                : undefined,
          }}
        >
          {/* Mobile top bar — logo centrado, campana; solo en pantallas principales */}
          {isMainScreen && (
            <div className="sticky top-0 z-30 flex items-center justify-between border-b border-divider/10 bg-background/80 backdrop-blur-xl px-4 py-3 lg:hidden safe-top">
              <div aria-hidden className="h-11 w-11" />
              <div className="flex h-8 w-8 overflow-hidden rounded-lg">
                <img
                  alt="Fint"
                  className="h-[42px] w-[42px] -m-[5px] object-cover"
                  src={logo}
                />
              </div>
              <button
                aria-label="Notificaciones"
                className="relative flex h-11 w-11 items-center justify-center rounded-xl text-default-500 hover:bg-content2/80 hover:text-foreground active:scale-95 transition"
                onClick={() => setShowNotifications(true)}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-[8px] font-bold text-white ring-2 ring-background">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
            </div>
          )}
          <div className="px-4 pt-2 lg:px-6 lg:pt-4">
            <PlanLimitBanner />
          </div>
          <Outlet />
        </main>

        {/* ── Notifications (bottom sheet on mobile, slide-over on desktop) ── */}
        <div
          className={`fixed inset-0 z-[60] transition-opacity duration-300 ${showNotifications ? "bg-black/30 backdrop-blur-[2px]" : "pointer-events-none opacity-0"}`}
          role="presentation"
          onClick={() => setShowNotifications(false)}
        />
        {/* Desktop: slide-over from left */}
        <div
          className={`fixed left-0 top-0 z-[70] hidden h-dvh w-full max-w-xl overflow-y-auto border-r border-white/10 bg-content1 shadow-[24px_0_60px_rgba(40,25,15,0.28)] transition-transform duration-300 ease-in-out scrollbar-sidebar lg:block ${showNotifications ? "translate-x-0" : "-translate-x-full"}`}
        >
          <NotificationsHeader
            markAllAsRead={markAllAsRead}
            unreadCount={unreadCount}
            onClose={() => setShowNotifications(false)}
          />
          <NotificationsList
            markAsRead={markAsRead}
            notifications={notifications}
          />
        </div>
        {/* Mobile: bottom sheet */}
        <div
          className={`fixed bottom-0 left-0 right-0 z-[70] max-h-[80vh] overflow-y-auto rounded-t-[28px] border-t border-white/10 bg-content1 shadow-[0_-24px_60px_rgba(40,25,15,0.28)] transition-transform duration-300 ease-out safe-bottom lg:hidden ${showNotifications ? "translate-y-0" : "translate-y-full"}`}
        >
          {/* Drag handle */}
          <div className="flex justify-center pt-3 pb-1">
            <div className="h-1 w-10 rounded-full bg-default-300" />
          </div>
          <NotificationsHeader
            markAllAsRead={markAllAsRead}
            unreadCount={unreadCount}
            onClose={() => setShowNotifications(false)}
          />
          <NotificationsList
            markAsRead={markAsRead}
            notifications={notifications}
          />
        </div>

        {/* ── Edge swipe zone (invisible, left edge) ───────────────────── */}
        <div
          className="fixed left-0 top-0 z-[55] h-full w-6 touch-pan-y lg:hidden"
          {...drawerHandlers.edgeHandlers}
        />

        {/* ── Mobile Drawer (native gesture, Material3) ────────────────── */}
        {/* Scrim */}
        <div
          className={`fixed inset-0 z-[60] bg-black/70 transition-opacity duration-300 lg:hidden ${
            drawer.isOpen ? "" : "pointer-events-none opacity-0"
          }`}
          role="presentation"
          style={{ opacity: drawer.progress * 0.9 }}
          onClick={closeDrawer}
        />

        {/* Mobile tab bar: three daily destinations, new sale in the middle, the rest in the drawer */}
        <nav
          aria-label="Navegación principal"
          className="mobile-chrome relative shrink-0 border-t border-divider/10 bg-background/90 backdrop-blur-xl safe-bottom lg:hidden"
        >
          <ul
            className={`mx-auto grid max-w-md ${isSucursal ? "grid-cols-3" : "grid-cols-5"} items-end px-2 pt-1.5 pb-2`}
          >
            {(isSucursal
              ? [
                  {
                    key: "sales",
                    label: "Ventas",
                    icon: ReceiptText,
                    path: "/sales",
                  },
                  {
                    key: "stock",
                    label: "Stock",
                    icon: Package,
                    path: sucursalPlacePath,
                  },
                ]
              : [
                  { key: "home", label: "Inicio", icon: LayoutGrid, path: "/" },
                  {
                    key: "sales",
                    label: "Ventas",
                    icon: ReceiptText,
                    path: "/sales",
                  },
                  {
                    key: "new",
                    label: "Nueva venta",
                    icon: Plus,
                    path: "/new-operation",
                  },
                  {
                    key: "stock",
                    label: "Stock",
                    icon: Package,
                    path: "/products",
                  },
                ]
            ).map((tab) => {
              const active = isActive(tab.path);
              const isCenter = tab.key === "new";
              const Icon = tab.icon;

              return (
                <li key={tab.key} className="flex justify-center">
                  <button
                    aria-current={active ? "page" : undefined}
                    aria-label={isCenter ? tab.label : undefined}
                    className={
                      isCenter
                        ? "-mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_12px_28px_rgba(217,119,6,0.35)] transition active:scale-95"
                        : `flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition active:scale-95 ${active ? "text-primary" : "text-default-500"}`
                    }
                    type="button"
                    onClick={() => navigate(tab.path)}
                  >
                    <Icon size={isCenter ? 24 : 20} strokeWidth={2.2} />
                    {!isCenter && tab.label}
                  </button>
                </li>
              );
            })}
            <li className="flex justify-center">
              <button
                className="flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold text-default-500 transition active:scale-95"
                type="button"
                onClick={openDrawer}
              >
                <Menu size={20} strokeWidth={2.2} />
                Más
              </button>
            </li>
          </ul>
        </nav>
      </div>

      {/* Drawer panel — Material3 Navigation Drawer */}
      <div
        className={`fixed left-0 top-0 z-[70] h-dvh touch-pan-y overflow-x-hidden overscroll-y-contain bg-content1 safe-left lg:hidden ${
          drawer.isDragging
            ? "transition-none"
            : "transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]"
        } ${drawer.progress === 0 ? "pointer-events-none" : ""}`}
        style={{
          width: `${Math.min(320, typeof window !== "undefined" ? window.innerWidth * 0.8 : 320)}px`,
          transform: `translateX(${(drawer.progress - 1) * 100}%)`,
          borderRadius: "0 20px 20px 0",
          boxShadow:
            "0 0 0 1px rgba(255,255,255,0.05), 0 16px 48px -12px rgba(0,0,0,0.55)",
        }}
        {...drawerHandlers.drawerHandlers}
      >
        {/* Drawer header — Material3 style */}
        <div className="flex items-center gap-3 px-5 pt-8 pb-4 safe-top">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15">
            <img alt="Fint" className="h-8 w-8 object-cover" src={logo} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold tracking-tight text-foreground">
              Fint Suite
            </p>
            <p className="text-[11px] text-default-500">Panel Operativo</p>
          </div>
          <button
            aria-label="Notificaciones"
            className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-default-500 hover:bg-content2/80 hover:text-foreground active:scale-95 transition"
            onClick={() => {
              closeDrawer();
              setShowNotifications(true);
            }}
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-[8px] font-bold text-white ring-2 ring-background">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* Divider */}
        <div className="mx-5 h-px bg-divider/10" />

        {/* Nav sections — Material3 list style */}
        <nav className="flex-1 overflow-x-hidden overflow-y-auto px-3 py-2 space-y-0.5 scrollbar-sidebar">
          <NavSection
            isActive={isActive}
            items={operationNav}
            label="Principal"
            navigate={handleDrawerNav}
            variant="mobile"
          />
          {comprasNav.length > 0 && (
            <NavSection
              accordion
              defaultOpen={false}
              icon={ShoppingCart}
              isActive={isActive}
              items={comprasNav}
              label="Compras"
              navigate={handleDrawerNav}
              variant="mobile"
            />
          )}
          <NavSection
            accordion
            defaultOpen={false}
            icon={ReceiptText}
            isActive={isActive}
            items={ventasNav}
            label="Ventas"
            navigate={handleDrawerNav}
            variant="mobile"
          />
          <NavSection
            accordion
            defaultOpen={false}
            icon={Package}
            isActive={isActive}
            items={stockNav}
            label="Stock"
            navigate={handleDrawerNav}
            variant="mobile"
          />
          {tesoreriaNav.length > 0 && (
            <NavSection
              accordion
              defaultOpen={false}
              icon={DollarSign}
              isActive={isActive}
              items={tesoreriaNav}
              label={tesoreriaLabel}
              navigate={handleDrawerNav}
              variant="mobile"
            />
          )}
          {can.viewFinancial &&
            hasFeature("financial_center") &&
            hasFeature("team_management") && (
              <NavSection
                accordion
                defaultOpen={false}
                isActive={isActive}
                items={fullFinancialNav}
                label="Centro Financiero"
                navigate={handleDrawerNav}
                variant="mobile"
              />
            )}

          {/* Divider before admin */}
          <div className="my-3 mx-3 h-px bg-divider/5" />
          <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-default-400">
            Sistema
          </p>
          <NavSection
            isActive={isActive}
            items={adminNav}
            label="Administración"
            navigate={handleDrawerNav}
            variant="mobile"
          />
          <NavSection
            isActive={isActive}
            items={accountNav}
            label="Cuenta"
            navigate={handleDrawerNav}
            variant="mobile"
          />
        </nav>

        {/* User footer — compact */}
        <div className="border-t border-divider/5 px-4 py-3">
          <CheckUpdateButton />
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
              {userInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {user?.fullName || "Usuario"}
              </p>
              <p className="truncate text-[10px] text-default-400">
                {roleLabel}
              </p>
            </div>
            <button
              className="shrink-0 rounded-full p-1.5 text-default-400 hover:bg-default/10 hover:text-danger transition"
              title="Cerrar sesión"
              type="button"
              onClick={() => logout()}
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Offline indicator ─────────────────────────────────────────── */}
      <OfflineIndicator />
    </div>
  );
}

// ── Notifications sub-components ─────────────────────────────────────

function NotificationsHeader({
  unreadCount,
  markAllAsRead,
  onClose,
}: {
  unreadCount: number;
  markAllAsRead: () => Promise<void>;
  onClose: () => void;
}) {
  return (
    <div className="page-header flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="section-kicker">Sistema</p>
        <h2 className="page-title">Notificaciones</h2>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {unreadCount > 0 && (
          <button
            className="flex items-center gap-1.5 rounded-xl bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/20"
            onClick={() => void markAllAsRead()}
          >
            <CheckCheck size={13} />
            Marcar todas
          </button>
        )}
        <button
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-default-400 transition hover:text-foreground"
          onClick={onClose}
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}

function NotificationsList({
  notifications,
  markAsRead,
}: {
  notifications: {
    _id: string;
    title: string;
    message: string;
    createdAt: string;
    isRead: boolean;
  }[];
  markAsRead: (id: string) => Promise<unknown>;
}) {
  if (notifications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-content2/60 text-default-400">
          <Bell size={24} />
        </div>
        <p className="mt-4 text-sm font-semibold text-foreground">
          Todo en orden
        </p>
        <p className="mt-1 text-xs text-default-400">
          No hay notificaciones por ahora.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2 px-4 pb-8">
      {notifications.map((notification) => (
        <button
          key={notification._id}
          className={`list-row w-full ${!notification.isRead ? "border-primary/20 bg-primary/5" : ""}`}
          onClick={() => void markAsRead(notification._id)}
        >
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${!notification.isRead ? "bg-primary/12 text-primary" : "bg-content2/70 text-default-400"}`}
          >
            <Bell size={15} />
          </div>
          <div className="min-w-0 flex-1 text-left">
            <p className="text-sm font-semibold text-foreground">
              {notification.title}
            </p>
            <p className="mt-0.5 text-xs text-default-500 line-clamp-2">
              {notification.message}
            </p>
            <p className="mt-1 text-[10px] text-default-400">
              {formatDateTime(notification.createdAt)}
            </p>
          </div>
          {!notification.isRead && (
            <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
          )}
        </button>
      ))}
    </div>
  );
}

// ── NavSection ──────────────────────────────────────────────────────────

function NavSection({
  label,
  items,
  isActive,
  navigate,
  accordion = false,
  defaultOpen = false,
  icon: SectionIcon,
  variant = "desktop",
}: {
  label: string;
  items: { path: string; label: string; icon: React.ElementType }[];
  isActive: (path: string) => boolean;
  navigate: (path: string) => void;
  accordion?: boolean;
  defaultOpen?: boolean;
  icon?: React.ElementType;
  variant?: "desktop" | "mobile";
}) {
  const [open, setOpen] = useState(accordion ? defaultOpen : true);

  if (items.length === 0) return null;

  const hasActive = items.some((item) => isActive(item.path));
  const isMobile = variant === "mobile";

  if (!accordion) {
    return (
      <div>
        {!isMobile && (
          <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-default-400">
            {label}
          </p>
        )}
        <div className={isMobile ? "space-y-0.5" : "space-y-0"}>
          {items.map((item) => (
            <NavItem
              key={item.path}
              isActive={isActive}
              item={item}
              navigate={navigate}
              variant={variant}
            />
          ))}
        </div>
      </div>
    );
  }

  // ── Accordion ──
  const headerActive = hasActive;
  const headerBg = isMobile
    ? "bg-amber-500/15 text-primary"
    : "bg-primary/10 text-primary";
  const headerDefault = isMobile
    ? "text-default-600 hover:bg-default/10 hover:text-foreground"
    : "text-default-500 hover:bg-white/5 hover:text-foreground";
  const headerShape = isMobile
    ? "rounded-full px-4 py-2.5"
    : "rounded-lg px-3 py-[6px]";
  const iconSize = isMobile ? 18 : 15;
  const badgeStyle = isMobile
    ? "bg-default/15 text-default-500"
    : "bg-content2/80 text-default-500";

  return (
    <div>
      <button
        className={`group flex w-full items-center gap-3 ${headerShape} text-left text-[13px] font-semibold transition-[color,background-color,border-color,box-shadow,opacity,transform] ${
          headerActive ? headerBg : headerDefault
        }`}
        type="button"
        onClick={() => setOpen(!open)}
      >
        {SectionIcon && (
          <SectionIcon
            className={`shrink-0 ${headerActive ? "text-primary" : "text-default-400"}`}
            size={iconSize}
            strokeWidth={headerActive ? 2.5 : 2}
          />
        )}
        <span className="flex-1">{label}</span>
        {!open && items.length > 0 && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeStyle}`}
          >
            {items.length}
          </span>
        )}
      </button>

      {open &&
        (isMobile ? (
          <div className="ml-4 space-y-0.5">
            {items.map((item) => {
              const active = isActive(item.path);
              const Icon = item.icon;

              return (
                <button
                  key={item.path}
                  className={`group flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-left text-[13px] font-semibold transition-[color,background-color,border-color,box-shadow,opacity,transform] ${
                    active
                      ? "bg-amber-500/15 text-primary"
                      : "text-default-600 hover:bg-default/10 hover:text-foreground"
                  }`}
                  type="button"
                  onClick={() => navigate(item.path)}
                >
                  <Icon
                    className={`shrink-0 ${active ? "text-primary" : "text-default-400 group-hover:text-default-600 transition-colors"}`}
                    size={18}
                    strokeWidth={active ? 2.5 : 2}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="ml-2 space-y-0 border-l-2 border-primary/20 pl-3">
            {items.map((item) => {
              const active = isActive(item.path);
              const Icon = item.icon;

              return (
                <button
                  key={item.path}
                  className={`group flex w-full items-center gap-3 px-3 py-[6px] text-left text-[13px] font-semibold transition-[color,background-color,border-color,box-shadow,opacity,transform] ${
                    active
                      ? "text-primary border-l-2 border-primary -ml-[14px] pl-3"
                      : "text-default-500 hover:text-foreground"
                  }`}
                  type="button"
                  onClick={() => navigate(item.path)}
                >
                  <Icon
                    className={`shrink-0 ${active ? "text-primary" : "text-default-400 group-hover:text-default-600 transition"}`}
                    size={15}
                    strokeWidth={active ? 2.5 : 2}
                  />
                  <span>{item.label}</span>
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
    </div>
  );
}

function NavItem({
  item,
  isActive,
  navigate,
  variant = "desktop",
}: {
  item: { path: string; label: string; icon: React.ElementType };
  isActive: (path: string) => boolean;
  navigate: (path: string) => void;
  variant?: "desktop" | "mobile";
}) {
  const active = isActive(item.path);
  const Icon = item.icon;
  const isMobile = variant === "mobile";

  return (
    <button
      className={`group flex w-full items-center gap-3 text-left text-[13px] font-semibold transition-[color,background-color,border-color,box-shadow,opacity,transform] ${
        isMobile
          ? `rounded-full px-4 py-2.5 ${active ? "bg-amber-500/15 text-primary" : "text-default-600 hover:bg-default/10 hover:text-foreground"}`
          : `px-3 py-[6px] ${active ? "text-primary" : "text-default-500 hover:text-foreground"}`
      }`}
      type="button"
      onClick={() => navigate(item.path)}
    >
      <Icon
        className={`shrink-0 ${active ? "text-primary" : "text-default-400 group-hover:text-default-600 transition"}`}
        size={isMobile ? 18 : 15}
        strokeWidth={active ? 2.5 : 2}
      />
      <span>{item.label}</span>
      {!isMobile && active && (
        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
      )}
    </button>
  );
}
