import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CreditCard,
  Crown,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { CrownBadge } from './CrownBadge.tsx';
import { CustomSelect } from './CustomSelect.tsx';

const PAYMENT_METHODS = [
  { id: 'card', label: 'Credit Card', hint: 'Visa, MC, Amex, Discover' },
  { id: 'apple_pay', label: 'Apple Pay', hint: 'Fast 1-touch checkout' },
  { id: 'google_pay', label: 'Google Pay', hint: 'Google Wallet' },
  { id: 'paypal', label: 'PayPal', hint: 'PayPal balance & credit' },
  { id: 'link', label: 'Link', hint: '1-click checkout by Stripe' },
  { id: 'cash_app', label: 'Cash App Pay', hint: 'Cash App $Cashtag' },
];

export const CHECKOUT_REASON_LABELS: Record<string, string> = Object.freeze({
  'sidebar-footer': 'Unlock unlimited moods, 1,000 AI credits, 50 colors, and full exports.',
  'pro-export': 'Unlock SCSS, Tailwind v4 @theme, W3C Design Tokens JSON, and full bundle exports with Prizm Pro.',
  'storage-limit': 'Storage quota reached. Upgrade to Prizm Pro for 15 palettes and 50 saved colors.',
  'batch-export': 'Unlock batch library exports (.txt, SCSS, Tailwind, W3C JSON) with Prizm Pro.',
  'profile-billing': 'Upgrade your account to Prizm Pro for full creator instruments and higher limits.',
  'ai-quota': 'Daily AI credit quota reached. Upgrade to Prizm Pro for 1,000 credits per day.',
  'ai-mood-quota': 'Daily mood synth limit reached. Upgrade to Prizm Pro for unlimited mood syntheses.',
  'image-export': 'Unlock high-resolution lossless palette and gradient image exports with Prizm Pro.',
});

export function PremiumCheckoutModal() {
  const {
    checkoutModal,
    closeCheckoutModal,
    user,
    requireAuth,
    refreshSession,
    showToast,
    savedPaymentMethods,
  } = usePrizm();

  const [selectedPlan, setSelectedPlan] = useState<'premium_monthly' | 'premium_lifetime'>('premium_monthly');
  const [selectedMethod, setSelectedMethod] = useState<string>('card');
  const [savedCardId, setSavedCardId] = useState<string>('new');
  const [cardNumber, setCardNumber] = useState<string>('');
  const [cardholderName, setCardholderName] = useState<string>('');
  const [expDate, setExpDate] = useState<string>('');
  const [cvc, setCvc] = useState<string>('');
  const [saveCard, setSaveCard] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const resetForm = () => {
    setCardNumber('');
    setCardholderName('');
    setExpDate('');
    setCvc('');
    setSaveCard(false);
    setError('');
  };

  const handleClose = () => {
    resetForm();
    closeCheckoutModal();
  };

  // Close on Escape
  useEffect(() => {
    if (!checkoutModal?.open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [checkoutModal?.open]);

  if (!checkoutModal?.open) return null;

  // Filter saved payment methods strictly to card type with last4 present
  const validSavedCards = (savedPaymentMethods || []).filter(
    (m) => (m.methodType === 'card' || m.type === 'card') && Boolean(m.last4)
  );

  const savedCardOptions = [
    { value: 'new', label: 'Use a new card or payment method' },
    ...validSavedCards.map((m) => ({
      value: m.id,
      label: m.label || `${m.brand || 'Card'} ending in ${m.last4}`,
    })),
  ];

  const handleSignInRedirect = () => {
    handleClose();
    requireAuth('Sign in or create a Prizm account to unlock Pro features.');
  };

  const handleCheckoutSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      handleSignInRedirect();
      return;
    }

    setError('');

    let cardPayload: any = null;
    if (selectedMethod === 'card') {
      if (savedCardId !== 'new') {
        const matched = validSavedCards.find((m) => m.id === savedCardId);
        cardPayload = {
          last4: matched?.last4 || '4242',
          brand: matched?.brand || 'Card',
          expMonth: matched?.expMonth || null,
          expYear: matched?.expYear || null,
        };
      } else {
        const cleanDigits = cardNumber.replace(/\D/g, '');
        if (cleanDigits.length < 13) {
          setError('Please enter a valid card number (at least 13 digits).');
          return;
        }

        const last4 = cleanDigits.slice(-4);
        let brand = 'Visa';
        if (/^5[1-5]/.test(cleanDigits)) brand = 'Mastercard';
        else if (/^3[47]/.test(cleanDigits)) brand = 'Amex';
        else if (/^6(?:011|5)/.test(cleanDigits)) brand = 'Discover';

        const [expMonthRaw, expYearRaw] = expDate.split('/');
        const expMonth = expMonthRaw ? expMonthRaw.trim().padStart(2, '0') : null;
        const expYear = expYearRaw ? `20${expYearRaw.trim().slice(-2)}` : null;

        cardPayload = {
          last4,
          brand,
          expMonth,
          expYear,
        };
      }
    }

    setLoading(true);

    try {
      const res = await apiClient.checkoutBilling({
        planId: selectedPlan,
        methodType: selectedMethod,
        saveCard: selectedMethod === 'card' && savedCardId === 'new' ? saveCard : false,
        card: cardPayload,
      });

      if (!res.ok) {
        setError(res.data?.error || 'Sandbox checkout could not be completed.');
        return;
      }

      await refreshSession();
      showToast(
        selectedPlan === 'premium_lifetime'
          ? 'Unlocked Lifetime Pro access!'
          : 'Upgraded to Prizm Pro Monthly ($4.00 first month)!',
        'success'
      );
      handleClose();
    } catch {
      setError('An unexpected error occurred during checkout.');
    } finally {
      setLoading(false);
    }
  };

  const reasonDisplay =
    (checkoutModal?.reason && CHECKOUT_REASON_LABELS[checkoutModal.reason]) ||
    checkoutModal?.reason ||
    'Unlock unlimited moods, 1,000 AI credits, 50 colors, and full exports.';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={handleClose}
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm prizm-modal-enter prizm-ui-noselect"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-5 sm:p-6"
        style={{ overscrollBehavior: 'contain' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[var(--crown-gold-soft)] text-[var(--crown-gold)] shrink-0">
              <Crown size={22} fill="currentColor" fillOpacity={0.2} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="checkout-modal-title" className="text-lg font-bold text-[var(--text)]">
                  Upgrade to Prizm Pro
                </h2>
                <CrownBadge label="Pro" />
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {reasonDisplay}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            aria-label="Close checkout modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sandbox Notice Banner */}
        <div className="mt-4 p-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center gap-2.5 text-xs text-[var(--text)]">
          <ShieldCheck size={18} className="shrink-0 text-[var(--accent)]" />
          <div className="leading-tight">
            <span className="font-semibold text-[var(--accent)]">Sandbox Checkout:</span> Zero real charges. Test using any simulated card details. Full PAN/CVV is never stored.
          </div>
        </div>

        {/* Signed Out State Banner */}
        {!user && (
          <div className="mt-4 p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-center space-y-2">
            <AlertCircle size={24} className="mx-auto text-[var(--crown-gold)]" />
            <div className="text-sm font-semibold text-[var(--text)]">Account required for upgrade</div>
            <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto">
              Please sign in or create a free Prizm account so your Pro subscription and saved assets can be attached to your profile.
            </p>
            <button
              type="button"
              onClick={handleSignInRedirect}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold hover:opacity-95 cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Lock size={14} />
              Sign in to complete upgrade
            </button>
          </div>
        )}

        {/* Plan Tier Selector */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSelectedPlan('premium_monthly')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              selectedPlan === 'premium_monthly'
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm'
                : 'border-[var(--border)] bg-[var(--panel)] hover:border-[var(--text-secondary)]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text)]">Monthly</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--accent)] text-[var(--accent-contrast)]">
                20% OFF
              </span>
            </div>
            <div className="mt-2 text-base font-extrabold text-[var(--text)]">
              $4.00 <span className="text-xs font-normal text-[var(--text-secondary)]">first month</span>
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              then $5.00/month · cancel anytime
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedPlan('premium_lifetime')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              selectedPlan === 'premium_lifetime'
                ? 'border-[var(--crown-gold)] bg-[var(--crown-gold-soft)] shadow-sm'
                : 'border-[var(--border)] bg-[var(--panel)] hover:border-[var(--text-secondary)]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text)]">Lifetime</span>
              <Sparkles size={14} className="text-[var(--crown-gold)]" />
            </div>
            <div className="mt-2 text-base font-extrabold text-[var(--text)]">
              $40.00 <span className="text-xs font-normal text-[var(--text-secondary)]">one-time</span>
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              pay once · keep Pro forever
            </div>
          </button>
        </div>

        {/* Pro Benefits Checklist */}
        <div className="mt-4 p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
          <div className="text-xs font-semibold text-[var(--text)] mb-2 flex items-center gap-1.5">
            <Sparkles size={13} className="text-[var(--crown-gold)]" />
            Pro Plan Entitlements Included:
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-[var(--text-secondary)]">
            <div className="flex items-center gap-1.5">
              <Check size={13} className="shrink-0 text-[var(--accent)]" />
              <span>50 saved colors</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check size={13} className="shrink-0 text-[var(--accent)]" />
              <span>15 saved palettes</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check size={13} className="shrink-0 text-[var(--accent)]" />
              <span>1,000 daily AI credits</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check size={13} className="shrink-0 text-[var(--accent)]" />
              <span>Unlimited mood palettes</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check size={13} className="shrink-0 text-[var(--accent)]" />
              <span>SCSS, Tailwind & JSON export</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check size={13} className="shrink-0 text-[var(--crown-gold)]" />
              <span>Gold Pro Crown badge</span>
            </div>
          </div>
        </div>

        {/* Payment Method Selector */}
        <form onSubmit={handleCheckoutSubmit} className="mt-4 space-y-4">
          <div>
            <div className="text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Choose Payment Method
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((m) => {
                const active = selectedMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMethod(m.id)}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-[var(--panel)] hover:border-[var(--text-secondary)]'
                    }`}
                  >
                    <span className="text-xs font-semibold text-[var(--text)] truncate">{m.label}</span>
                    <span className="text-[10px] text-[var(--text-secondary)] truncate">{m.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card Details Mode */}
          {selectedMethod === 'card' && (
            <div className="space-y-3 p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
              {validSavedCards.length > 0 && (
                <CustomSelect
                  label="Saved Card or New"
                  value={savedCardId}
                  options={savedCardOptions}
                  onChange={(v) => setSavedCardId(v)}
                />
              )}

              {savedCardId === 'new' && (
                <>
                  <div>
                    <label htmlFor="card-number-input" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      Card Number
                    </label>
                    <div className="relative">
                      <input
                        id="card-number-input"
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4242 •••• •••• 4242"
                        maxLength={19}
                        className="w-full px-3.5 py-2 pl-9 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] select-text"
                      />
                      <CreditCard size={15} className="absolute left-3 top-2.5 text-[var(--text-secondary)]" />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="cardholder-name-input" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      Cardholder Name
                    </label>
                    <input
                      id="cardholder-name-input"
                      type="text"
                      value={cardholderName}
                      onChange={(e) => setCardholderName(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] select-text"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="card-exp-input" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                        Expires (MM/YY)
                      </label>
                      <input
                        id="card-exp-input"
                        type="text"
                        value={expDate}
                        onChange={(e) => setExpDate(e.target.value)}
                        placeholder="12/28"
                        maxLength={5}
                        className="w-full px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] select-text"
                      />
                    </div>
                    <div>
                      <label htmlFor="card-cvc-input" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                        CVC / CVV
                      </label>
                      <input
                        id="card-cvc-input"
                        type="text"
                        value={cvc}
                        onChange={(e) => setCvc(e.target.value)}
                        placeholder="123"
                        maxLength={4}
                        className="w-full px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] select-text"
                      />
                    </div>
                  </div>

                  {/* Explicit Save Card Choice */}
                  <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
                    <div className="text-xs font-medium text-[var(--text-secondary)]">
                      Card Storage Choice
                    </div>
                    <label className="flex items-center gap-2 text-xs text-[var(--text)] cursor-pointer">
                      <input
                        type="radio"
                        name="saveCardOption"
                        checked={!saveCard}
                        onChange={() => setSaveCard(false)}
                        className="accent-[var(--accent)] cursor-pointer"
                      />
                      <span>One-time purchase (do not save card)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-[var(--text)] cursor-pointer">
                      <input
                        type="radio"
                        name="saveCardOption"
                        checked={saveCard}
                        onChange={() => setSaveCard(true)}
                        className="accent-[var(--accent)] cursor-pointer"
                      />
                      <span>Save card for future payments</span>
                    </label>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Non-card info */}
          {selectedMethod !== 'card' && (
            <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-center text-xs text-[var(--text-secondary)]">
              Sandbox test integration for{' '}
              <strong className="text-[var(--text)]">
                {PAYMENT_METHODS.find((m) => m.id === selectedMethod)?.label}
              </strong>
              . Click submit to simulate an instant authorization.
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-prizm-status-danger/10 border border-prizm-status-danger/30 text-xs prizm-status-danger flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <div className="text-xs text-[var(--text-secondary)]">
              Total due now:{' '}
              <strong className="text-sm text-[var(--text)]">
                {selectedPlan === 'premium_monthly' ? '$4.00' : '$40.00'}
              </strong>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-bold hover:opacity-95 transition-opacity cursor-pointer shadow-md disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {loading ? (
                  <span>Processing...</span>
                ) : (
                  <>
                    <Crown size={14} fill="currentColor" fillOpacity={0.2} />
                    <span>Authorize Sandbox Upgrade</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
