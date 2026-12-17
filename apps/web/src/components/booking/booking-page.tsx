"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { AreasSection } from "@/components/booking/areas-section";
import { HeroSection } from "@/components/booking/hero-section";
import { HowItWorksSection } from "@/components/booking/how-it-works-section";
import {
  PICKUP_AREAS,
  PICKUP_AREA_CHOICES,
  isFreePickupArea,
} from "@/components/booking/pickup-areas-carousel";
import { SavedChoice } from "@/components/booking/saved-choice";
import { PackagesSection } from "@/components/booking/packages-section";
import { ResultsSection } from "@/components/booking/results-section";
import { SiteFooter } from "@/components/booking/site-footer";
import { SiteHeader } from "@/components/booking/site-header";
import { StickyReservasiCta } from "@/components/booking/sticky-reservasi-cta";
import { apiFetch, publicApiFetch } from "@/lib/api";
import {
  formatRupiah,
  pickupSlotLabel,
  reservationPaymentLabel,
} from "@/lib/format";
import { getToken } from "@/lib/auth";
import { PRICELIST, isLocalServiceId } from "@/lib/pricelist";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";
import { MenuSelect } from "@/components/ui/menu-select";

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  estimated_minutes: number | null;
};

type ReservationResult = {
  id: string;
  code: string;
  service_name: string;
  payment_status: string;
  payment_amount?: number;
  shoe_count: number;
  snap_token?: string | null;
  client_key?: string;
  snap_js_url?: string;
  payment_enabled?: boolean;
  payment_error?: string | null;
};

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        options?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        },
      ) => void;
    };
  }
}

const SLOTS = Object.entries(pickupSlotLabel).map(([value, label]) => ({
  value,
  label,
}));

type SavedAddress = { address: string; area: string | null };

type CustomerMe = {
  fullName?: string;
  phone?: string | null;
  address?: string | null;
  area?: string | null;
  role?: string;
  reservations?: Array<{
    phone: string;
    address: string | null;
    area: string | null;
  }>;
};

const cleanPhone = (value: string) => value.replace(/[\s-]/g, "");

const STEP_LABELS = ["Data", "Jadwal", "Bayar"] as const;

async function ensureSnap(jsUrl: string, clientKey: string) {
  if (window.snap) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-washoe-midtrans="1"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () =>
        reject(new Error("Halaman pembayaran gagal dimuat. Coba lagi.")),
      );
      return;
    }
    const script = document.createElement("script");
    script.src = jsUrl;
    script.async = true;
    script.dataset.washoeMidtrans = "1";
    script.setAttribute("data-client-key", clientKey);
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Halaman pembayaran gagal dimuat. Coba lagi."));
    document.body.appendChild(script);
  });
}

export function BookingPage() {
  const searchParams = useSearchParams();
  const reduce = useReducedMotion();
  const [services, setServices] = useState<Service[]>(PRICELIST);
  const [serviceId, setServiceId] = useState(PRICELIST[0].id);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState<string>(PICKUP_AREA_CHOICES[0]);
  const [address, setAddress] = useState("");
  const [savedPhones, setSavedPhones] = useState<string[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [makeMain, setMakeMain] = useState(false);
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredSlot, setPreferredSlot] = useState("pagi");
  const [shoeCount, setShoeCount] = useState("1");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState<ReservationResult | null>(null);
  const [customerAuthed, setCustomerAuthed] = useState<boolean | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    void (async () => {
      try {
        const rows = await publicApiFetch<Service[]>("/reservations/catalog");
        if (!rows[0]) return;
        setServices(rows);
        // Pertahankan paket yang sudah dipilih saat pricelist lokal diganti katalog
        setServiceId((current) => {
          const name = PRICELIST.find((p) => p.id === current)?.name;
          return (rows.find((r) => r.name === name) ?? rows[0]).id;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat jasa");
      }
    })();
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        if (!getToken()) {
          setCustomerAuthed(false);
          return;
        }
        const me = await apiFetch<CustomerMe>("/customer/me");
        if (me.role !== "customer") {
          setCustomerAuthed(false);
          return;
        }
        setCustomerAuthed(true);
        if (me.fullName) setCustomerName(me.fullName);

        // Data akun lebih dulu, lalu yang pernah dipakai di reservasi sebelumnya
        const past = me.reservations ?? [];
        const phones = [me.phone, ...past.map((p) => p.phone)].filter(
          (p): p is string => Boolean(p),
        );
        setSavedPhones([...new Set(phones)].slice(0, 4));
        if (phones[0]) setPhone(phones[0]);

        const addresses = new Map<string, SavedAddress>();
        for (const row of [me, ...past]) {
          const value = row.address?.trim();
          if (value && !addresses.has(value)) {
            addresses.set(value, { address: value, area: row.area ?? null });
          }
        }
        const list = [...addresses.values()].slice(0, 5);
        setSavedAddresses(list);
        if (list[0]) {
          setAddress(list[0].address);
          if (list[0].area) setArea(list[0].area);
        }
      } catch {
        setCustomerAuthed(false);
      }
    })();
  }, []);

  useEffect(() => {
    const code = searchParams.get("paid");
    if (!code) return;
    void (async () => {
      try {
        const row = await publicApiFetch<ReservationResult>(
          `/reservations/sync/${encodeURIComponent(code)}`,
          { method: "POST" },
        );
        setDone(row);
      } catch {
        setDone({
          id: "",
          code,
          service_name: "Reservasi",
          payment_status: "pending",
          shoe_count: 1,
        });
      }
    })();
  }, [searchParams]);

  const selected = useMemo(
    () => services.find((s) => s.id === serviceId) ?? null,
    [services, serviceId],
  );

  const estimate = useMemo(() => {
    if (!selected) return 0;
    return Number(selected.price) * (Number(shoeCount) || 1);
  }, [selected, shoeCount]);

  const minDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  }, []);

  const slotLabel =
    SLOTS.find((s) => s.value === preferredSlot)?.label ?? preferredSlot;

  function validateStep(current: 1 | 2 | 3): boolean {
    setStepError(null);
    if (current === 1) {
      if (!customerName.trim() || !phone.trim() || !serviceId) {
        setStepError("Lengkapi nama, HP, dan paket jasa.");
        return false;
      }
      if (!/^08\d{8,13}$/.test(cleanPhone(phone))) {
        setStepError("Nomor HP diawali 08 dan berisi 10 sampai 15 angka.");
        return false;
      }
      const n = Number(shoeCount);
      if (!n || n < 1 || n > 20) {
        setStepError("Jumlah pasang harus 1 sampai 20.");
        return false;
      }
      return true;
    }
    if (current === 2) {
      if (!area || !preferredSlot) {
        setStepError("Pilih area dan slot waktu.");
        return false;
      }
      if (address.trim().length < 5) {
        setStepError("Isi alamat jemput yang lengkap.");
        return false;
      }
      return true;
    }
    return true;
  }

  function chooseAddress(next: string) {
    setAddress(next);
    const saved = savedAddresses.find((a) => a.address === next);
    if (saved?.area) setArea(saved.area);
  }

  const isNewAddress =
    address.trim().length > 0 &&
    !savedAddresses.some((a) => a.address === address.trim());

  function goNext() {
    if (!validateStep(step)) return;
    setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s));
  }

  function goBack() {
    setStepError(null);
    setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s));
  }

  async function openSnap(payload: ReservationResult) {
    if (!payload.snap_token || !payload.client_key || !payload.snap_js_url) {
      return;
    }
    setPaying(true);
    setError(null);
    try {
      await ensureSnap(payload.snap_js_url, payload.client_key);
      await new Promise<void>((resolve) => {
        window.snap?.pay(payload.snap_token!, {
          onSuccess: () => {
            void publicApiFetch<ReservationResult>(
              `/reservations/sync/${encodeURIComponent(payload.code)}`,
              { method: "POST" },
            )
              .then((row) => setDone(row))
              .finally(() => resolve());
          },
          onPending: () => {
            setDone({ ...payload, payment_status: "pending" });
            resolve();
          },
          onError: () => {
            setError("Pembayaran gagal / dibatalkan. Coba lagi.");
            setDone({ ...payload, payment_status: "failed" });
            resolve();
          },
          onClose: () => {
            setDone({
              ...payload,
              payment_status: payload.payment_status || "pending",
            });
            resolve();
          },
        });
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuka pembayaran");
    } finally {
      setPaying(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!customerAuthed) {
      window.location.assign(
        `/akun/masuk?next=${encodeURIComponent("/#reservasi")}`,
      );
      return;
    }
    if (!validateStep(1) || !validateStep(2)) {
      setStep(1);
      return;
    }
    if (isLocalServiceId(serviceId)) {
      setError(
        "Server Washoe belum terhubung. Muat ulang halaman, lalu coba lagi.",
      );
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const row = await apiFetch<ReservationResult>("/reservations/mine", {
        method: "POST",
        body: JSON.stringify({
          customer_name: customerName.trim(),
          phone: cleanPhone(phone),
          area,
          address: address.trim() || undefined,
          service_id: serviceId,
          preferred_date: preferredDate || undefined,
          preferred_slot: preferredSlot,
          shoe_count: Number(shoeCount) || 1,
          notes: notes.trim() || undefined,
        }),
      });
      setDone(row);
      if (makeMain && isNewAddress) {
        // Reservasi sudah tercatat; gagal menyimpan alamat tidak perlu menahannya
        await apiFetch("/customer/me/address", {
          method: "PATCH",
          body: JSON.stringify({ address: address.trim(), area }),
        }).catch(() => {});
      }
      if (row.payment_error) {
        setError(row.payment_error);
      }
      if (row.payment_enabled && row.snap_token) {
        await openSnap(row);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat reservasi");
    } finally {
      setSaving(false);
    }
  }

  async function retryPay() {
    if (!done?.id) return;
    setPaying(true);
    setError(null);
    try {
      const row = await publicApiFetch<ReservationResult>(
        `/reservations/${done.id}/pay`,
        { method: "POST" },
      );
      setDone(row);
      await openSnap(row);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat pembayaran");
    } finally {
      setPaying(false);
    }
  }

  const paid = done?.payment_status === "paid";

  return (
    <div className="min-h-screen bg-washoe-c-bg text-washoe-c-ink">
      <SiteHeader />
      <main>
        <HeroSection
          services={services}
          serviceId={serviceId}
          onServiceChange={setServiceId}
          areas={PICKUP_AREA_CHOICES}
          area={area}
          onAreaChange={setArea}
        />
        <ResultsSection />
        <PackagesSection
          services={services}
          selectedId={serviceId}
          onSelect={setServiceId}
        />
        <HowItWorksSection />
        <AreasSection selectedArea={area} onSelect={setArea} />

        <section
          id="reservasi"
          className="font-landing relative bg-white px-4 py-20 pb-28 md:px-6 md:py-24 md:pb-24"
        >
          <div className="relative mx-auto max-w-6xl">
            <p className="text-[15px] font-medium text-washoe-c-blue">
              Reservasi
            </p>
            <h2 className="mt-2 text-3xl leading-tight font-semibold tracking-[-0.02em] text-washoe-c-ink md:text-[2.75rem]">
              Jadwalkan pickup
            </h2>
            <p className="mt-3 max-w-xl text-sm text-washoe-text-secondary md:text-base">
              {customerAuthed
                ? "Lengkapi data dalam 3 langkah, lalu bayar online."
                : "Masuk atau daftar akun dulu untuk membuat reservasi pick-up."}
            </p>

            {customerAuthed === false && !done ? (
              <div className="washoe-glass-panel mt-10 max-w-xl rounded-3xl p-6 md:p-8">
                <p className="font-display text-xl font-bold text-washoe-text">
                  Login untuk reservasi
                </p>
                <p className="mt-2 text-sm text-washoe-text-secondary">
                  Website bisa dilihat bebas. Untuk reservasi & lacak status,
                  gunakan akun pelanggan Washoe.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={`/akun/masuk?next=${encodeURIComponent("/#reservasi")}`}
                    className={buttonPrimaryClassName}
                  >
                    Masuk
                  </Link>
                  <Link
                    href={`/akun/daftar?next=${encodeURIComponent("/#reservasi")}`}
                    className={buttonGhostClassName}
                  >
                    Daftar
                  </Link>
                </div>
              </div>
            ) : null}

            {done ? (
              <motion.div
                initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`washoe-glass-panel mt-10 max-w-xl rounded-3xl p-6 md:p-8 ${
                  paid ? "ring-1 ring-washoe-success/25" : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={[
                      "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full",
                      paid
                        ? "bg-washoe-success text-white"
                        : "bg-washoe-primary text-white",
                    ].join(" ")}
                  >
                    <Check className="size-5" strokeWidth={2.5} />
                  </span>
                  <div>
                    <p
                      className={`text-sm font-semibold ${paid ? "text-washoe-success" : "text-washoe-text"}`}
                    >
                      {paid ? "Pembayaran berhasil" : "Reservasi tercatat"}
                    </p>
                    <p className="font-display mt-1 text-3xl font-bold text-washoe-text">
                      {done.code}
                    </p>
                  </div>
                </div>
                <dl className="mt-5 space-y-2 text-sm text-washoe-text-secondary">
                  <div className="flex justify-between gap-3">
                    <dt>Jasa</dt>
                    <dd className="font-medium text-washoe-text">
                      {done.service_name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Total</dt>
                    <dd className="font-medium text-washoe-text">
                      {done.payment_amount
                        ? formatRupiah(Number(done.payment_amount))
                        : "Belum dipilih"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Status bayar</dt>
                    <dd className="font-medium text-washoe-text">
                      {reservationPaymentLabel[done.payment_status] ??
                        "Belum dibayar"}
                    </dd>
                  </div>
                </dl>
                {error ? (
                  <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
                    {error}
                  </p>
                ) : null}
                <div className="mt-5 flex flex-wrap gap-2">
                  {!paid ? (
                    <button
                      type="button"
                      className={buttonPrimaryClassName}
                      disabled={paying || !done.id}
                      onClick={() => void retryPay()}
                    >
                      {paying ? "Membuka pembayaran..." : "Bayar sekarang"}
                    </button>
                  ) : null}
                  <a
                    href={`https://wa.me/6289503312319?text=${encodeURIComponent(`Halo Washoe, saya reservasi ${done.code}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonGhostClassName}
                  >
                    Chat WhatsApp
                  </a>
                  <Link href="/akun/riwayat" className={buttonGhostClassName}>
                    Riwayat order
                  </Link>
                </div>
              </motion.div>
            ) : customerAuthed ? (
              <form
                onSubmit={onSubmit}
                className="washoe-glass-panel mt-10 max-w-3xl space-y-5 rounded-3xl p-6 md:p-8"
              >
                <ol className="grid grid-cols-3 gap-2">
                  {STEP_LABELS.map((label, i) => {
                    const n = (i + 1) as 1 | 2 | 3;
                    const active = step === n;
                    const doneStep = step > n;
                    return (
                      <li
                        key={label}
                        className={[
                          "rounded-xl px-2 py-2.5 text-center text-xs font-semibold",
                          active
                            ? "bg-washoe-primary text-white"
                            : doneStep
                              ? "bg-washoe-accent/30 text-washoe-primary"
                              : "bg-white/50 text-washoe-text-muted",
                        ].join(" ")}
                      >
                        <span className="block text-[10px] opacity-70">
                          {n}
                        </span>
                        {label}
                      </li>
                    );
                  })}
                </ol>

                {step === 1 ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Nama" className="md:col-span-1">
                      <input
                        className={`${inputClassName} washoe-glass-field`}
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Nama lengkap"
                      />
                    </Field>
                    <Field label="WhatsApp / HP">
                      <SavedChoice
                        options={savedPhones.map((p, i) => ({
                          value: p,
                          label: p,
                          detail: i === 0 ? "Nomor akun" : "Pernah dipakai",
                        }))}
                        value={phone}
                        onChange={setPhone}
                        otherLabel="Pakai nomor lain"
                        aria-label="WhatsApp / HP"
                        placeholder="08xxxxxxxxxx"
                        inputMode="tel"
                        autoComplete="tel"
                        maxLength={20}
                      />
                    </Field>
                    <Field label="Paket jasa" className="md:col-span-2">
                      <MenuSelect
                        value={serviceId}
                        onValueChange={(next) => setServiceId(next)}
                        options={services.map((s) => ({
                          value: s.id,
                          label: s.name,
                          detail: formatRupiah(Number(s.price)),
                        }))}
                        required
                        triggerClassName="washoe-glass-field"
                      />
                    </Field>
                    <Field label="Jumlah pasang" className="md:col-span-2">
                      <input
                        className={`${inputClassName} washoe-glass-field`}
                        type="number"
                        min={1}
                        max={20}
                        required
                        value={shoeCount}
                        onChange={(e) => setShoeCount(e.target.value)}
                      />
                    </Field>
                  </div>
                ) : null}

                {step === 2 ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Alamat jemput" className="md:col-span-2">
                      <SavedChoice
                        options={savedAddresses.map((a, i) => ({
                          value: a.address,
                          label: a.address,
                          detail:
                            a.area ??
                            (i === 0 ? "Alamat utama" : "Pernah dipakai"),
                        }))}
                        value={address}
                        onChange={chooseAddress}
                        otherLabel="Jemput di tempat lain"
                        aria-label="Alamat jemput"
                        placeholder="Nama jalan, nomor rumah, patokan"
                        autoComplete="street-address"
                        maxLength={240}
                      />
                    </Field>
                    {isNewAddress && savedAddresses.length > 0 ? (
                      <label className="flex items-center gap-2 text-sm text-washoe-text-secondary md:col-span-2">
                        <input
                          type="checkbox"
                          className="size-4 accent-washoe-primary"
                          checked={makeMain}
                          onChange={(e) => setMakeMain(e.target.checked)}
                        />
                        Jadikan alamat utama
                      </label>
                    ) : null}
                    <Field label="Area pick-up">
                      <MenuSelect
                        value={area}
                        onValueChange={(next) => setArea(next)}
                        options={PICKUP_AREA_CHOICES.map((a) => ({ value: a, label: a }))}
                        triggerClassName="washoe-glass-field"
                      />
                    </Field>
                    <Field label="Slot waktu">
                      <MenuSelect
                        value={preferredSlot}
                        onValueChange={(next) => setPreferredSlot(next)}
                        options={SLOTS}
                        triggerClassName="washoe-glass-field"
                      />
                    </Field>
                    <Field label="Tanggal jemput" className="md:col-span-2">
                      <input
                        className={`${inputClassName} washoe-glass-field`}
                        type="date"
                        min={minDate}
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                      />
                    </Field>
                    <Field label="Catatan" className="md:col-span-2">
                      <textarea
                        className={`${inputClassName} washoe-glass-field`}
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Merek sepatu, warna, permintaan khusus…"
                      />
                    </Field>
                  </div>
                ) : null}

                {step === 3 ? (
                  <div className="space-y-3 rounded-2xl border border-white/50 bg-white/45 p-4 text-sm">
                    <p className="font-display text-lg font-bold text-washoe-text">
                      Ringkasan
                    </p>
                    <ul className="space-y-1.5 text-washoe-text-secondary">
                      <li>
                        <span className="text-washoe-text-muted">Nama: </span>
                        {customerName}, {phone}
                      </li>
                      <li>
                        <span className="text-washoe-text-muted">Paket: </span>
                        {selected?.name ?? "Paket belum dipilih"} × {shoeCount} pasang
                      </li>
                      <li>
                        <span className="text-washoe-text-muted">Jemput: </span>
                        {area}
                        {address ? `, ${address}` : ""}
                      </li>
                      <li>
                        <span className="text-washoe-text-muted">Waktu: </span>
                        {preferredDate || "fleksibel"}, {slotLabel}
                      </li>
                    </ul>
                    <p className="pt-2 text-base font-semibold text-washoe-text">
                      Total: {formatRupiah(estimate)}
                    </p>
                    {!isFreePickupArea(area) ? (
                      <p className="text-washoe-text-muted">
                        Belum termasuk ongkir. Gratis antar-jemput khusus{" "}
                        {PICKUP_AREAS.join(", ")}.
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {stepError ? (
                  <p className="text-sm text-red-600">{stepError}</p>
                ) : null}
                {error ? <p className="text-sm text-red-600">{error}</p> : null}

                <div className="flex flex-wrap gap-2 pt-1">
                  {step > 1 ? (
                    <button
                      type="button"
                      className={buttonGhostClassName}
                      onClick={goBack}
                    >
                      Kembali
                    </button>
                  ) : null}
                  {step < 3 ? (
                    <button
                      type="button"
                      className={buttonPrimaryClassName}
                      onClick={goNext}
                    >
                      Lanjut
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={saving || paying || !serviceId}
                      className={buttonPrimaryClassName}
                    >
                      {saving || paying ? "Memproses..." : "Reservasi & bayar"}
                    </button>
                  )}
                </div>
              </form>
            ) : customerAuthed === null ? (
              <p className="mt-10 text-sm text-washoe-text-muted">
                Memeriksa sesi...
              </p>
            ) : null}
          </div>
        </section>
      </main>
      <SiteFooter />
      <StickyReservasiCta customerAuthed={customerAuthed} />
    </div>
  );
}
