import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Tag,
  Truck,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { formatInr } from "../config/hoodies";
import type { CartItem } from "./UrbanxOverlays";
import type { AuthUser } from "./AccountModalDrawer";
import { SmoothImage } from "./SmoothImage";
import { SILKY_EASE, TACTILE_SPRING } from "../utils/motion";

const ADDRESSES_KEY = "pehnawa_saved_addresses_v2";

interface SavedAddressRecord {
  id: string;
  label: "Home" | "Work";
  street: string;
  city: string;
  pinCode: string;
  isDefault: boolean;
}

type DeliverySpeed = "standard" | "express";
type PaymentMethod = "upi" | "card" | "cod";

const INDIAN_STATES = [
  "Maharashtra",
  "Delhi NCR",
  "Karnataka",
  "Tamil Nadu",
  "Telangana",
  "Gujarat",
  "West Bengal",
  "Rajasthan",
  "Uttar Pradesh",
  "Punjab",
  "Kerala",
  "Madhya Pradesh",
  "Haryana",
];

const QUICK_PROMOS = [
  { code: "PEHNAWA15", hint: "15% off 2+ items" },
  { code: "WELCOME10", hint: "10% off any order" },
  { code: "SPORT30", hint: "20% off (max ₹1,500)" },
  { code: "FESTIVE25", hint: "25% off (max ₹2,000)" },
];

function formatFutureDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function computePromoDiscount(
  code: string,
  subtotal: number,
  totalQty: number
): { valid: boolean; discount: number; message: string } {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, discount: 0, message: "Enter a coupon code." };
  }
  if (normalized === "PEHNAWA15") {
    if (totalQty < 2) {
      return {
        valid: false,
        discount: 0,
        message: "Add at least 2 items to unlock PEHNAWA15.",
      };
    }
    return {
      valid: true,
      discount: Math.round(subtotal * 0.15),
      message: "15% multi-item offer applied",
    };
  }
  if (normalized === "WELCOME10") {
    return {
      valid: true,
      discount: Math.round(subtotal * 0.1),
      message: "10% member welcome offer applied",
    };
  }
  if (normalized === "SPORT30") {
    return {
      valid: true,
      discount: Math.min(1500, Math.round(subtotal * 0.2)),
      message: "Athletic drop discount applied (up to ₹1,500)",
    };
  }
  if (normalized === "FESTIVE25") {
    return {
      valid: true,
      discount: Math.min(2000, Math.round(subtotal * 0.25)),
      message: "Festive studio discount applied (up to ₹2,000)",
    };
  }
  return {
    valid: false,
    discount: 0,
    message: "Invalid coupon. Try PEHNAWA15, WELCOME10, SPORT30, or FESTIVE25.",
  };
}

export interface CheckoutOrderPayload {
  orderRef: string;
  items: CartItem[];
  total: number;
  subtotal: number;
  discount: number;
  shippingFee: number;
  paymentMethodLabel: string;
  deliveryMethodLabel: string;
  estimatedDelivery: string;
  shippingAddress: string;
  customerName: string;
  customerPhone: string;
}

interface CheckoutModalProps {
  isOpen: boolean;
  cart: CartItem[];
  thumbnails: Record<string, string>;
  user: AuthUser | null;
  onClose: () => void;
  onBackToCart: () => void;
  onCompleteOrder: (payload: CheckoutOrderPayload) => void;
  onViewOrders: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  cart,
  thumbnails,
  user,
  onClose,
  onBackToCart,
  onCompleteOrder,
  onViewOrders,
}) => {
  // Saved addresses from Account storage
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressRecord[]>(
    []
  );
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState<
    string | "new"
  >("new");

  // Contact & Address Form
  const [fullName, setFullName] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [email, setEmail] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Maharashtra");
  const [pinCode, setPinCode] = useState("");
  const [addressType, setAddressType] = useState<"Home" | "Work">("Home");
  const [saveAddressForLater, setSaveAddressForLater] = useState(true);

  // Delivery & Payment
  const [deliverySpeed, setDeliverySpeed] = useState<DeliverySpeed>("standard");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [upiApp, setUpiApp] = useState<"GPay" | "PhonePe" | "Paytm">("GPay");
  const [upiId, setUpiId] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  // Coupon
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoMessage, setPromoMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Submission & Confirmation
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] =
    useState<CheckoutOrderPayload | null>(null);

  // Hydrate contact + saved addresses whenever Checkout opens
  useEffect(() => {
    if (!isOpen) return;
    setFormError("");
    setSubmitting(false);

    if (user) {
      if (user.name && user.name !== "Member") setFullName(user.name);
      if (user.email) setEmail(user.email);
      const digits = (user.phone || "").replace(/\D/g, "").slice(-10);
      if (digits.length === 10) setPhoneDigits(digits);
    }

    try {
      const raw = window.localStorage.getItem(ADDRESSES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSavedAddresses(parsed);
          const def =
            parsed.find((a: SavedAddressRecord) => a.isDefault) || parsed[0];
          setSelectedSavedAddressId(def.id);
        } else {
          setSavedAddresses([]);
          setSelectedSavedAddressId("new");
        }
      }
    } catch {
      setSavedAddresses([]);
      setSelectedSavedAddressId("new");
    }
  }, [isOpen, user]);

  // Reset confirmation only after modal closes
  useEffect(() => {
    if (!isOpen) {
      const timer = window.setTimeout(() => {
        setConfirmedOrder(null);
      }, 280);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, submitting, onClose]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );
  const totalQty = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const promoResult = useMemo(() => {
    if (!appliedPromo) return { valid: false, discount: 0, message: "" };
    return computePromoDiscount(appliedPromo, subtotal, totalQty);
  }, [appliedPromo, subtotal, totalQty]);

  const discount = promoResult.valid ? promoResult.discount : 0;
  const standardFee = subtotal >= 2999 ? 0 : 149;
  const shippingFee = deliverySpeed === "express" ? 199 : standardFee;
  const codFee = paymentMethod === "cod" ? 49 : 0;
  const grandTotal = Math.max(0, subtotal - discount + shippingFee + codFee);

  const standardEta = useMemo(() => formatFutureDate(4), []);
  const expressEta = useMemo(() => formatFutureDate(2), []);

  const formattedPhone =
    phoneDigits.length > 5
      ? `${phoneDigits.slice(0, 5)} ${phoneDigits.slice(5)}`
      : phoneDigits;

  const handleApplyPromo = (codeOverride?: string) => {
    const codeToTry = (codeOverride ?? promoInput).trim().toUpperCase();
    const res = computePromoDiscount(codeToTry, subtotal, totalQty);
    if (res.valid) {
      setPromoInput(codeToTry);
      setAppliedPromo(codeToTry);
      setPromoMessage({ type: "ok", text: res.message });
    } else {
      setAppliedPromo(null);
      setPromoMessage({ type: "err", text: res.message });
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoMessage(null);
  };

  const formatCardNumberInput = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(.{4})/g, "$1 ").trim();
  };

  const formatExpiryInput = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    if (digits.length > 2) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handlePlaceOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || submitting) return;

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setFormError("Please enter the recipient's full name.");
      return;
    }
    if (phoneDigits.length !== 10) {
      setFormError("Please enter a valid 10-digit mobile number for delivery.");
      return;
    }

    let resolvedAddress = "";
    const chosenSaved =
      selectedSavedAddressId !== "new"
        ? savedAddresses.find((a) => a.id === selectedSavedAddressId)
        : null;

    if (chosenSaved) {
      resolvedAddress = `${chosenSaved.label}: ${chosenSaved.street}, ${chosenSaved.city}${
        chosenSaved.pinCode ? ` - ${chosenSaved.pinCode}` : ""
      }`;
    } else {
      if (street.trim().length < 5) {
        setFormError("Please enter your street address / house number.");
        return;
      }
      if (city.trim().length < 2) {
        setFormError("Please enter your delivery city.");
        return;
      }
      if (!/^\d{6}$/.test(pinCode.trim())) {
        setFormError("Please enter a valid 6-digit PIN code.");
        return;
      }
      resolvedAddress = `${addressType}: ${street.trim()}${
        landmark.trim() ? `, ${landmark.trim()}` : ""
      }, ${city.trim()}, ${stateName} - ${pinCode.trim()}`;
    }

    let paymentLabel = "Cash on Delivery";
    if (paymentMethod === "upi") {
      if (!upiId.trim().includes("@") || upiId.trim().length < 5) {
        setFormError("Please enter a valid UPI ID (for example, name@okaxis).");
        return;
      }
      paymentLabel = `UPI (${upiApp} · ${upiId.trim()})`;
    } else if (paymentMethod === "card") {
      const cardDigits = cardNumber.replace(/\D/g, "");
      if (cardDigits.length < 16) {
        setFormError("Please enter a valid 16-digit card number.");
        return;
      }
      if (cardHolder.trim().length < 2) {
        setFormError("Please enter the cardholder name.");
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setFormError("Please enter card expiry in MM/YY format.");
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setFormError("Please enter a valid 3 or 4 digit CVV.");
        return;
      }
      paymentLabel = `Card ending •••• ${cardDigits.slice(-4)}`;
    } else {
      paymentLabel = "Cash on Delivery (Pay at Doorstep)";
    }

    setFormError("");
    setSubmitting(true);

    // Optionally save new address into account address book
    if (!chosenSaved && saveAddressForLater) {
      const nextRecord: SavedAddressRecord = {
        id: `addr-${Date.now()}`,
        label: addressType,
        street: `${street.trim()}${landmark.trim() ? `, ${landmark.trim()}` : ""}`,
        city: `${city.trim()}, ${stateName}`,
        pinCode: pinCode.trim(),
        isDefault: savedAddresses.length === 0,
      };
      const updatedList = [...savedAddresses, nextRecord];
      try {
        window.localStorage.setItem(ADDRESSES_KEY, JSON.stringify(updatedList));
      } catch {
        // Ignore quota errors
      }
    }

    const orderRef = `PC-${Math.floor(100000 + Math.random() * 900000)}`;
    const payload: CheckoutOrderPayload = {
      orderRef,
      items: [...cart],
      total: grandTotal,
      subtotal,
      discount,
      shippingFee: shippingFee + codFee,
      paymentMethodLabel: paymentLabel,
      deliveryMethodLabel:
        deliverySpeed === "express" ? "Express Air Delivery" : "Standard Delivery",
      estimatedDelivery: deliverySpeed === "express" ? expressEta : standardEta,
      shippingAddress: resolvedAddress,
      customerName: trimmedName,
      customerPhone: `+91 ${phoneDigits.slice(0, 5)} ${phoneDigits.slice(5)}`,
    };

    window.setTimeout(() => {
      onCompleteOrder(payload);
      setConfirmedOrder(payload);
      setSubmitting(false);
    }, 650);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="overlay-checkout"
          role="dialog"
          aria-modal="true"
          aria-label="PEHNAWA COLLECTIONS Secure Checkout"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: SILKY_EASE }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/72 p-0 backdrop-blur-xs sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.28, ease: SILKY_EASE }}
            className="flex h-full w-full max-w-[1140px] flex-col overflow-hidden bg-[#faf9f6] text-[#111216] shadow-[0_36px_110px_rgba(0,0,0,0.6)] sm:max-h-[92svh] sm:rounded-2xl sm:border sm:border-white/12"
          >
            {/* Top Hero-Matched Obsidian Checkout Header */}
            <div
              className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-5 py-4 text-white sm:px-7"
              style={{
                backgroundColor: "#101116",
                backgroundImage:
                  "radial-gradient(circle at 88% 10%, rgba(240, 95, 22, 0.22) 0%, transparent 55%)",
              }}
            >
              <div className="flex items-center gap-3.5">
                {!confirmedOrder && (
                  <button
                    type="button"
                    onClick={onBackToCart}
                    className="ux-focus inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 text-xs font-medium text-white/85 transition-colors hover:bg-white hover:text-[#111216]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Bag</span>
                  </button>
                )}
                <div>
                  <div className="font-display text-sm tracking-[0.12em] text-white uppercase">
                    PEHNAWA COLLECTIONS
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/60">
                    <Lock className="h-3 w-3 text-[#f05f16]" />
                    <span>Secure Checkout</span>
                    <span aria-hidden="true">·</span>
                    <span>256-Bit Encrypted</span>
                  </div>
                </div>
              </div>

              {/* Clean Text Progress Steps (No pill clutter) */}
              <div className="hidden items-center gap-3 text-xs md:flex">
                <span
                  className={
                    confirmedOrder
                      ? "text-white/50"
                      : "font-semibold text-white"
                  }
                >
                  01. Delivery
                </span>
                <span aria-hidden="true" className="text-white/25">
                  /
                </span>
                <span
                  className={
                    confirmedOrder
                      ? "text-white/50"
                      : "font-semibold text-white"
                  }
                >
                  02. Payment
                </span>
                <span aria-hidden="true" className="text-white/25">
                  /
                </span>
                <span
                  className={
                    confirmedOrder
                      ? "font-semibold text-[#ff8e4f]"
                      : "text-white/45"
                  }
                >
                  03. Confirmation
                </span>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                transition={TACTILE_SPRING}
                onClick={onClose}
                disabled={submitting}
                aria-label="Close checkout"
                className="ux-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white transition-colors hover:bg-white hover:text-[#111216] disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>

            {/* Scrollable Body */}
            <div className="ux-scroll flex-1 overflow-y-auto">
              {confirmedOrder ? (
                /* ======================================================== */
                /* ORDER CONFIRMATION RECEIPT SCREEN                        */
                /* ======================================================== */
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: SILKY_EASE }}
                  className="mx-auto max-w-[740px] px-5 py-8 sm:px-8 sm:py-10"
                >
                  <div className="flex flex-col items-center text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600/12 text-emerald-700">
                      <CheckCircle2 className="h-8 w-8" />
                    </div>
                    <div className="mt-4 text-xs font-semibold tracking-[0.14em] text-emerald-700 uppercase">
                      Order Confirmed · #{confirmedOrder.orderRef}
                    </div>
                    <h2 className="font-display mt-1.5 text-2xl font-normal text-[#111216] sm:text-3xl">
                      Thank you, {confirmedOrder.customerName}
                    </h2>
                    <p className="mt-2 max-w-md text-xs leading-relaxed text-[#585b63] sm:text-sm">
                      Your order has been reserved at PEHNAWA COLLECTIONS
                      (Gondli Pokhar, Near Baba Palace Hotel, Ranchi, Jharkhand
                      - 835103 · Prop. Sameer Kisku). Dispatch updates will be
                      sent to{" "}
                      <span className="tabular-nums font-semibold text-[#111216]">
                        {confirmedOrder.customerPhone}
                      </span>
                      .
                    </p>
                  </div>

                  {/* Delivery & Payment Summary Grid */}
                  <div className="mt-7 grid grid-cols-1 gap-4 rounded-2xl border border-black/10 bg-white p-5 sm:grid-cols-3">
                    <div>
                      <div className="text-[11px] font-semibold tracking-[0.1em] text-[#6d7079] uppercase">
                        Estimated Delivery
                      </div>
                      <div className="mt-1 text-sm font-bold text-[#111216]">
                        {confirmedOrder.estimatedDelivery}
                      </div>
                      <div className="mt-0.5 text-xs text-[#6d7079]">
                        {confirmedOrder.deliveryMethodLabel}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold tracking-[0.1em] text-[#6d7079] uppercase">
                        Shipping Address
                      </div>
                      <div className="mt-1 text-xs leading-relaxed font-medium text-[#111216]">
                        {confirmedOrder.shippingAddress}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold tracking-[0.1em] text-[#6d7079] uppercase">
                        Payment
                      </div>
                      <div className="mt-1 text-xs font-semibold text-[#111216]">
                        {confirmedOrder.paymentMethodLabel}
                      </div>
                      <div className="tabular-nums mt-0.5 text-xs font-bold text-[#f05f16]">
                        Total: {formatInr(confirmedOrder.total)}
                      </div>
                    </div>
                  </div>

                  {/* Itemized Receipt */}
                  <div className="mt-5 overflow-hidden rounded-2xl border border-black/10 bg-white">
                    <div className="border-b border-black/[0.06] bg-[#f4f2ed] px-5 py-3 text-xs font-semibold text-[#111216]">
                      Items Ordered ({confirmedOrder.items.reduce((s, i) => s + i.qty, 0)})
                    </div>
                    <div className="divide-y divide-black/[0.06] px-5">
                      {confirmedOrder.items.map((item) => {
                        const previewImg =
                          item.imageUrl || thumbnails[item.colorwayId];
                        return (
                          <div
                            key={item.key}
                            className="flex items-center justify-between gap-4 py-3.5"
                          >
                            <div className="flex min-w-0 items-center gap-3.5">
                              <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#efede8]">
                                {previewImg ? (
                                  <SmoothImage
                                    src={previewImg}
                                    alt={item.shortTitle}
                                    className="object-cover"
                                  />
                                ) : (
                                  <span
                                    className="block h-full w-full"
                                    style={{ backgroundColor: item.swatchHex }}
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-[#111216]">
                                  {item.shortTitle}
                                </div>
                                <div className="text-xs text-[#6d7079]">
                                  {item.name} · Size {item.size} · Qty {item.qty}
                                </div>
                              </div>
                            </div>
                            <span className="tabular-nums shrink-0 text-sm font-bold text-[#111216]">
                              {formatInr(item.price * item.qty)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.015 }}
                      whileTap={{ scale: 0.96 }}
                      transition={TACTILE_SPRING}
                      onClick={() => {
                        onClose();
                        onViewOrders();
                      }}
                      className="ux-focus inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#f05f16] px-7 text-xs font-semibold text-white transition-colors hover:bg-[#ff7226]"
                    >
                      <span>View in My Orders</span>
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={onClose}
                      className="ux-focus inline-flex h-11 cursor-pointer items-center rounded-full border border-black/15 bg-white px-7 text-xs font-semibold text-[#111216] transition-colors hover:border-[#111216]"
                    >
                      Continue Shopping
                    </motion.button>
                  </div>
                </motion.div>
              ) : (
                /* ======================================================== */
                /* 2-COLUMN STRUCTURED CHECKOUT FORM + STICKY ORDER SUMMARY */
                /* ======================================================== */
                <form
                  onSubmit={handlePlaceOrderSubmit}
                  className="grid grid-cols-1 lg:grid-cols-[1.28fr_0.92fr]"
                >
                  {/* LEFT COLUMN: Contact, Address, Delivery, Payment */}
                  <div className="space-y-8 p-5 sm:p-7 lg:border-r lg:border-black/10">
                    {/* SECTION 1: Contact & Delivery Address */}
                    <section>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-normal text-[#111216]">
                          01. Delivery Details
                        </h3>
                        <span className="text-xs text-[#6d7079]">
                          All fields with * required
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-xs font-medium text-[#585b63]">
                            Full Name *
                          </span>
                          <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Aarav Sharma"
                            autoComplete="name"
                            className="ux-focus mt-1.5 h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                          />
                        </label>

                        <label className="block">
                          <span className="text-xs font-medium text-[#585b63]">
                            Mobile Number *
                          </span>
                          <div className="mt-1.5 flex h-11 items-center overflow-hidden rounded-xl border border-black/14 bg-white focus-within:border-[#111216]">
                            <span className="tabular-nums flex h-full shrink-0 items-center border-r border-black/10 px-3 text-xs font-semibold text-[#111216]">
                              +91
                            </span>
                            <input
                              type="tel"
                              inputMode="numeric"
                              value={formattedPhone}
                              onChange={(e) =>
                                setPhoneDigits(
                                  e.target.value.replace(/\D/g, "").slice(0, 10)
                                )
                              }
                              placeholder="98201 44210"
                              autoComplete="tel-national"
                              className="tabular-nums h-full w-full bg-transparent px-3 text-sm text-[#111216] outline-none placeholder:text-[#9b9ea8]"
                            />
                          </div>
                        </label>

                        <label className="block sm:col-span-2">
                          <span className="text-xs font-medium text-[#585b63]">
                            Email for Order Invoice (Optional)
                          </span>
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            autoComplete="email"
                            className="ux-focus mt-1.5 h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                          />
                        </label>
                      </div>

                      {/* Saved Address Picker (if any exist) */}
                      {savedAddresses.length > 0 && (
                        <div className="mt-5 space-y-2.5">
                          <div className="text-xs font-semibold text-[#111216]">
                            Saved Addresses
                          </div>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {savedAddresses.map((addr) => {
                              const active = selectedSavedAddressId === addr.id;
                              return (
                                <button
                                  key={addr.id}
                                  type="button"
                                  onClick={() =>
                                    setSelectedSavedAddressId(addr.id)
                                  }
                                  className={`ux-focus cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                                    active
                                      ? "border-[#111216] bg-white ring-1 ring-[#111216]"
                                      : "border-black/10 bg-white/70 hover:border-black/30"
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold tracking-[0.1em] text-[#f05f16] uppercase">
                                      {addr.label}
                                    </span>
                                    {active && (
                                      <Check className="h-3.5 w-3.5 text-[#111216]" />
                                    )}
                                  </div>
                                  <p className="mt-1 text-xs leading-relaxed text-[#3a3d45]">
                                    {addr.street}, {addr.city}
                                    {addr.pinCode ? ` - ${addr.pinCode}` : ""}
                                  </p>
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => setSelectedSavedAddressId("new")}
                              className={`ux-focus flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed p-3.5 text-xs font-semibold transition-colors ${
                                selectedSavedAddressId === "new"
                                  ? "border-[#111216] bg-white text-[#111216]"
                                  : "border-black/20 text-[#585b63] hover:border-black/45"
                              }`}
                            >
                              <MapPin className="h-3.5 w-3.5" />
                              <span>Use a New Address</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* New Address Form */}
                      {selectedSavedAddressId === "new" && (
                        <div className="mt-4 space-y-3.5">
                          <label className="block">
                            <span className="text-xs font-medium text-[#585b63]">
                              House / Flat No., Building &amp; Street *
                            </span>
                            <input
                              type="text"
                              value={street}
                              onChange={(e) => setStreet(e.target.value)}
                              placeholder="Flat 402, Crest Residency, Linking Road"
                              autoComplete="street-address"
                              className="ux-focus mt-1.5 h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                            />
                          </label>

                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            <label className="block">
                              <span className="text-xs font-medium text-[#585b63]">
                                Locality / Landmark (Optional)
                              </span>
                              <input
                                type="text"
                                value={landmark}
                                onChange={(e) => setLandmark(e.target.value)}
                                placeholder="Near Baba Palace Hotel"
                                className="ux-focus mt-1.5 h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                              />
                            </label>

                            <label className="block">
                              <span className="text-xs font-medium text-[#585b63]">
                                City *
                              </span>
                              <input
                                type="text"
                                value={city}
                                onChange={(e) => setCity(e.target.value)}
                                placeholder="Ranchi"
                                autoComplete="address-level2"
                                className="ux-focus mt-1.5 h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                              />
                            </label>
                          </div>

                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                            <label className="block sm:col-span-2">
                              <span className="text-xs font-medium text-[#585b63]">
                                State *
                              </span>
                              <select
                                value={stateName}
                                onChange={(e) => setStateName(e.target.value)}
                                className="ux-focus mt-1.5 h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                              >
                                {INDIAN_STATES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="block">
                              <span className="text-xs font-medium text-[#585b63]">
                                PIN Code *
                              </span>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={pinCode}
                                onChange={(e) =>
                                  setPinCode(
                                    e.target.value.replace(/\D/g, "").slice(0, 6)
                                  )
                                }
                                placeholder="835103"
                                autoComplete="postal-code"
                                className="tabular-nums ux-focus mt-1.5 h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                              />
                            </label>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-[#6d7079]">
                                Address Type:
                              </span>
                              {(["Home", "Work"] as const).map((type) => (
                                <button
                                  key={type}
                                  type="button"
                                  onClick={() => setAddressType(type)}
                                  className={`ux-focus cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                                    addressType === type
                                      ? "border-[#111216] bg-[#111216] text-white"
                                      : "border-black/12 bg-white text-[#585b63] hover:border-black/35"
                                  }`}
                                >
                                  {type}
                                </button>
                              ))}
                            </div>

                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#585b63]">
                              <input
                                type="checkbox"
                                checked={saveAddressForLater}
                                onChange={(e) =>
                                  setSaveAddressForLater(e.target.checked)
                                }
                                className="h-4 w-4 accent-[#111216]"
                              />
                              <span>Save address to account</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </section>

                    {/* SECTION 2: Delivery Speed */}
                    <section className="border-t border-black/10 pt-7">
                      <h3 className="font-display text-lg font-normal text-[#111216]">
                        02. Delivery Option
                      </h3>
                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setDeliverySpeed("standard")}
                          className={`ux-focus flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
                            deliverySpeed === "standard"
                              ? "border-[#111216] bg-white ring-1 ring-[#111216]"
                              : "border-black/12 bg-white/70 hover:border-black/35"
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#111216]">
                              <Truck className="h-4 w-4 text-[#585b63]" />
                              <span>Standard Delivery</span>
                            </div>
                            <div className="mt-1 text-xs text-[#6d7079]">
                              Est. {standardEta} · 3–5 business days
                            </div>
                          </div>
                          <span
                            className={`tabular-nums shrink-0 text-xs font-bold ${
                              standardFee === 0
                                ? "text-emerald-700"
                                : "text-[#111216]"
                            }`}
                          >
                            {standardFee === 0 ? "FREE" : formatInr(standardFee)}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeliverySpeed("express")}
                          className={`ux-focus flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
                            deliverySpeed === "express"
                              ? "border-[#111216] bg-white ring-1 ring-[#111216]"
                              : "border-black/12 bg-white/70 hover:border-black/35"
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#111216]">
                              <Truck className="h-4 w-4 text-[#f05f16]" />
                              <span>Express Air</span>
                            </div>
                            <div className="mt-1 text-xs text-[#6d7079]">
                              Est. {expressEta} · 1–2 business days
                            </div>
                          </div>
                          <span className="tabular-nums shrink-0 text-xs font-bold text-[#111216]">
                            {formatInr(199)}
                          </span>
                        </button>
                      </div>
                    </section>

                    {/* SECTION 3: Payment Method */}
                    <section className="border-t border-black/10 pt-7">
                      <h3 className="font-display text-lg font-normal text-[#111216]">
                        03. Payment Method
                      </h3>

                      <div className="mt-4 space-y-3">
                        {/* Option A: UPI */}
                        <div
                          className={`overflow-hidden rounded-xl border transition-colors ${
                            paymentMethod === "upi"
                              ? "border-[#111216] bg-white ring-1 ring-[#111216]"
                              : "border-black/12 bg-white/70"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setPaymentMethod("upi")}
                            className="ux-focus flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left"
                          >
                            <div className="flex items-center gap-3">
                              <Smartphone className="h-4 w-4 text-[#f05f16]" />
                              <div>
                                <div className="text-sm font-semibold text-[#111216]">
                                  UPI Instant Pay
                                </div>
                                <div className="text-xs text-[#6d7079]">
                                  Google Pay, PhonePe, Paytm &amp; BHIM
                                </div>
                              </div>
                            </div>
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                                paymentMethod === "upi"
                                  ? "border-[#111216] bg-[#111216]"
                                  : "border-black/25"
                              }`}
                            >
                              {paymentMethod === "upi" && (
                                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              )}
                            </span>
                          </button>

                          {paymentMethod === "upi" && (
                            <div className="border-t border-black/[0.08] bg-[#faf9f6] px-4 py-4">
                              <div className="flex flex-wrap gap-2">
                                {(["GPay", "PhonePe", "Paytm"] as const).map(
                                  (app) => (
                                    <button
                                      key={app}
                                      type="button"
                                      onClick={() => setUpiApp(app)}
                                      className={`ux-focus cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                        upiApp === app
                                          ? "border-[#111216] bg-[#111216] text-white"
                                          : "border-black/12 bg-white text-[#585b63] hover:border-black/35"
                                      }`}
                                    >
                                      {app}
                                    </button>
                                  )
                                )}
                              </div>
                              <input
                                type="text"
                                value={upiId}
                                onChange={(e) => setUpiId(e.target.value)}
                                placeholder="yourname@okaxis"
                                className="ux-focus mt-3 h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                              />
                            </div>
                          )}
                        </div>

                        {/* Option B: Credit / Debit Card */}
                        <div
                          className={`overflow-hidden rounded-xl border transition-colors ${
                            paymentMethod === "card"
                              ? "border-[#111216] bg-white ring-1 ring-[#111216]"
                              : "border-black/12 bg-white/70"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setPaymentMethod("card")}
                            className="ux-focus flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left"
                          >
                            <div className="flex items-center gap-3">
                              <CreditCard className="h-4 w-4 text-[#111216]" />
                              <div>
                                <div className="text-sm font-semibold text-[#111216]">
                                  Credit or Debit Card
                                </div>
                                <div className="text-xs text-[#6d7079]">
                                  Visa, Mastercard, RuPay &amp; Amex
                                </div>
                              </div>
                            </div>
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                                paymentMethod === "card"
                                  ? "border-[#111216] bg-[#111216]"
                                  : "border-black/25"
                              }`}
                            >
                              {paymentMethod === "card" && (
                                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              )}
                            </span>
                          </button>

                          {paymentMethod === "card" && (
                            <div className="space-y-3 border-t border-black/[0.08] bg-[#faf9f6] px-4 py-4">
                              <input
                                type="text"
                                inputMode="numeric"
                                value={cardNumber}
                                onChange={(e) =>
                                  setCardNumber(
                                    formatCardNumberInput(e.target.value)
                                  )
                                }
                                placeholder="4532 8910 2234 5678"
                                autoComplete="cc-number"
                                className="tabular-nums ux-focus h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                              />
                              <input
                                type="text"
                                value={cardHolder}
                                onChange={(e) => setCardHolder(e.target.value)}
                                placeholder="Name on Card"
                                autoComplete="cc-name"
                                className="ux-focus h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                              />
                              <div className="grid grid-cols-2 gap-3">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  value={cardExpiry}
                                  onChange={(e) =>
                                    setCardExpiry(
                                      formatExpiryInput(e.target.value)
                                    )
                                  }
                                  placeholder="MM/YY"
                                  autoComplete="cc-exp"
                                  className="tabular-nums ux-focus h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                                />
                                <input
                                  type="password"
                                  inputMode="numeric"
                                  maxLength={4}
                                  value={cardCvv}
                                  onChange={(e) =>
                                    setCardCvv(
                                      e.target.value
                                        .replace(/\D/g, "")
                                        .slice(0, 4)
                                    )
                                  }
                                  placeholder="CVV"
                                  autoComplete="cc-csc"
                                  className="tabular-nums ux-focus h-11 w-full rounded-xl border border-black/14 bg-white px-3.5 text-sm text-[#111216] focus:border-[#111216]"
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Option C: Cash on Delivery */}
                        <div
                          className={`overflow-hidden rounded-xl border transition-colors ${
                            paymentMethod === "cod"
                              ? "border-[#111216] bg-white ring-1 ring-[#111216]"
                              : "border-black/12 bg-white/70"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setPaymentMethod("cod")}
                            className="ux-focus flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left"
                          >
                            <div className="flex items-center gap-3">
                              <Banknote className="h-4 w-4 text-emerald-700" />
                              <div>
                                <div className="text-sm font-semibold text-[#111216]">
                                  Cash on Delivery
                                </div>
                                <div className="text-xs text-[#6d7079]">
                                  Pay with cash or UPI QR on delivery (+₹49 handling)
                                </div>
                              </div>
                            </div>
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                                paymentMethod === "cod"
                                  ? "border-[#111216] bg-[#111216]"
                                  : "border-black/25"
                              }`}
                            >
                              {paymentMethod === "cod" && (
                                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              )}
                            </span>
                          </button>
                        </div>
                      </div>
                    </section>
                  </div>

                  {/* RIGHT COLUMN: Sticky Order Summary + Promo Code + Place Order */}
                  <aside className="flex flex-col justify-between bg-[#f4f2ed] p-5 sm:p-7">
                    <div className="space-y-6">
                      <div className="flex items-baseline justify-between">
                        <h3 className="font-display text-lg font-normal text-[#111216]">
                          Order Summary
                        </h3>
                        <span className="tabular-nums text-xs font-medium text-[#6d7079]">
                          {totalQty} {totalQty === 1 ? "item" : "items"}
                        </span>
                      </div>

                      {/* Itemized Bag List */}
                      <div className="ux-scroll max-h-[240px] divide-y divide-black/[0.07] overflow-y-auto pr-1">
                        {cart.map((item) => {
                          const previewImg =
                            item.imageUrl || thumbnails[item.colorwayId];
                          return (
                            <div
                              key={item.key}
                              className="flex items-center justify-between gap-3 py-3 first:pt-0"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg border border-black/[0.06] bg-[#efede8]">
                                  {previewImg ? (
                                    <SmoothImage
                                      src={previewImg}
                                      alt={item.shortTitle}
                                      className="object-cover"
                                    />
                                  ) : (
                                    <span
                                      className="block h-full w-full"
                                      style={{ backgroundColor: item.swatchHex }}
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-semibold text-[#111216]">
                                    {item.shortTitle}
                                  </div>
                                  <div className="mt-0.5 text-[11px] text-[#6d7079]">
                                    {item.name} · Size {item.size} · Qty{" "}
                                    {item.qty}
                                  </div>
                                </div>
                              </div>
                              <span className="tabular-nums shrink-0 text-xs font-bold text-[#111216]">
                                {formatInr(item.price * item.qty)}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Promo / Coupon Code Box */}
                      <div className="border-t border-black/10 pt-5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111216]">
                          <Tag className="h-3.5 w-3.5 text-[#f05f16]" />
                          <span>Promo Code</span>
                        </div>
                        <div className="mt-2.5 flex gap-2">
                          <input
                            type="text"
                            value={promoInput}
                            onChange={(e) =>
                              setPromoInput(e.target.value.toUpperCase())
                            }
                            placeholder="Enter code (e.g. PEHNAWA15)"
                            className="ux-focus h-10 flex-1 rounded-xl border border-black/14 bg-white px-3 font-mono text-xs font-semibold tracking-[0.06em] text-[#111216] uppercase placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:normal-case"
                          />
                          {appliedPromo ? (
                            <button
                              type="button"
                              onClick={handleRemovePromo}
                              className="ux-focus h-10 cursor-pointer rounded-xl border border-black/15 bg-white px-3.5 text-xs font-semibold text-[#111216] hover:border-[#111216]"
                            >
                              Remove
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleApplyPromo()}
                              className="ux-focus h-10 cursor-pointer rounded-xl bg-[#111216] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#f05f16]"
                            >
                              Apply
                            </button>
                          )}
                        </div>

                        {promoMessage && (
                          <p
                            className={`mt-2 text-xs font-medium ${
                              promoMessage.type === "ok"
                                ? "text-emerald-700"
                                : "text-[#d9480f]"
                            }`}
                          >
                            {promoMessage.text}
                          </p>
                        )}

                        {!appliedPromo && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {QUICK_PROMOS.map((p) => (
                              <button
                                key={p.code}
                                type="button"
                                onClick={() => handleApplyPromo(p.code)}
                                title={p.hint}
                                className="ux-focus cursor-pointer rounded-md border border-dashed border-black/20 bg-white/80 px-2 py-1 font-mono text-[10.5px] font-semibold text-[#111216] transition-colors hover:border-[#f05f16] hover:text-[#f05f16]"
                              >
                                {p.code}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Price Breakdown */}
                      <div className="space-y-2.5 border-t border-black/10 pt-5 text-xs">
                        <div className="flex items-center justify-between text-[#585b63]">
                          <span>Subtotal</span>
                          <span className="tabular-nums font-semibold text-[#111216]">
                            {formatInr(subtotal)}
                          </span>
                        </div>
                        {discount > 0 && (
                          <div className="flex items-center justify-between text-emerald-700">
                            <span>Coupon ({appliedPromo})</span>
                            <span className="tabular-nums font-semibold">
                              −{formatInr(discount)}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[#585b63]">
                          <span>
                            {deliverySpeed === "express"
                              ? "Express Air Shipping"
                              : "Standard Shipping"}
                          </span>
                          <span
                            className={`tabular-nums font-semibold ${
                              shippingFee === 0
                                ? "text-emerald-700"
                                : "text-[#111216]"
                            }`}
                          >
                            {shippingFee === 0
                              ? "FREE"
                              : formatInr(shippingFee)}
                          </span>
                        </div>
                        {codFee > 0 && (
                          <div className="flex items-center justify-between text-[#585b63]">
                            <span>COD Convenience Fee</span>
                            <span className="tabular-nums font-semibold text-[#111216]">
                              {formatInr(codFee)}
                            </span>
                          </div>
                        )}

                        <div className="flex items-baseline justify-between border-t border-black/10 pt-3.5">
                          <div>
                            <div className="text-sm font-bold text-[#111216]">
                              Total Payable
                            </div>
                            <div className="text-[11px] text-[#6d7079]">
                              Inclusive of all GST taxes
                            </div>
                          </div>
                          <span className="tabular-nums text-xl font-bold text-[#111216]">
                            {formatInr(grandTotal)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Error + Submit CTA + Trust Guarantees */}
                    <div className="mt-6 space-y-3.5">
                      {formError && (
                        <p
                          role="alert"
                          className="rounded-xl border border-[#f05f16]/30 bg-[#fff3ec] px-3.5 py-2.5 text-xs font-medium text-[#c2410c]"
                        >
                          {formError}
                        </p>
                      )}

                      <motion.button
                        type="submit"
                        disabled={submitting || cart.length === 0}
                        whileHover={{ scale: submitting ? 1 : 1.01 }}
                        whileTap={{ scale: submitting ? 1 : 0.98 }}
                        transition={TACTILE_SPRING}
                        className="ux-focus flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#f05f16] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#ff7226] disabled:cursor-not-allowed disabled:opacity-65"
                      >
                        {submitting ? (
                          <span>Confirming Order...</span>
                        ) : (
                          <>
                            <Lock className="h-4 w-4" />
                            <span className="tabular-nums">
                              Place Order · {formatInr(grandTotal)}
                            </span>
                          </>
                        )}
                      </motion.button>

                      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-[#6d7079]">
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#111216]" />
                          100% Authentic Brands
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <RotateCcw className="h-3.5 w-3.5 text-[#111216]" />
                          14-Day Easy Returns
                        </span>
                      </div>
                    </div>
                  </aside>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
