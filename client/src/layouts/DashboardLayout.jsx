import LeftSidebar from '../components/LeftSidebar';
import CallModal from '../components/CallModal';

export default function DashboardLayout({
  activeNav,
  onSelectNav,
  onOpenSearch,
  unreadTotal = 0,
  children,
}) {
  return (
    <div className="h-screen w-screen overflow-hidden flex bg-slate-50 dark:bg-[#0B0F19]">
      <LeftSidebar
        activeNav={activeNav}
        onSelectNav={onSelectNav}
        onOpenSearch={onOpenSearch}
        unreadTotal={unreadTotal}
      />
      <main className="flex-1 flex min-w-0 h-full overflow-hidden">{children}</main>
      <CallModal />
    </div>
  );
}
