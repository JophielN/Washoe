"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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
  selectClassName,
} from "@/components/ui/form";

type Customer = { id: string; full_name: string; phone: string };
type Service = { id: string; name: string; price: number; is_active: boolean };
type Product = {
  id: string;
  name: string;
  sell_price: number;
  stock_qty: number;
  is_active: boolean;
  product_kind?: string;
};

type CartShoe = { brand: string; color: string; condition_notes: string };

type CartItem =
  | {
      key: string;
      item_type: "service";
      service_id: string;
      name: string;
      quantity: number;
      unit_price: number;
      shoes: CartShoe[];
    }
  | {
      key: string;
      item_type: "product";
      product_id: string;
      name: string;
      quantity: number;
      unit_price: number;
      stock_qty: number;
    };

export function KasirPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountMode, setDiscountMode] = useState<"rp" | "percent">("rp");
  const [discount, setDiscount] = useState("0");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<"cash" | "qris" | "transfer" | "debit">(
    "cash",
  );
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastOrder, setLastOrder] = useState<(PrintOrder & { id?: string }) | null>(
    null,
  );

  useEffect(() => {
    void (async () => {
      try {
        const [svc, prod, cust] = await Promise.all([
          apiFetch<Service[]>("/services?active=true"),
          apiFetch<Product[]>("/products"),
          apiFetch<Customer[]>("/customers"),
        ]);
        setServices(svc.filter((s) => s.is_active));
        setProducts(
          prod.filter((p) => p.is_active && p.product_kind !== "consumable"),
        );
        setCustomers(cust);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat data");
      }
    })();
  }, []);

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

  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, catalogSearch]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0),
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
        item_type: "service",
        service_id: service.id,
        name: service.name,
        quantity: 1,
        unit_price: Number(service.price),
        shoes: [{ brand: "", color: "", condition_notes: "" }],
      },
    ]);
  }

  function addProduct(product: Product) {
    if (product.stock_qty <= 0) {
      setError(`Stok ${product.name} habis`);
      return;
    }
    setError(null);
    setCart((prev) => {
      const existing = prev.find(
        (item) => item.item_type === "product" && item.product_id === product.id,
      );
      if (existing && existing.item_type === "product") {
        if (existing.quantity >= product.stock_qty) {
          setError("Melebihi stok tersedia");
          return prev;
        }
        return prev.map((item) =>
          item.key === existing.key
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [
        ...prev,
        {
          key: `prd-${product.id}-${Date.now()}`,
          item_type: "product",
          product_id: product.id,
          name: product.name,
          quantity: 1,
          unit_price: Number(product.sell_price),
          stock_qty: product.stock_qty,
        },
      ];
    });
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
          notes: notes || undefined,
          discount_amount: discountValue,
          payment_amount: paymentAmount,
          payment_method: paymentAmount > 0 ? payMethod : undefined,
          items: cart.map((item) =>
            item.item_type === "service"
              ? {
                  item_type: "service",
                  service_id: item.service_id,
                  quantity: item.shoes.length || item.quantity,
                  unit_price: item.unit_price,
                  description: item.name,
                  shoes: item.shoes,
                }
              : {
                  item_type: "product",
                  product_id: item.product_id,
                  quantity: item.quantity,
                  unit_price: item.unit_price,
                  description: item.name,
                },
          ),
        }),
      });
      setLastOrder(order);
      setCart([]);
      setDiscount("0");
      setPayAmount("");
      setNotes("");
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
        description="Transaksi cepat: jasa, produk, DP, cetak nota & tag."
      />

      <form onSubmit={onSubmit} className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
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
            <select
              className={`${selectClassName} mt-3`}
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              aria-label="Pilih pelanggan"
            >
              <option value="">Walk-in / tanpa pelanggan</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} · {c.phone}
                </option>
              ))}
            </select>
          </section>

          <section className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-washoe-text">Katalog</h2>
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-washoe-text-muted" />
                <input
                  className={`${inputClassName} pl-9`}
                  placeholder="Cari jasa / produk"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                />
              </div>
            </div>

            <p className="mt-5 text-xs font-medium uppercase tracking-[0.14em] text-washoe-text-muted">
              Jasa cuci
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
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

            <p className="mt-6 text-xs font-medium uppercase tracking-[0.14em] text-washoe-text-muted">
              Produk
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addProduct(product)}
                  className="rounded-xl border border-washoe-border bg-washoe-bg/40 px-3 py-3 text-left transition hover:border-washoe-primary hover:bg-washoe-primary/10"
                >
                  <p className="text-sm text-washoe-text">{product.name}</p>
                  <p className="mt-1 text-xs text-washoe-text-muted">
                    {formatRupiah(Number(product.sell_price))} · stok{" "}
                    <span
                      className={
                        product.stock_qty <= 0 ? "text-washoe-warning" : ""
                      }
                    >
                      {product.stock_qty}
                    </span>
                  </p>
                </button>
              ))}
              {filteredProducts.length === 0 ? (
                <p className="text-sm text-washoe-text-muted sm:col-span-2">
                  Tidak ada produk cocok.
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
                    Pilih jasa atau produk untuk mulai.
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
                          {formatRupiah(item.unit_price)}
                          {item.item_type === "product"
                            ? ` × ${item.quantity}`
                            : ` · ${item.shoes.length} pasang`}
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

                    {item.item_type === "product" ? (
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          className={buttonGhostClassName}
                          onClick={() =>
                            setCart((prev) =>
                              prev.map((row) =>
                                row.key === item.key && row.quantity > 1
                                  ? { ...row, quantity: row.quantity - 1 }
                                  : row,
                              ),
                            )
                          }
                        >
                          -
                        </button>
                        <span className="min-w-6 text-center text-sm">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          className={buttonGhostClassName}
                          onClick={() =>
                            setCart((prev) =>
                              prev.map((row) =>
                                row.key === item.key &&
                                row.item_type === "product" &&
                                row.quantity < row.stock_qty
                                  ? { ...row, quantity: row.quantity + 1 }
                                  : row,
                              ),
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {item.shoes.map((shoe, idx) => (
                          <div
                            key={`${item.key}-shoe-${idx}`}
                            className="grid gap-2 rounded-lg border border-washoe-border-subtle p-2 sm:grid-cols-3"
                          >
                            <input
                              className={inputClassName}
                              placeholder="Merek"
                              value={shoe.brand}
                              onChange={(e) =>
                                setCart((prev) =>
                                  prev.map((row) => {
                                    if (
                                      row.key !== item.key ||
                                      row.item_type !== "service"
                                    )
                                      return row;
                                    const shoes = [...row.shoes];
                                    shoes[idx] = {
                                      ...shoes[idx],
                                      brand: e.target.value,
                                    };
                                    return { ...row, shoes };
                                  }),
                                )
                              }
                            />
                            <input
                              className={inputClassName}
                              placeholder="Warna"
                              value={shoe.color}
                              onChange={(e) =>
                                setCart((prev) =>
                                  prev.map((row) => {
                                    if (
                                      row.key !== item.key ||
                                      row.item_type !== "service"
                                    )
                                      return row;
                                    const shoes = [...row.shoes];
                                    shoes[idx] = {
                                      ...shoes[idx],
                                      color: e.target.value,
                                    };
                                    return { ...row, shoes };
                                  }),
                                )
                              }
                            />
                            <input
                              className={inputClassName}
                              placeholder="Kondisi"
                              value={shoe.condition_notes}
                              onChange={(e) =>
                                setCart((prev) =>
                                  prev.map((row) => {
                                    if (
                                      row.key !== item.key ||
                                      row.item_type !== "service"
                                    )
                                      return row;
                                    const shoes = [...row.shoes];
                                    shoes[idx] = {
                                      ...shoes[idx],
                                      condition_notes: e.target.value,
                                    };
                                    return { ...row, shoes };
                                  }),
                                )
                              }
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          className={buttonGhostClassName}
                          onClick={() =>
                            setCart((prev) =>
                              prev.map((row) =>
                                row.key === item.key &&
                                row.item_type === "service"
                                  ? {
                                      ...row,
                                      shoes: [
                                        ...row.shoes,
                                        {
                                          brand: "",
                                          color: "",
                                          condition_notes: "",
                                        },
                                      ],
                                      quantity: row.shoes.length + 1,
                                    }
                                  : row,
                              ),
                            )
                          }
                        >
                          + Pasang sepatu
                        </button>
                      </div>
                    )}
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

            <div className="grid grid-cols-[110px_1fr] gap-2">
              <select
                className={selectClassName}
                value={discountMode}
                onChange={(e) =>
                  setDiscountMode(e.target.value as "rp" | "percent")
                }
                aria-label="Mode diskon"
              >
                <option value="rp">Diskon Rp</option>
                <option value="percent">Diskon %</option>
              </select>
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
              <select
                className={selectClassName}
                value={payMethod}
                onChange={(e) =>
                  setPayMethod(
                    e.target.value as "cash" | "qris" | "transfer" | "debit",
                  )
                }
              >
                <option value="cash">Tunai</option>
                <option value="qris">QRIS</option>
                <option value="transfer">Transfer</option>
                <option value="debit">Debit</option>
              </select>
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
                Berhasil ·{" "}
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
