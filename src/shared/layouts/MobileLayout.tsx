import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useNotifications } from "@features/notifications/hooks/useNotifications";
import { useAuth } from "@features/auth/hooks/useAuth";
import { usePermissions } from "@features/auth/hooks/usePermissions";
import { usePlanFeatures } from "@shared/hooks/usePlanFeatures";
import { useExperienceMode } from "@shared/hooks/useExperienceMode";
import { useDrawerGesture } from "@shared/hooks/useDrawerGesture";
import PlanLimitBanner from "@shared/components/PlanLimitBanner";
import { ExperienceModeBanner } from "@shared/components/ExperienceModeBanner";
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
  Bell,
  Truck,
  UserCog,
  LogOut,
  Building2,
  Landmark,
  Shield,
  DollarSign,
  Wallet,
  X,
  CheckCheck,
  Sun,
  Moon,
  Lock,
  MoreHorizontal,
} from "lucide-react";
import { useThemeStore } from "@shared/stores/themeStore";

import logo from "@/assets/logo-ambar-7.svg";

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
  const { isSimple, isFull } = useExperienceMode();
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

  // A user tied to a branch sees only Ventas and the stock of that branch.
  const isBranchUser = Boolean(user?.location);

  // Mobile bottom bar: four main sections and "MÁS", which opens the side menu.
  const mobileBottomTabs = isBranchUser
    ? [
        { path: "/sales", label: "VENTAS", icon: ReceiptText },
        { path: "/branch-stock", label: "STOCK", icon: Package },
        { path: null, label: "MÁS", icon: MoreHorizontal },
      ]
    : [
        { path: "/", label: "INICIO", icon: LayoutGrid },
        { path: "/sales", label: "VENTAS", icon: ReceiptText },
        { path: "/clients", label: "CLIENTES", icon: Users },
        { path: "/inventory", label: "STOCK", icon: Package },
        { path: null, label: "MÁS", icon: MoreHorizontal },
      ];

  const hideBottomBar = ["/new-operation"].includes(location.pathname);

  const operationNav = isBranchUser
    ? []
    : [{ path: "/", label: "Inicio", icon: LayoutGrid }];

  const branchVentasNav = [{ path: "/sales", label: "Ventas", icon: ReceiptText }];
  const branchStockNav = [
    { path: "/branch-stock", label: "Mi sucursal", icon: Package },
  ];

  // ── Accordion groups for mobile drawer ──
  const comprasNav = [
    { path: "/purchases", label: "Órdenes de Compra", icon: ShoppingCart },
    { path: "/suppliers", label: "Proveedores", icon: Truck },
    ...(hasFeature("supplier_account")
      ? [
          {
            path: "/supplier-account",
            label: "Cta. Proveedores",
            icon: Building2,
          },
        ]
      : []),
    ...(hasFeature("supplier_account")
      ? [
          {
            path: "/supplier-payments",
            label: "Órdenes de Pago",
            icon: DollarSign,
          },
        ]
      : []),
  ];

  const ventasNav = [
    { path: "/sales", label: "General", icon: ReceiptText },
    { path: "/clients", label: "Clientes", icon: Users },
    ...(hasFeature("client_account")
      ? [{ path: "/client-account", label: "Cta. Clientes", icon: CreditCard }]
      : []),
  ];

  const stockNav = [
    { path: "/products", label: "Artículos", icon: ClipboardList },
    ...(isSimple
      ? []
      : [{ path: "/inventory", label: "Inventario", icon: Package }]),
    { path: "/movements", label: "Movimientos", icon: ArrowRightLeft },
    ...(hasFeature("bill_of_materials")
      ? [{ path: "/recipes", label: "Lista de Materiales", icon: ChefHat }]
      : []),
  ];

  const tesoreriaNav = [
    ...(hasFeature("financial_center")
      ? [{ path: "/financial/treasury", label: "Tesorería", icon: DollarSign }]
      : []),
    ...(hasFeature("financial_center")
      ? [{ path: "/banking", label: "Cuentas", icon: Landmark }]
      : []),
    ...(hasFeature("financial_center")
      ? [
          {
            path: "/financial/cash-movements",
            label: "Mov. de Caja",
            icon: Wallet,
          },
        ]
      : []),
    ...(hasFeature("financial_center")
      ? [{ path: "/cash-closing", label: "Cierre de Caja", icon: Lock }]
      : []),
  ];

  const fullFinancialNav = [
    {
      path: "/financial/dashboard",
      label: "Panel Financiero",
      icon: LayoutGrid,
    },
    { path: "/financial/accounting", label: "Contabilidad", icon: ReceiptText },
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

  const adminNav = isBranchUser ? [] : [
    ...(can.manageTeam && hasFeature("team_management")
      ? [{ path: "/admin/team", label: "Equipo", icon: UserCog }]
      : []),
    { path: "/admin/company", label: "Empresa", icon: Building2 },
    { path: "/settings", label: "Ajustes", icon: Settings },
    ...(user?.isSuperAdmin
      ? [{ path: "/superadmin", label: "SuperAdmin", icon: Shield }]
      : []),
  ];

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
          {!isSimple && !isBranchUser && (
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
            items={isBranchUser ? branchVentasNav : ventasNav}
            label="Ventas"
            navigate={navigate}
          />
          <NavSection
            accordion
            defaultOpen={false}
            icon={Package}
            isActive={isActive}
            items={isBranchUser ? branchStockNav : stockNav}
            label="Stock"
            navigate={navigate}
          />
          {tesoreriaNav.length > 0 && !isSimple && !isBranchUser && (
            <NavSection
              accordion
              defaultOpen={false}
              icon={DollarSign}
              isActive={isActive}
              items={tesoreriaNav}
              label="Tesorería"
              navigate={navigate}
            />
          )}
          {!isBranchUser && can.viewFinancial &&
            hasFeature("financial_center") &&
            hasFeature("team_management") &&
            isFull && (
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

      {/* ── Main content ─────────────────────────────────────────────── */}
      <main
        ref={mainRef}
        className="flex-1 overflow-y-auto pb-24 lg:pb-0 safe-bottom transition-transform duration-300 ease-out lg:transform-none"
        style={{
          transform:
            drawer.progress > 0
              ? `translateX(${drawer.progress * 80}px)`
              : undefined,
        }}
      >
        {/* Mobile top bar — hamburguesa, logo centrado, campana */}
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-divider/10 bg-background/80 backdrop-blur-xl px-4 py-3 lg:hidden safe-top">
          <div className="h-11 w-11" aria-hidden="true" />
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
        <div className="px-4 pt-2 lg:px-6 lg:pt-4">
          <PlanLimitBanner />
          <ExperienceModeBanner />
        </div>
        <Outlet />
      </main>

      {/* ── Notifications (bottom sheet on mobile, slide-over on desktop) ── */}
      <div
        className={`fixed inset-0 z-[60] transition-opacity duration-300 ${showNotifications ? "bg-black/30 backdrop-blur-[2px]" : "pointer-events-none opacity-0"}`}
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


      {/* ── Mobile Drawer (native gesture, Material3) ────────────────── */}
      {/* Scrim */}
      <div
        className={`fixed inset-0 z-[60] bg-black/70 transition-opacity duration-300 lg:hidden ${
          drawer.isOpen ? "" : "pointer-events-none opacity-0"
        }`}
        style={{ opacity: drawer.progress * 0.9 }}
        onClick={closeDrawer}
      />

      {/* Drawer panel — Material3 Navigation Drawer */}
      <div
        className={`fixed left-0 top-0 z-[70] h-dvh touch-pan-y overscroll-y-contain bg-content1 safe-left lg:hidden ${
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
        </div>

        {/* Divider */}
        <div className="mx-5 h-px bg-divider/10" />

        {/* Nav sections — Material3 list style */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5 scrollbar-sidebar">
          <NavSection
            isActive={isActive}
            items={operationNav}
            label="Principal"
            navigate={handleDrawerNav}
            variant="mobile"
          />
          {!isSimple && !isBranchUser && (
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
            items={isBranchUser ? branchVentasNav : ventasNav}
            label="Ventas"
            navigate={handleDrawerNav}
            variant="mobile"
          />
          <NavSection
            accordion
            defaultOpen={false}
            icon={Package}
            isActive={isActive}
            items={isBranchUser ? branchStockNav : stockNav}
            label="Stock"
            navigate={handleDrawerNav}
            variant="mobile"
          />
          {tesoreriaNav.length > 0 && !isSimple && !isBranchUser && (
            <NavSection
              accordion
              defaultOpen={false}
              icon={DollarSign}
              isActive={isActive}
              items={tesoreriaNav}
              label="Tesorería"
              navigate={handleDrawerNav}
              variant="mobile"
            />
          )}
          {!isBranchUser && can.viewFinancial &&
            hasFeature("financial_center") &&
            hasFeature("team_management") &&
            isFull && (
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

          {!isBranchUser && (
            <>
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
            </>
          )}
        </nav>

        {/* User footer — compact */}
        <div className="border-t border-divider/5 px-4 py-3">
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

      {/* ── Mobile bottom bar ─────────────────────────────────────────── */}
      {!hideBottomBar && (
        <nav className="fixed bottom-0 w-full border-t border-white/10 bg-[color:color-mix(in_srgb,var(--heroui-content1)_88%,transparent)] backdrop-blur-xl flex justify-around items-center pt-3 pb-6 px-2 z-50 shadow-[0_-18px_40px_rgba(20,12,8,0.20)] lg:hidden">
          {mobileBottomTabs.map((tab) => {
            const active = tab.path ? isActive(tab.path) : drawer.isOpen;
            const Icon = tab.icon;

            return (
              <button
                key={tab.path || "more"}
                className={`flex flex-col items-center justify-center gap-1 w-16 rounded-2xl py-1.5 transition-all ${
                  active ? "text-primary scale-105" : "text-default-400 hover:text-default-600"
                }`}
                onClick={() => (tab.path ? navigate(tab.path) : openDrawer())}
              >
                <div className="relative">
                  <Icon
                    className={active ? "fill-primary/15 bg-primary/12 rounded-xl p-1 shadow-[0_8px_20px_rgba(217,119,6,0.18)]" : ""}
                    size={24}
                    strokeWidth={active ? 2.5 : 2}
                  />
                  {tab.path === "/" && unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-[9px] font-bold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] font-bold tracking-tight ${active ? "opacity-100" : "opacity-70"}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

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
              {new Date(notification.createdAt).toLocaleString()}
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
  const headerActive = hasActive || open;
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
