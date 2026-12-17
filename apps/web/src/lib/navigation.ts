import {
  LayoutDashboard,
  Monitor,
  ClipboardList,
  FileSearch,
  Waves,
  Wallet,
  Tag,
  CalendarCheck2,
  Users,
  Shirt,
  BarChart3,
  UserCog,
  Settings,
  KeyRound,
  History,
  KanbanSquare,
  MapPinned,
  ReceiptText,
  UserRoundCheck,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export const navigation: NavSection[] = [
  {
    title: "Utama",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Kasir", href: "/kasir", icon: Monitor },
      { label: "Reservasi pickup", href: "/reservasi", icon: CalendarCheck2 },
      { label: "Booking berjalan", href: "/booking", icon: KanbanSquare },
      { label: "Lacak order", href: "/pelacakan", icon: MapPinned },
      { label: "Riwayat order", href: "/riwayat-order", icon: History },
      { label: "Pesanan", href: "/pesanan", icon: ClipboardList },
      { label: "Detail pesanan", href: "/pesanan/detail", icon: FileSearch },
      { label: "Antrean cuci", href: "/antrean", icon: Waves },
      { label: "Pembayaran", href: "/pembayaran", icon: Wallet },
      { label: "Nota & tag", href: "/nota", icon: Tag },
    ],
  },
  {
    title: "Master Data",
    items: [
      { label: "Pelanggan", href: "/pelanggan", icon: Users },
      { label: "Washer", href: "/washer", icon: UserRoundCheck },
      { label: "Jasa cuci", href: "/jasa", icon: Shirt },
    ],
  },
  {
    title: "Manajemen",
    items: [
      { label: "Laporan", href: "/laporan", icon: BarChart3 },
      { label: "Pengeluaran", href: "/pengeluaran", icon: ReceiptText },
      { label: "Pengguna", href: "/pengguna", icon: UserCog },
      { label: "Pengaturan", href: "/pengaturan", icon: Settings },
      { label: "Kata sandi", href: "/kata-sandi", icon: KeyRound },
    ],
  },
];

export function findNavLabel(pathname: string): string {
  for (const section of navigation) {
    for (const item of section.items) {
      if (item.href === pathname) return item.label;
    }
  }
  return "Dashboard";
}
