"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, ShoppingCart, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import {
  downloadThermalNota,
  printBrowserNota,
  printTags,
  type PrintOrder,
} from "@/lib/print";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonDangerClassName,
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";
import { MenuSelect } from "@/components/ui/menu-select";

type Customer = { id: string; full_name: string; phone: string };
type Service = { id: string; name: string; price: number; is_active: boolean };

type CartShoe = { brand: string; color: string; condition_notes: string };

type CartItem = {
  key: string;
  service_id: string;
  name: string;
  unit_price: number;
  shoes: CartShoe[];
};

type ReservationDetail = {
  id: string;
  code: string;
  customer_name: string;
  phone: string;
  service_id: string | null;
  service_name: string;
  service_price: number;
  shoe_count: number;
  notes: string | null;
  payment_status: string;
  customers: Customer | null;
  orders: { id: string; order_number: string } | null;
};

const emptyShoe: CartShoe = { brand: "", color: "", condition_notes: "" };

export function KasirPage() {
  const router = useRouter();
  const reservationId = useSearchParams().get("reservasi");
  const [reservation, setReservation] = useState<ReservationDetail | null>(
    null,
  );
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountMode, setDiscountMode] = useState<"rp" | "percent">("rp");
  const [discount, setDiscount] = useState("0");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<
    "cash" | "qris" | "transfer" | "debit"
  >("cash");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastOrder, setLastOrder] = useState<
    (PrintOrder & { id?: string }) | null
  >(null);

  useEffect(() => {
    void (async () => {
      try {
        const [svc, cust] = await Promise.all([
          apiFetch<Service[]>("/services?active=true"),
          apiFetch<Customer[]>("/customers"),
        ]);
        setServices(svc.filter((s) => s.is_active));
        setCustomers(cust);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat data");
      }
    })();
  }, []);

  // Dari tombol "Proses ke kasir": isi keranjang sesuai reservasinya
  useEffect(() => {
    if (!reservationId) return;
    apiFetch<ReservationDetail>(`/reservations/${reservationId}`)
      .then((row) => {
        if (row.orders) {
          setError(
            `Reservasi ${row.code} sudah menjadi pesanan ${row.orders.order_number}.`,
          );
          return;
        }
        const serviceId = row.service_id;
        const price = Number(row.service_price);
        setReservation(row);
        setNotes(row.notes ?? "");
        if (row.customers) setCustomerId(row.customers.id);
        if (serviceId) {
          setCart([
            {
              key: `rsv-${row.id}`,
              service_id: serviceId,
              name: row.service_name,
              unit_price: price,
              shoes: Array.from({ length: row.shoe_count }, () => ({
                ...emptyShoe,
              })),
            },
          ]);
        }
        if (row.payment_status === "paid") {
          setPayMethod("transfer");
          setPayAmount(String(price * row.shoe_count));
        } else {
          setPayAmount("0");
        }
      })
      .catch((err: Error) => setError(err.message));
  }, [reservationId]);

  // Pelanggan reservasi tetap ada di pilihan walau daftar sedang disaring
  const customerOptions = useMemo(() => {
    const linked = reservation?.customers;
    return linked && !customers.some((c) => c.id === linked.id)
      ? [linked, ...customers]
      : customers;
  }, [customers, reservation]);

  async function searchCustomers() {
    const q = customerSearch.trim();
    setCustomers(
      await apiFetch<Customer[]>(
        `/customers${q ? `?search=${encodeURIComponent(q)}` : ""}`,
      ),
    );
  }

  const filteredServices = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return services;
    return services.filter((s) => s.name.toLowerCase().includes(q));
  }, [services, catalogSearch]);

  const subtotal = useMemo(
    () =>
      cart.reduce((sum, item) => sum + item.unit_price * item.shoes.length, 0),
    [cart],
  );

  const discountValue = useMemo(() => {
    const raw = Number(discount) || 0;
    if (discountMode === "percent") {
      return Math.min(subtotal, (subtotal * raw) / 100);
    }
    return Math.min(subtotal, raw);
  }, [discount, discountMode, subtotal]);

  const total = Math.max(subtotal - discountValue, 0);

  function addService(service: Service) {
    setCart((prev) => [
      ...prev,
      {
        key: `svc-${service.id}-${Date.now()}`,
        service_id: service.id,
        name: service.name,
        unit_price: Number(service.price),
        shoes: [{ ...emptyShoe }],
      },
    ]);
  }

  function updateShoe(key: string, index: number, patch: Partial<CartShoe>) {
    setCart((prev) =>
      prev.map((item) =>
        item.key === key
          ? {
              ...item,
              shoes: item.shoes.map((shoe, i) =>
                i === index ? { ...shoe, ...patch } : shoe,
              ),
            }
          : item,
      ),
    );
  }

  function setShoes(key: string, change: (shoes: CartShoe[]) => CartShoe[]) {
    setCart((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, shoes: change(item.shoes) } : item,
      ),
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (cart.length === 0) {
      setError("Keranjang masih kosong");
      return;
    }
    setSaving(true);
    setError(null);
    const paymentAmount = payAmount === "" ? total : Number(payAmount) || 0;

    try {
      const order = await apiFetch<PrintOrder & { id: string }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          customer_id: customerId || undefined,
          reservation_id: reservation?.id,
          notes: notes || undefined,
          discount_amount: discountValue,
          payment_amount: paymentAmount,
          payment_method: paymentAmount > 0 ? payMethod : undefined,
          items: cart.map((item) => ({
            service_id: item.service_id,
            quantity: item.shoes.length,
            unit_price: item.unit_price,
            description: item.name,
            shoes: item.shoes,
          })),
        }),
      });
      setLastOrder(order);
      setCart([]);
      setDiscount("0");
      setPayAmount("");
      setNotes("");
      if (reservation) {
        setReservation(null);
        setCustomerId("");
        router.replace("/kasir");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat transaksi");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kasir"
        description="Transaksi jasa cuci, DP, serta cetak nota dan tag."
      />

      {reservation ? (
        <p className="rounded-xl border border-washoe-primary/30 bg-washoe-primary/10 px-4 py-3 text-sm text-washoe-text">
          Dari reservasi {reservation.code}, {reservation.customer_name} (
          {reservation.phone}).{" "}
          {reservation.payment_status === "paid"
            ? "Sudah dibayar online."
            : "Belum dibayar."}{" "}
          {reservation.customers
            ? "Lengkapi merek dan warna sepatu, lalu simpan."
            : "Pilih pelanggannya di bawah supaya masuk ke riwayat order."}
        </p>
      ) : null}

      <form
        onSubmit={onSubmit}
        className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]"
      >
        <div className="space-y-4">
          <section className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-washoe-text">Pelanggan</h2>
              <span className="text-xs text-washoe-text-muted">opsional</span>
            </div>
            <div className="mt-3 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-washoe-text-muted" />
                <input
                  className={`${inputClassName} pl-9`}
                  placeholder="Cari nama / HP"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void searchCustomers();
                    }
                  }}
                />
              </div>
              <button
                type="button"
                className={buttonGhostClassName}
                onClick={() => void searchCustomers()}
              >
                Cari
              </button>
            </div>
            <MenuSelect
              value={customerId}
              onValueChange={(next) => setCustomerId(next)}
              options={[
                { value: "", label: "Pelanggan umum (tanpa data)" },
                ...customerOptions.map((c) => ({
                  value: c.id,
                  label: c.full_name,
                  detail: c.phone,
                })),
              ]}
              className="mt-3"
              aria-label="Pilih pelanggan"
            />
          </section>

          <section className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-washoe-text">Jasa cuci</h2>
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-washoe-text-muted" />
                <input
                  className={`${inputClassName} pl-9`}
                  placeholder="Cari jasa"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {filteredServices.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => addService(service)}
                  className="rounded-xl border border-washoe-border bg-washoe-bg/40 px-3 py-3 text-left transition hover:border-washoe-primary hover:bg-washoe-primary/10"
                >
                  <p className="text-sm text-washoe-text">{service.name}</p>
                  <p className="mt-1 text-xs text-washoe-text-muted">
                    {formatRupiah(Number(service.price))}
                  </p>
                </button>
              ))}
              {filteredServices.length === 0 ? (
                <p className="text-sm text-washoe-text-muted sm:col-span-2">
                  Tidak ada jasa cocok.
                </p>
              ) : null}
            </div>
          </section>
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <section className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <ShoppingCart className="size-4 text-washoe-primary" />
              <h2 className="font-semibold text-washoe-text">
                Keranjang ({cart.length})
              </h2>
            </div>
            <div className="mt-4 max-h-[42vh] space-y-3 overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="rounded-xl border border-dashed border-washoe-border px-4 py-8 text-center">
                  <Sparkles className="mx-auto size-5 text-washoe-text-muted" />
                  <p className="mt-2 text-sm text-washoe-text-muted">
                    Pilih jasa cuci untuk mulai.
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-xl border border-washoe-border-subtle bg-washoe-bg/30 p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-washoe-text">
                          {item.name}
                        </p>
                        <p className="text-xs text-washoe-text-muted">
                          {formatRupiah(item.unit_price)}, {item.shoes.length}{" "}
                          pasang
                        </p>
                      </div>
                      <button
                        type="button"
                        className={buttonDangerClassName}
                        onClick={() =>
                          setCart((prev) =>
                            prev.filter((row) => row.key !== item.key),
                          )
                        }
                      >
                        Hapus
                      </button>
                    </div>

                    <div className="mt-3 space-y-2">
                      {item.shoes.map((shoe, idx) => (
                        <div
                          key={`${item.key}-shoe-${idx}`}
                          className="grid gap-2 rounded-lg border border-washoe-border-subtle p-2 sm:grid-cols-3"
                        >
                          <input
                            className={inputClassName}
                            placeholder="Merek"
                            aria-label={`Merek sepatu ${idx + 1}`}
                            value={shoe.brand}
                            onChange={(e) =>
                              updateShoe(item.key, idx, {
                                brand: e.target.value,
                              })
                            }
                          />
                          <input
                            className={inputClassName}
                            placeholder="Warna"
                            aria-label={`Warna sepatu ${idx + 1}`}
                            value={shoe.color}
                            onChange={(e) =>
                              updateShoe(item.key, idx, {
                                color: e.target.value,
                              })
                            }
                          />
                          <input
                            className={inputClassName}
                            placeholder="Kondisi"
                            aria-label={`Kondisi sepatu ${idx + 1}`}
                            value={shoe.condition_notes}
                            onChange={(e) =>
                              updateShoe(item.key, idx, {
                                condition_notes: e.target.value,
                              })
                            }
                          />
                        </div>
                      ))}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={buttonGhostClassName}
                          onClick={() =>
                            setShoes(item.key, (shoes) => [
                              ...shoes,
                              { ...emptyShoe },
                            ])
                          }
                        >
                          + Pasang sepatu
                        </button>
                        {item.shoes.length > 1 ? (
                          <button
                            type="button"
                            className={buttonGhostClassName}
                            onClick={() =>
                              setShoes(item.key, (shoes) => shoes.slice(0, -1))
                            }
                          >
                            Kurangi
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
            <div className="flex justify-between text-sm">
              <span className="text-washoe-text-secondary">Subtotal</span>
              <span>{formatRupiah(subtotal)}</span>
            </div>

            <div className="grid grid-cols-[140px_minmax(0,1fr)] gap-2">
              <MenuSelect
                value={discountMode}
                onValueChange={(next) => setDiscountMode(next)}
                options={[
                  { value: "rp", label: "Diskon Rp" },
                  { value: "percent", label: "Diskon %" },
                ]}
                aria-label="Mode diskon"
              />
              <input
                className={inputClassName}
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
            </div>
            <div className="flex justify-between text-sm text-washoe-text-secondary">
              <span>Potongan</span>
              <span>- {formatRupiah(discountValue)}</span>
            </div>

            <div className="flex justify-between border-t border-washoe-border-subtle pt-3 text-lg font-semibold">
              <span>Total</span>
              <span className="text-washoe-primary">{formatRupiah(total)}</span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                className={buttonGhostClassName}
                onClick={() => setPayAmount(String(total))}
              >
                Lunas
              </button>
              <button
                type="button"
                className={buttonGhostClassName}
                onClick={() => setPayAmount(String(Math.round(total / 2)))}
              >
                DP 50%
              </button>
              <button
                type="button"
                className={buttonGhostClassName}
                onClick={() => setPayAmount("0")}
              >
                Belum bayar
              </button>
            </div>

            <Field label="Bayar sekarang">
              <input
                className={inputClassName}
                type="number"
                min={0}
                placeholder={String(total)}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
              />
            </Field>
            <Field label="Metode">
              <MenuSelect
                value={payMethod}
                onValueChange={(next) => setPayMethod(next)}
                options={[
                  { value: "cash", label: "Tunai" },
                  { value: "qris", label: "QRIS" },
                  { value: "transfer", label: "Transfer" },
                  { value: "debit", label: "Debit" },
                ]}
              />
            </Field>
            <Field label="Catatan">
              <textarea
                className={inputClassName}
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
            {error ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                {error}
              </p>
            ) : null}
            <button
              className={`${buttonPrimaryClassName} w-full py-3`}
              disabled={saving || cart.length === 0}
            >
              {saving ? "Memproses..." : "Simpan transaksi"}
            </button>
          </section>

          {lastOrder ? (
            <section className="rounded-2xl border border-washoe-primary/40 bg-washoe-primary/10 p-5">
              <p className="text-sm text-washoe-text-secondary">
                Berhasil:{" "}
                <span className="font-semibold text-washoe-text">
                  {lastOrder.order_number}
                </span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={buttonPrimaryClassName}
                  onClick={() => printBrowserNota(lastOrder)}
                >
                  Cetak nota
                </button>
                <button
                  type="button"
                  className={buttonGhostClassName}
                  onClick={() => downloadThermalNota(lastOrder)}
                >
                  Thermal
                </button>
                <button
                  type="button"
                  className={buttonGhostClassName}
                  onClick={() => printTags(lastOrder)}
                >
                  Cetak tag
                </button>
                <button
                  type="button"
                  className={buttonGhostClassName}
                  onClick={() =>
                    router.push(`/pesanan/detail?id=${lastOrder.id}`)
                  }
                >
                  Detail
                </button>
              </div>
            </section>
          ) : null}
        </div>
      </form>
    </div>
  );
}
