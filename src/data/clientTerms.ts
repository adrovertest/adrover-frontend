export type TermsSection = {
  heading?: string;
  paragraphs: string[];
};

export const CLIENT_TERMS_TITLE = "AdRover Client Terms & Conditions (Advertisers)";

export const CLIENT_TERMS_SECTIONS: TermsSection[] = [
  {
    heading: "1. Campaign Packages & Slot Delivery",
    paragraphs: [
      "Campaigns run in maximum of 30-second per ad slots across client selected durations and slots. A standard 7-day package targets 1,000 plays across the active Hyderabad fleet with buffer plays built in to guarantee full delivery.",
    ],
  },
  {
    heading: "2. Creative Review, Compliance Rejection & Resubmission (24-Hour Turnaround)",
    paragraphs: [
      "Once payment is confirmed and the client uploads their creative (1920×720 format or any comparable format mentioned during ad upload step), AdRover reviews and approves compliant ads within 24 hours, pushing the campaign live immediately upon approval.",
      "All ads must comply with ASCI guidelines and Indian laws. The content related to alcohol, tobacco, gambling/betting, adult/explicit visuals, hate speech, political campaigning, or misleading claims, violence, content targeting individuals, sexually explicit content, pornographic or sexually suggestive content, nudity inappropriate imagery, content degrading or impersonating another person company or organisation, malware, viruses, infringes copyrights, trademarks, and other intellectual-property rights, religious controversies, content that exploits, endangers, or is inappropriate for children or minors, content that promotes self-harm, suicide, or dangerous activities is strictly prohibited and AdRover reserves the rights to terminate the content or the contract with the client.",
    ],
  },
  {
    heading: "3. Approved Business Categories & Advertiser Legal Responsibility (Limitation of Liability & Indemnity)",
    paragraphs: [
      "Approved Categories Only: Advertisements submitted to AdRover must strictly belong to AdRover's approved commercial categories (such as retail, food & dining, hospitality, real estate, education, healthcare/wellness, fintech/banking, automotive, events, and consumer lifestyle) and must comply with all applicable Indian laws, sector-specific regulations (including FSSAI, RERA, SEBI, and TRAI norms where applicable), and ASCI guidelines.",
      "Prohibited Categories: Ads promoting alcohol, tobacco/nicotine, real-money gambling or betting, unregulated crypto/VDA schemes, prescription-only drugs, adult/explicit content, political or religious campaigning, hate speech, or unverified/misleading claims and all the mentioned points above under Creative Review, Compliance Rejection and Resubmission are strictly prohibited.",
      "Advertiser Sole Responsibility & Disclaimer of Liability: AdRover acts solely as an in-cab digital display and media distribution network. AdRover does not verify, endorse, or guarantee the factual accuracy, regulatory licensing, or legal validity of claims made in client advertisements.",
      "The advertiser bears 100% sole legal and regulatory responsibility for the content, claims, statutory disclaimers, and category eligibility of every advertisement submitted.",
      "Full Indemnity Against Penalties & Legal Action: In the event that an advertisement violates any law, falls outside approved categories, infringes third-party intellectual property, or attracts any notice, fine, penalty, litigation, or regulatory action from any government authority, court, consumer forum (CCPA), or self-regulatory body (ASCI), AdRover shall not be held legally responsible or liable to bear any financial penalty, damages, or settlement costs.",
      "The client agrees to fully indemnify, defend, and hold harmless AdRover, its partners, and fleet operators from and against all fines, penalties, legal fees, losses, and claims arising out of the client's advertisement.",
      "Immediate Takedown Without Refund: If AdRover receives a regulatory notice, legal complaint, or discovers post-launch that a live advertisement violates category restrictions or legal standards, AdRover reserves the right to immediately suspend and remove the advertisement from all cabs without prior notice and without any refund or credit to the client.",
    ],
  },
  {
    heading: "4. Billing, Activation & GST",
    paragraphs: [
      "100% advance payment (plus applicable GST) is required before an ad creative enters review and slot allocation.",
      "A campaign booking is confirmed only once AdRover's payment gateway and bank account reflect successful settlement of funds.",
    ],
  },
  {
    heading: "5. Failed Transactions & Pending Payments (Money Not Debited)",
    paragraphs: [
      "If a payment attempt fails due to network timeout, bank server downtime, insufficient balance, or session expiry and no funds are debited from the client's account, the slot is not reserved. The client must re-initiate payment to proceed.",
    ],
  },
  {
    heading: "6. Money Debited but Transaction Failed (Auto-Reversal)",
    paragraphs: [
      "If funds are debited from the client's bank account, UPI app, or card, but the transaction fails to register with AdRover due to a technical or gateway error, the booking remains unconfirmed until reconciled.",
      "Per RBI Turnaround Time (TAT) rules, failed technical debits are automatically reversed to the original payment source by the issuing bank/payment aggregator within T+3 calendar day for UPI/IMPS and T+7 calendar days for cards and net banking (where T is the transaction date).",
      "If the client retries payment to avoid campaign delay and the initial failed debit settles later (creating a duplicate payment), AdRover will initiate a 100% refund of the duplicate amount within 3 to 5 business days of UTR/bank statement verification.",
    ],
  },
  {
    heading: "7. Rejection & Resubmission",
    paragraphs: [
      "If an ad fails compliance or technical formatting checks, it will be rejected before going live, and the client will be asked to resubmit a compliant creative within 24 hours at no extra cost.",
    ],
  },
  {
    heading: "8. Refund Upon Non-Resubmission",
    paragraphs: [
      "If the client does not resubmit a compliant creative within 24 hours—or if the revised ad is rejected again—AdRover will cancel the order and initiate a 100% refund (excluding non-refundable payment gateway fees, if any) within 2 business days of rejection confirmation.",
    ],
  },
  {
    heading: "9. Cancellations & Refund Settlement Timelines",
    paragraphs: [
      "Before Ad Approval / Playlist Encoding: Clients may cancel an order before their creative is approved and pushed to the fleet for a full refund (minus non-refundable gateway charges, if any).",
      "Once Approved & Live: Cancellations are not permitted once the ad is approved and deployed live to the cabs (within the 24-hour approval cycle), as fleet slot inventory is locked.",
      "Bank/Gateway Refund Credit Windows: Once initiated by AdRover, approved refunds reflect in the original payment source within standard banking timelines: UPI & Digital Wallets: 1–3 business days. Net Banking: 3–7 business days. Credit & Debit Cards: 5–10 business days.",
    ],
  },
  {
    heading: "10. Proof of Play & Make-Good Guarantee",
    paragraphs: [
      "AdRover provides automated play-log verification showing total plays delivered across active cabs. If hardware or network downtime causes a shortfall below contracted plays, AdRover will issue make-good bonus plays at zero extra cost within 7 days of campaign completion.",
      "AdRover operates strictly as a media display and visibility platform. While we guarantee your advertisement will be played the contracted number of times on active in-cab screens, AdRover makes no representation warranties, or guarantees regarding customer engagement, footfall, website traffic, leads, sales conversions, revenue growth, or return on investment.",
      "Commercial response depends entirely on factors outside AdRover's control including client's products quality, pricing, offer attractiveness, creative design and market demand. No refund fee reductions, or credits shall be issued on the grounds of low customer turnout or unsatisfactory sales conversion once the contracted plays have been delivered.",
    ],
  },
  {
    heading: "11. Intellectual Property & Governing Law",
    paragraphs: [
      "The client warrants that they own all copyrights, trademarks, and music/visual rights for the submitted ad and indemnifies AdRover against third-party claims. All disputes are subject to the exclusive jurisdiction of the courts in Hyderabad, Telangana.",
    ],
  },
  {
    heading: "12. Business Information Collection, Consent & Privacy (DPDP Act Compliance)",
    paragraphs: [
      "Explicit Consent Upon Acceptance: By accepting these Terms & Conditions and completing a campaign booking, the client explicitly consents to AdRover collecting, storing, and processing basic business and authorized representative details required for service fulfillment, tax compliance, and campaign verification.",
      "Minimum Information Captured: AdRover captures only essential onboarding and billing data, which may include: Registered Business / Brand Name & Business Category; Billing & Registered Office Address; GSTIN / PAN (for GST tax invoicing and regulatory compliance); Authorized Contact Person's Name, Phone Number, and Email Address; Payment Transaction Reference IDs (UTR / gateway order IDs—AdRover does not store raw card numbers, CVVs, or UPI PINs).",
      "Purpose Limitation & No Third-Party Sale: This information is used strictly for account creation, ad compliance review, GST invoice generation, proof-of-play reporting, and operational communication. AdRover will never sell, rent, or trade client data to third-party marketing agencies or unauthorized external parties.",
      "Portfolio & Showcase Consent (Optional): Unless the client opts out in writing, AdRover may display the client's brand logo or non-confidential campaign snapshots in AdRover's pitch decks, website, or social media strictly as a past/active advertiser showcase.",
      "Data Security & Retention: Client records are stored securely with restricted access and retained only as long as necessary to fulfil active campaigns and meet mandatory Indian tax, accounting, and statutory audit requirements.",
    ],
  },
];
