import { X } from 'lucide-react';

export type LegalDocType = 'privacy' | 'terms' | 'returns' | null;

const LEGAL_CONTENT: Record<
  Exclude<LegalDocType, null>,
  { title: string; sections: { heading: string; body: string }[] }
> = {
  privacy: {
    title: 'Privacy Policy',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'When you place a Cash on Delivery or WhatsApp order with MY WATCH, we collect only the details needed to fulfill delivery: your name, phone/WhatsApp number, city, and street address.',
      },
      {
        heading: 'How We Protect Your Data',
        body: 'Customer records and order histories are stored with strict access controls so only your signed-in account and authorized store administrators can view delivery information.',
      },
      {
        heading: 'Contact',
        body: 'For privacy requests or order data removal, email mywatch@gmail.com or message our concierge desk at 0341 7497785.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    sections: [
      {
        heading: 'Orders & Pricing',
        body: 'All timepiece prices are displayed in Pakistani Rupees (PKR). Orders placed via Cash on Delivery or Bank Transfer are verified prior to dispatch.',
      },
      {
        heading: 'Warranty Coverage',
        body: 'Every MY WATCH timepiece includes a 12-month movement warranty covering internal mechanical or quartz defects under normal wear.',
      },
      {
        heading: 'Shipping',
        body: 'Standard express delivery across Pakistan is complimentary. Dispatch typically completes within 24–48 business hours.',
      },
    ],
  },
  returns: {
    title: 'Return & Exchange Policy',
    sections: [
      {
        heading: '7-Day Inspection & Exchange',
        body: 'If your watch arrives damaged or differs from your order confirmation, contact us within 7 days of delivery for an immediate replacement or exchange.',
      },
      {
        heading: 'Condition Requirements',
        body: 'Timepieces eligible for exchange must remain unworn with protective dial film, tags, and original presentation packaging intact.',
      },
      {
        heading: 'Initiating a Return',
        body: 'Share your Order ID on WhatsApp (0341 7497785) with photos of the sealed parcel or timepiece so our concierge team can arrange pickup.',
      },
    ],
  },
};

export function LegalModal({
  docType,
  onClose,
}: {
  docType: LegalDocType;
  onClose: () => void;
}) {
  if (!docType) return null;
  const content = LEGAL_CONTENT[docType];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-white border border-[#111111]/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-[#111111]/10">
          <h2 id="legal-title" className="font-serif text-3xl font-semibold text-[#111111]">
            {content.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal policy"
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F8F7F3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 max-h-[65vh] overflow-y-auto pr-1">
          {content.sections.map((sec) => (
            <div key={sec.heading}>
              <h3 className="text-sm font-semibold text-[#111111]">
                {sec.heading}
              </h3>
              <p className="text-sm text-[#5C5C5C] mt-1 leading-relaxed">
                {sec.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
