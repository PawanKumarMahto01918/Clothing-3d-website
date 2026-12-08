import React from "react";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MapPin,
  Package,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Truck,
  UserCheck,
} from "lucide-react";
import { motion } from "motion/react";
import { SILKY_EASE, TACTILE_SPRING } from "../utils/motion";

export type PolicyPageId = "shipping" | "returns" | "care" | "privacy" | "terms";

export const STORE_INFO = {
  brandName: "PEHNAWA COLLECTIONS",
  ownerName: "Sameer Kisku",
  addressLine1: "Gondli Pokhar, Near Baba Palace Hotel",
  addressLine2: "Ranchi, Jharkhand - 835103",
  fullAddress: "Gondli Pokhar, Near Baba Palace Hotel, Ranchi, Jharkhand - 835103",
  pinCode: "835103",
  city: "Ranchi",
  state: "Jharkhand",
  email: "care@pehnawacollections.in",
  hours: "Mon – Sat · 10:00 – 20:00 IST",
} as const;

interface PolicyTabMeta {
  id: PolicyPageId;
  label: string;
  shortLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  updatedAt: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const POLICY_TABS: PolicyTabMeta[] = [
  {
    id: "shipping",
    label: "Shipping & Delivery",
    shortLabel: "Shipping",
    eyebrow: "Dispatch & Logistics",
    title: "Shipping & Delivery Policy",
    subtitle:
      "Insured doorstep delivery dispatched directly from our Ranchi studio across Jharkhand and pan-India pin codes.",
    updatedAt: "Effective December 2026",
    icon: Truck,
  },
  {
    id: "returns",
    label: "Returns & Exchanges",
    shortLabel: "Returns",
    eyebrow: "Client Assurance",
    title: "Returns, Exchanges & Refunds",
    subtitle:
      "Hassle-free 14-day size exchanges, complimentary pickup, and transparent refund timelines for every order.",
    updatedAt: "Effective December 2026",
    icon: RotateCcw,
  },
  {
    id: "care",
    label: "Garment Care Guide",
    shortLabel: "Garment Care",
    eyebrow: "Textile Preservation",
    title: "Garment Care & Maintenance",
    subtitle:
      "Fabric-specific washing, steaming, and archival storage practices to preserve drape, color depth, and handloom detailing.",
    updatedAt: "Atelier Care Standard",
    icon: Sparkles,
  },
  {
    id: "privacy",
    label: "Privacy Policy",
    shortLabel: "Privacy",
    eyebrow: "Data Protection",
    title: "Privacy Policy",
    subtitle:
      "How PEHNAWA COLLECTIONS collects, safeguards, and uses your personal and order information with complete transparency.",
    updatedAt: "Last Updated December 2026",
    icon: ShieldCheck,
  },
  {
    id: "terms",
    label: "Terms & Conditions",
    shortLabel: "Terms",
    eyebrow: "Legal & Storefront Terms",
    title: "Terms & Conditions",
    subtitle:
      "Governing terms for browsing, ordering, pricing, promotions, and storefront services at PEHNAWA COLLECTIONS.",
    updatedAt: "Last Updated December 2026",
    icon: Scale,
  },
];

interface PolicyPageProps {
  activePolicy: PolicyPageId;
  previousPageLabel: string;
  onSelectPolicy: (policy: PolicyPageId) => void;
  onBack: () => void;
}

export const PolicyPage: React.FC<PolicyPageProps> = ({
  activePolicy,
  previousPageLabel,
  onSelectPolicy,
  onBack,
}) => {
  const currentMeta =
    POLICY_TABS.find((t) => t.id === activePolicy) ?? POLICY_TABS[0];
  const HeaderIcon = currentMeta.icon;

  return (
    <div className="space-y-10 pb-6">
      {/* Top Breadcrumb & Back Control */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6d7079]">
          <motion.button
            type="button"
            whileHover={{ x: -2 }}
            whileTap={{ scale: 0.96 }}
            transition={TACTILE_SPRING}
            onClick={onBack}
            className="ux-focus inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#111216] transition-colors hover:text-[#f05f16]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to {previousPageLabel}</span>
          </motion.button>
          <span aria-hidden="true">/</span>
          <span>Client Care &amp; Policies</span>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#111216]">
            {currentMeta.label}
          </span>
        </div>

        <span className="text-[11px] font-medium tracking-[0.06em] text-[#6d7079] uppercase">
          {currentMeta.updatedAt}
        </span>
      </div>

      {/* Policy Page Header Banner */}
      <div className="rounded-2xl border border-black/[0.08] bg-white p-7 sm:p-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#f05f16] uppercase">
              <HeaderIcon className="h-4 w-4" />
              <span>{currentMeta.eyebrow}</span>
            </div>
            <h1 className="font-display mt-2.5 text-3xl font-normal tracking-tight text-[#111216] sm:text-4xl lg:text-[42px]">
              {currentMeta.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#585b63] sm:text-[15px]">
              {currentMeta.subtitle}
            </p>
          </div>

          <div className="rounded-xl border border-black/[0.08] bg-[#f8f7f4] px-4 py-3 text-xs text-[#454852] lg:max-w-xs">
            <div className="font-semibold text-[#111216]">
              {STORE_INFO.brandName}
            </div>
            <div className="mt-1">Proprietor: {STORE_INFO.ownerName}</div>
            <div className="mt-0.5 leading-relaxed text-[#585b63]">
              {STORE_INFO.fullAddress}
            </div>
          </div>
        </div>

        {/* Horizontal Tab Bar for Mobile & Tablet */}
        <div className="ux-no-scrollbar mt-7 flex items-center gap-2 overflow-x-auto border-t border-black/[0.08] pt-5 lg:hidden">
          {POLICY_TABS.map((tab) => {
            const active = tab.id === activePolicy;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectPolicy(tab.id)}
                className={`ux-focus inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#111216] bg-[#111216] text-white"
                    : "border-black/10 bg-[#f8f7f4] text-[#585b63] hover:border-black/30 hover:text-[#111216]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Column Editorial Policy Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Sticky Sidebar Navigation + Official Store Information */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="hidden rounded-2xl border border-black/[0.08] bg-white p-5 lg:block">
            <div className="text-[11px] font-semibold tracking-[0.14em] text-[#6d7079] uppercase">
              Policy Directory
            </div>
            <nav
              aria-label="Policy pages"
              className="mt-3 space-y-1.5"
            >
              {POLICY_TABS.map((tab) => {
                const active = tab.id === activePolicy;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectPolicy(tab.id)}
                    className={`ux-focus flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[#111216] text-white"
                        : "text-[#454852] hover:bg-[#f8f7f4] hover:text-[#111216]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 ${
                          active ? "text-[#f05f16]" : "text-[#6d7079]"
                        }`}
                      />
                      <span>{tab.label}</span>
                    </span>
                    {active && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#f05f16]" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Official Flagship Store & Proprietor Details Card */}
          <div className="rounded-2xl border border-black/[0.08] bg-[#111216] p-6 text-[#f5f3ee]">
            <div className="text-[11px] font-semibold tracking-[0.16em] text-[#f05f16] uppercase">
              Registered Store &amp; Proprietor
            </div>
            <h2 className="font-display mt-2 text-xl font-normal text-white">
              {STORE_INFO.brandName}
            </h2>

            <div className="mt-5 space-y-4 text-xs leading-relaxed text-white/75">
              <div className="flex items-start gap-3">
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#f05f16]" />
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.1em] text-white/45 uppercase">
                    Owner / Proprietor
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-white">
                    {STORE_INFO.ownerName}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#f05f16]" />
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.1em] text-white/45 uppercase">
                    Store Address
                  </div>
                  <div className="mt-0.5 text-white/90">
                    {STORE_INFO.addressLine1}
                    <br />
                    {STORE_INFO.addressLine2}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#f05f16]" />
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.1em] text-white/45 uppercase">
                    Client Support Email
                  </div>
                  <div className="mt-0.5 text-white">{STORE_INFO.email}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#f05f16]" />
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.1em] text-white/45 uppercase">
                    Store &amp; Dispatch Hours
                  </div>
                  <div className="mt-0.5 text-white/85">{STORE_INFO.hours}</div>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Detailed Policy Document Column */}
        <motion.article
          key={activePolicy}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: SILKY_EASE }}
          className="space-y-6 lg:col-span-8"
        >
          {/* ============================================================== */}
          {/* 1. SHIPPING & DELIVERY POLICY                                  */}
          {/* ============================================================== */}
          {activePolicy === "shipping" && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  {
                    label: "Ranchi Local Express",
                    value: "1 – 2 Days",
                    note: "Dispatched from Gondli Pokhar (835103)",
                  },
                  {
                    label: "Pan-India Standard",
                    value: "3 – 5 Days",
                    note: "Free on orders above ₹2,999",
                  },
                  {
                    label: "Pan-India Express Air",
                    value: "2 – 3 Days",
                    note: "Priority insured courier dispatch",
                  },
                ].map((tier) => (
                  <div
                    key={tier.label}
                    className="rounded-2xl border border-black/[0.08] bg-white p-5"
                  >
                    <div className="text-[11px] font-semibold tracking-[0.1em] text-[#6d7079] uppercase">
                      {tier.label}
                    </div>
                    <div className="font-display tabular-nums mt-2 text-2xl font-normal text-[#111216]">
                      {tier.value}
                    </div>
                    <div className="mt-1.5 text-xs text-[#585b63]">
                      {tier.note}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-6 rounded-2xl border border-black/[0.08] bg-white p-6 sm:p-8">
                <section className="space-y-2.5">
                  <h2 className="font-display text-xl font-normal text-[#111216]">
                    1. Dispatch Hub &amp; Processing Time
                  </h2>
                  <p className="text-sm leading-relaxed text-[#454852]">
                    All orders placed on PEHNAWA COLLECTIONS are inspected,
                    steam-finished, and dispatched from our store at{" "}
                    <strong className="text-[#111216]">
                      {STORE_INFO.fullAddress}
                    </strong>
                    . In-stock apparel and footwear orders placed before 2:00 PM
                    IST (Monday to Saturday) are packed and handed to our
                    courier partners the same business day. Orders placed on
                    Sundays or public holidays ship on the next working day.
                  </p>
                </section>

                <section className="space-y-3 border-t border-black/[0.07] pt-6">
                  <h2 className="font-display text-xl font-normal text-[#111216]">
                    2. Shipping Charges &amp; Free Delivery Threshold
                  </h2>
                  <div className="overflow-x-auto rounded-xl border border-black/[0.08]">
                    <table className="w-full min-w-[460px] text-left text-xs">
                      <thead className="bg-[#f8f7f4] text-[11px] font-semibold tracking-[0.08em] text-[#585b63] uppercase">
                        <tr>
                          <th className="px-4 py-3">Shipping Method</th>
                          <th className="px-4 py-3">Estimated Timeline</th>
                          <th className="px-4 py-3">Fee</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.06] text-[#3a3d45]">
                        <tr>
                          <td className="px-4 py-3 font-semibold text-[#111216]">
                            Standard Delivery (Orders ₹2,999+)
                          </td>
                          <td className="tabular-nums px-4 py-3">
                            3 – 5 Business Days
                          </td>
                          <td className="px-4 py-3 font-semibold text-emerald-700">
                            Complimentary
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 font-semibold text-[#111216]">
                            Standard Delivery (Below ₹2,999)
                          </td>
                          <td className="tabular-nums px-4 py-3">
                            3 – 5 Business Days
                          </td>
                          <td className="tabular-nums px-4 py-3">₹149</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 font-semibold text-[#111216]">
                            Priority Express Air
                          </td>
                          <td className="tabular-nums px-4 py-3">
                            2 – 3 Business Days
                          </td>
                          <td className="tabular-nums px-4 py-3">₹249</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 font-semibold text-[#111216]">
                            Ranchi Local &amp; Store Pickup (PIN 835103)
                          </td>
                          <td className="tabular-nums px-4 py-3">
                            Same / Next Business Day
                          </td>
                          <td className="px-4 py-3 font-semibold text-emerald-700">
                            Free Pickup
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="space-y-2.5 border-t border-black/[0.07] pt-6">
                  <h2 className="font-display text-xl font-normal text-[#111216]">
                    3. Packaging, Tracking &amp; Cash on Delivery
                  </h2>
                  <ul className="space-y-2 text-sm leading-relaxed text-[#454852]">
                    <li className="flex items-start gap-2.5">
                      <Package className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                      <span>
                        <strong className="text-[#111216]">
                          Protective Garment Packaging:
                        </strong>{" "}
                        Festive ethnicwear, Banarasi silks, and tailored
                        outerwear ship in breathable cotton garment covers
                        inside tamper-evident outer cartons.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                      <span>
                        <strong className="text-[#111216]">
                          Live Tracking Updates:
                        </strong>{" "}
                        Once dispatched, you receive your courier AWB tracking
                        reference via SMS and in your account&apos;s Orders
                        drawer.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                      <span>
                        <strong className="text-[#111216]">
                          Cash on Delivery (COD):
                        </strong>{" "}
                        Available on serviceable Indian PIN codes up to ₹25,000
                        per order with a nominal ₹79 COD handling fee.
                      </span>
                    </li>
                  </ul>
                </section>
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* 2. RETURNS, EXCHANGES & REFUNDS                                */}
          {/* ============================================================== */}
          {activePolicy === "returns" && (
            <div className="space-y-6 rounded-2xl border border-black/[0.08] bg-white p-6 sm:p-8">
              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  1. 14-Day Return &amp; Size Exchange Window
                </h2>
                <p className="text-sm leading-relaxed text-[#454852]">
                  We want every piece from PEHNAWA COLLECTIONS to fit cleanly
                  and meet your expectations. You may request a size exchange or
                  return within{" "}
                  <strong className="text-[#111216]">14 calendar days</strong>{" "}
                  from the date of delivery. Size exchanges for the same style
                  are completely complimentary.
                </p>
              </section>

              <section className="space-y-2.5 border-t border-black/[0.07] pt-6">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  2. Eligibility Criteria
                </h2>
                <ul className="space-y-2 text-sm leading-relaxed text-[#454852]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                    <span>
                      Garments must be unworn, unwashed, unaltered, and free of
                      perfume, makeup, or fabric damage.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                    <span>
                      All original brand hangtags, price labels, authenticity
                      seals, and garment covers must remain intact.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                    <span>
                      Bespoke/tailor-altered couture pieces and intimate/inner
                      essentials cannot be returned unless received damaged or
                      defective.
                    </span>
                  </li>
                </ul>
              </section>

              <section className="space-y-2.5 border-t border-black/[0.07] pt-6">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  3. Doorstep Pickup &amp; In-Store Drop-Off
                </h2>
                <p className="text-sm leading-relaxed text-[#454852]">
                  Initiate a return or exchange by contacting{" "}
                  <strong className="text-[#111216]">{STORE_INFO.email}</strong>{" "}
                  with your Order Reference number. Our courier partner arranges
                  doorstep pickup within 24–48 hours across serviceable PIN
                  codes. Customers in and around Ranchi may also exchange or
                  return eligible items directly at our store:
                </p>
                <div className="rounded-xl border border-black/[0.08] bg-[#f8f7f4] p-4 text-xs leading-relaxed text-[#3a3d45]">
                  <div className="font-semibold text-[#111216]">
                    {STORE_INFO.brandName} (Attn: {STORE_INFO.ownerName})
                  </div>
                  <div className="mt-0.5">{STORE_INFO.fullAddress}</div>
                  <div className="mt-0.5 text-[#6d7079]">
                    {STORE_INFO.hours}
                  </div>
                </div>
              </section>

              <section className="space-y-3 border-t border-black/[0.07] pt-6">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  4. Quality Check &amp; Refund Timelines
                </h2>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-black/[0.08] bg-[#f8f7f4] p-4">
                    <div className="text-xs font-bold text-[#111216]">
                      UPI, Cards &amp; Net Banking
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#585b63]">
                      Refunded back to the original payment source within 3 – 5
                      business days after quality inspection at our Ranchi
                      studio.
                    </p>
                  </div>
                  <div className="rounded-xl border border-black/[0.08] bg-[#f8f7f4] p-4">
                    <div className="text-xs font-bold text-[#111216]">
                      Cash on Delivery (COD) Orders
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#585b63]">
                      Credited via IMPS/NEFT bank transfer or verified UPI ID
                      within 3 – 5 business days of return approval, or instant
                      store credit on request.
                    </p>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* 3. GARMENT CARE GUIDE                                          */}
          {/* ============================================================== */}
          {activePolicy === "care" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {[
                  {
                    fabric: "Banarasi Silk, Kanjeevaram & Zardozi Couture",
                    tag: "Dry Clean Only",
                    steps: [
                      "Strictly professional dry-clean only; never hand-wash or soak in water.",
                      "Refold along different creases every 3 months to protect woven zari threads.",
                      "Store wrapped in unbleached white cotton or muslin cloth away from direct sunlight and plastic covers.",
                      "Steam from the reverse side using low heat without pressing directly on metallic embroidery.",
                    ],
                  },
                  {
                    fabric: "Heavyweight Cotton Fleece, Hoodies & Streetwear",
                    tag: "Cold Gentle Wash",
                    steps: [
                      "Turn garments inside out before washing to preserve brushed interior fleece and surface prints.",
                      "Machine wash cold (max 30°C) with mild liquid detergent; avoid optical brighteners and bleach.",
                      "Reshape while damp and dry flat in shade — avoid high-heat tumble drying to prevent shrinkage.",
                      "Warm iron on reverse only; never iron directly over graphic screen prints or rubberized logos.",
                    ],
                  },
                  {
                    fabric: "Handloom Linen, Cotton Kurtas & Tailored Shirting",
                    tag: "Mild Wash & Steam",
                    steps: [
                      "Wash light and deep indigo/dyed garments separately during the first two cycles.",
                      "Use a gentle wash cycle or hand-wash in cool water and remove promptly to reduce deep creasing.",
                      "Hang on broad contoured wooden hangers in shade; finish with a vertical garment steamer.",
                      "For crisp collars and plackets, iron while slightly damp on medium cotton setting.",
                    ],
                  },
                  {
                    fabric: "Selvedge Denim, Outerwear & Suede Footwear",
                    tag: "Spot Clean & Air",
                    steps: [
                      "Wash denim sparingly inside out in cold water to maintain structured indigo character.",
                      "Air structured wool coats and trench jackets after wear and brush gently with a soft garment brush.",
                      "Keep suede and leather sneakers away from standing water; clean with a dry suede eraser and soft bristle brush.",
                      "Store footwear with cedar shoe trees or tissue paper to preserve toe-box structure.",
                    ],
                  },
                ].map((guide) => (
                  <div
                    key={guide.fabric}
                    className="flex flex-col justify-between rounded-2xl border border-black/[0.08] bg-white p-6"
                  >
                    <div>
                      <div className="text-[11px] font-bold tracking-[0.12em] text-[#f05f16] uppercase">
                        {guide.tag}
                      </div>
                      <h2 className="font-display mt-1.5 text-xl font-normal text-[#111216]">
                        {guide.fabric}
                      </h2>
                      <ul className="mt-4 space-y-2 text-xs leading-relaxed text-[#454852]">
                        {guide.steps.map((step) => (
                          <li key={step} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#111216]" />
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-black/[0.08] bg-white p-6">
                <h3 className="font-display text-lg font-normal text-[#111216]">
                  Need Fabric Advice Before Cleaning?
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#585b63]">
                  If you are unsure about caring for an embroidered festive
                  ensemble or specialty outerwear item purchased from us, reach
                  out to our team at{" "}
                  <strong className="text-[#111216]">{STORE_INFO.email}</strong>{" "}
                  or visit us at {STORE_INFO.fullAddress} and we will guide you
                  on the safest treatment.
                </p>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. PRIVACY POLICY                                              */}
          {/* ============================================================== */}
          {activePolicy === "privacy" && (
            <div className="space-y-6 rounded-2xl border border-black/[0.08] bg-white p-6 sm:p-8">
              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  1. Who We Are
                </h2>
                <p className="text-sm leading-relaxed text-[#454852]">
                  This Privacy Policy explains how{" "}
                  <strong className="text-[#111216]">
                    {STORE_INFO.brandName}
                  </strong>
                  , owned and operated by{" "}
                  <strong className="text-[#111216]">
                    {STORE_INFO.ownerName}
                  </strong>{" "}
                  with its registered store at{" "}
                  <strong className="text-[#111216]">
                    {STORE_INFO.fullAddress}
                  </strong>
                  , collects, stores, and protects information you share while
                  browsing or placing orders on our website.
                </p>
              </section>

              <section className="space-y-2.5 border-t border-black/[0.07] pt-6">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  2. Information We Collect
                </h2>
                <ul className="space-y-2 text-sm leading-relaxed text-[#454852]">
                  <li className="flex items-start gap-2.5">
                    <FileText className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                    <span>
                      <strong className="text-[#111216]">
                        Contact &amp; Delivery Details:
                      </strong>{" "}
                      Your name, mobile phone number, email address, delivery
                      address, landmark, and PIN code entered during account
                      setup or checkout.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <FileText className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                    <span>
                      <strong className="text-[#111216]">
                        Order &amp; Preference History:
                      </strong>{" "}
                      Purchased items, selected sizes and colors, saved wishlist
                      items, and support communications.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <FileText className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                    <span>
                      <strong className="text-[#111216]">
                        Payment Security:
                      </strong>{" "}
                      We never store full card numbers, CVV codes, or UPI PINs.
                      All online payment transactions are encrypted and
                      processed securely through compliant payment gateways.
                    </span>
                  </li>
                </ul>
              </section>

              <section className="space-y-2.5 border-t border-black/[0.07] pt-6">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  3. How We Use Your Data
                </h2>
                <p className="text-sm leading-relaxed text-[#454852]">
                  We use your information strictly to process and ship orders,
                  provide dispatch and delivery updates, coordinate size
                  exchanges or refunds, remember your shopping bag and wishlist,
                  and send Atelier Dispatch notifications only if you opt in. We
                  never sell or rent your personal data to third-party
                  marketers.
                </p>
              </section>

              <section className="space-y-2.5 border-t border-black/[0.07] pt-6">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  4. Data Retention, Choices &amp; Grievance Contact
                </h2>
                <p className="text-sm leading-relaxed text-[#454852]">
                  You may update your profile details, remove saved delivery
                  addresses, or request deletion of your account information at
                  any time by writing to our Grievance &amp; Privacy Officer:
                </p>
                <div className="rounded-xl border border-black/[0.08] bg-[#f8f7f4] p-4 text-xs leading-relaxed text-[#3a3d45]">
                  <div>
                    <strong className="text-[#111216]">
                      Grievance Officer:
                    </strong>{" "}
                    {STORE_INFO.ownerName} (Proprietor, {STORE_INFO.brandName})
                  </div>
                  <div className="mt-1">
                    <strong className="text-[#111216]">Address:</strong>{" "}
                    {STORE_INFO.fullAddress}
                  </div>
                  <div className="mt-1">
                    <strong className="text-[#111216]">Email:</strong>{" "}
                    {STORE_INFO.email}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* 5. TERMS & CONDITIONS                                          */}
          {/* ============================================================== */}
          {activePolicy === "terms" && (
            <div className="space-y-6 rounded-2xl border border-black/[0.08] bg-white p-6 sm:p-8">
              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  1. Acceptance of Terms
                </h2>
                <p className="text-sm leading-relaxed text-[#454852]">
                  Welcome to{" "}
                  <strong className="text-[#111216]">
                    {STORE_INFO.brandName}
                  </strong>
                  , owned and operated by{" "}
                  <strong className="text-[#111216]">
                    {STORE_INFO.ownerName}
                  </strong>{" "}
                  ({STORE_INFO.fullAddress}). By accessing this storefront,
                  creating an account, or placing an order, you agree to be
                  bound by these Terms &amp; Conditions along with our Shipping,
                  Returns, and Privacy Policies.
                </p>
              </section>

              <section className="space-y-2.5 border-t border-black/[0.07] pt-6">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  2. Pricing, GST &amp; Promotional Offers
                </h2>
                <ul className="space-y-2 text-sm leading-relaxed text-[#454852]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                    <span>
                      All product prices are displayed in Indian Rupees (INR ₹)
                      and are inclusive of applicable GST unless stated
                      otherwise at checkout.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                    <span>
                      Promotional codes such as{" "}
                      <span className="font-mono font-semibold text-[#111216]">
                        PEHNAWA15
                      </span>{" "}
                      (extra 15% off on 2+ items) and{" "}
                      <span className="font-mono font-semibold text-[#111216]">
                        WELCOME10
                      </span>{" "}
                      (flat 10% off) cannot be combined with one another and
                      apply only to eligible merchandise totals.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#f05f16]" />
                    <span>
                      While we strive for exact catalog accuracy, we reserve the
                      right to correct typographical pricing errors or cancel
                      orders if an item becomes unexpectedly out of stock, with
                      a full immediate refund.
                    </span>
                  </li>
                </ul>
              </section>

              <section className="space-y-2.5 border-t border-black/[0.07] pt-6">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  3. Product Representation &amp; Authenticity
                </h2>
                <p className="text-sm leading-relaxed text-[#454852]">
                  Studio lighting and screen display calibrations may cause
                  subtle variations in garment shade or handloom texture. Hand-woven
                  silks and artisanal festive wear naturally carry slight weave
                  irregularities that reflect genuine handcraftsmanship rather
                  than manufacturing defects.
                </p>
              </section>

              <section className="space-y-2.5 border-t border-black/[0.07] pt-6">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  4. Order Confirmation, Cancellation &amp; Account Use
                </h2>
                <p className="text-sm leading-relaxed text-[#454852]">
                  Orders may be cancelled prior to dispatch by contacting Client
                  Care with your order reference number. Once dispatched, orders
                  follow our 14-day Return &amp; Exchange Policy. You are
                  responsible for maintaining accurate delivery and contact
                  details so couriers can complete doorstep handoff without
                  delay.
                </p>
              </section>

              <section className="space-y-2.5 border-t border-black/[0.07] pt-6">
                <h2 className="font-display text-xl font-normal text-[#111216]">
                  5. Intellectual Property &amp; Governing Law
                </h2>
                <p className="text-sm leading-relaxed text-[#454852]">
                  All storefront layouts, photography, lookbook curation, and
                  branding of PEHNAWA COLLECTIONS remain the property of{" "}
                  <strong className="text-[#111216]">
                    {STORE_INFO.ownerName}
                  </strong>{" "}
                  and respective featured brand partners. These Terms &amp;
                  Conditions are governed by the laws of India, and any disputes
                  shall be subject to the exclusive jurisdiction of the
                  competent courts in{" "}
                  <strong className="text-[#111216]">
                    Ranchi, Jharkhand, India
                  </strong>
                  .
                </p>
              </section>

              <div className="flex items-start gap-3 rounded-xl border border-black/[0.08] bg-[#f8f7f4] p-4 text-xs text-[#454852]">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#f05f16]" />
                <div>
                  <strong className="text-[#111216]">
                    {STORE_INFO.brandName}
                  </strong>{" "}
                  · Proprietor: {STORE_INFO.ownerName} ·{" "}
                  {STORE_INFO.fullAddress} · {STORE_INFO.email}
                </div>
              </div>
            </div>
          )}
        </motion.article>
      </div>
    </div>
  );
};
