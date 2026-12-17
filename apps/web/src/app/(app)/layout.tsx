import { AuthProvider } from "@/components/auth/auth-provider";
import { ConfirmProvider } from "@/components/ui/confirm-dialog";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <ConfirmProvider>
        <div className="flex min-h-screen bg-washoe-bg text-washoe-text">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar />
            <main className="flex-1 overflow-y-auto px-8 py-6">{children}</main>
          </div>
        </div>
      </ConfirmProvider>
    </AuthProvider>
  );
}
