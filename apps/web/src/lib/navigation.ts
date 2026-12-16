import {
  LayoutDashboard,
  Monitor,
  ClipboardList,
  FileSearch,
  Waves,
  PackageCheck,
  Wallet,
  Tag,
  CalendarCheck2,
  Users,
  Shirt,
  Package,
  Folders,
  Truck,
  ArrowDownToLine,
  NotebookTabs,
  SlidersHorizontal,
  ClipboardCheck,
  FlaskConical,
  BarChart3,
  UserCog,
  Settings,
  KeyRound,
  type LucideIcon,
} from "lucide-react";
import { FEATURES } from "@/lib/features";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

const navigationAll: NavSection[] = [
  {
    title: "Utama",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Kasir", href: "/kasir", icon: Monitor },
      { label: "Reservasi", href: "/reservasi", icon: CalendarCheck2 },
      { label: "Pesanan", href: "/pesanan", icon: ClipboardList },
      { label: "Detail pesanan", href: "/pesanan/detail", icon: FileSearch },
      { label: "Antrean cuci", href: "/antrean", icon: Waves },
      { label: "Pengambilan", href: "/pengambilan", icon: PackageCheck },
      { label: "Pembayaran", href: "/pembayaran", icon: Wallet },
      { label: "Nota & tag", href: "/nota", icon: Tag },
    ],
  },
  {
    title: "Master Data",
    items: [
      { label: "Pelanggan", href: "/pelanggan", icon: Users },
      { label: "Jasa cuci", href: "/jasa", icon: Shirt },
      { label: "Produk", href: "/produk", icon: Package },
      { label: "Kategori", href: "/kategori", icon: Folders },
      { label: "Pemasok", href: "/pemasok", icon: Truck },
    ],
  },
  {
    title: "Inventori",
    items: [
      { label: "Barang masuk", href: "/inventori/barang-masuk", icon: ArrowDownToLine },
      { label: "Kartu stok", href: "/inventori/kartu-stok", icon: NotebookTabs },
      { label: "Penyesuaian", href: "/inventori/penyesuaian", icon: SlidersHorizontal },
      { label: "Stock opname", href: "/inventori/opname", icon: ClipboardCheck },
      { label: "Pemakaian bahan", href: "/inventori/pemakaian", icon: FlaskConical },
    ],
  },
  {
    title: "Manajemen",
    items: [
      { label: "Laporan", href: "/laporan", icon: BarChart3 },
      { label: "Pengguna", href: "/pengguna", icon: UserCog },
      { label: "Pengaturan", href: "/pengaturan", icon: Settings },
      { label: "Kata sandi", href: "/kata-sandi", icon: KeyRound },
    ],
  },
];

/** Active nav — WMS (Inventori + Pemasok) hidden when FEATURES.wms is false. */
export const navigation: NavSection[] = navigationAll
  .map((section) => {
    if (section.title === "Inventori" && !FEATURES.wms) {
      return { ...section, items: [] };
    }
    if (section.title === "Master Data" && !FEATURES.wms) {
      return {
        ...section,
        items: section.items.filter((item) => item.href !== "/pemasok"),
      };
    }
    return section;
  })
  .filter((section) => section.items.length > 0);

export function findNavLabel(pathname: string): string {
  for (const section of navigation) {
    for (const item of section.items) {
      if (item.href === pathname) return item.label;
    }
  }
  return "Dashboard";
}
