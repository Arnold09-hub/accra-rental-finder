import Icon from "../components/Icon";

// Fill these in before launch
const TEAM = "the Accra Rental Finder team";
const EMAIL = "your-email@example.com";
const UPDATED = "November 2026";

const TERMS = [
  ["About the service", [
    "Accra Rental Finder is a website and app where people looking for a home in Accra can browse listings, and where owners, property managers and agents can advertise rental properties.",
    "We only provide the platform. We are not the landlord or the agent, we are not a party to any rental agreement, and we do not own, manage or inspect the properties listed.",
  ]],
  ["Your account", [
    "You must be 18 or older to create an account.",
    "- Give accurate information and keep your password safe.",
    "- You are responsible for everything done through your account.",
    "- Choose the account type that fits you: tenant, or landlord (owners, property managers and agents).",
  ]],
  ["Listing rules", [
    "If you post a listing, you confirm that:",
    "- you own the property or are authorised by the owner to advertise it (agents must have the owner’s permission);",
    "- the price, advance rent, agent fee, availability, amenities and rules are accurate and complete;",
    "- the photos and videos show that property;",
    "- you will mark it as rented or remove it once it is no longer available.",
    "Do not post fake or duplicate listings, ask tenants for money before a viewing, or post anything discriminatory, abusive or unlawful.",
  ]],
  ["Review, removal and reports", [
    "Listings are reviewed before they go live. We may approve a listing, ask for changes, reject it, or take it down, and we try to give a reason. Editing a live listing sends it back for review.",
    "Anyone signed in can report a listing. We may suspend or remove accounts that break these terms or put other users at risk.",
  ]],
  ["The verified badge", [
    "A “verified landlord” badge means we contacted the person by phone and checked basic details. It does not confirm legal ownership or title to a property, and it is not a guarantee. Always check for yourself.",
  ]],
  ["Money and safety", [
    "Accra Rental Finder is free to use for now. We do not handle rent, deposits or agent fees. Any payment is between you and the other person.",
    "- Never pay before you have seen the property and confirmed the person is the owner or an authorised agent.",
    "- Agent fees, where an agent lists a property, are shown on the listing so tenants know in advance.",
    "- Get any agreement in writing.",
    "If we add paid features later, we will tell you first.",
  ]],
  ["Messages and contact details", [
    "Use inquiries and messages only to ask about or arrange a rental, and be respectful. No spam, harassment or scams.",
    "A landlord’s WhatsApp number is shown to a tenant after the tenant sends an inquiry. Do not misuse anyone’s contact details.",
  ]],
  ["Your content", [
    "You keep ownership of what you post (text, photos, videos). You give us permission to store, display and share it on the platform so the service can work. You confirm you have the right to post it.",
  ]],
  ["No guarantees", [
    "The service is provided as it is. Listings may be out of date, unavailable or inaccurate, and we cannot promise that any rental will go ahead.",
    "We are not responsible for the actions of users or for losses from dealings between users, as far as Ghanaian law allows. Nothing here removes rights you have by law.",
  ]],
  ["Ending your account", [
    "You can delete your account at any time from the account page in the app. What happens to your data is explained in our Privacy Policy. We may suspend or close accounts that break these terms.",
  ]],
  ["Changes to these terms", [
    "We may update these terms. If a change is important, we will tell you in the app. Continuing to use the service after a change means you accept it.",
  ]],
  ["Governing law and contact", [
    `These terms are governed by the laws of Ghana. Questions? Contact ${TEAM} at ${EMAIL}.`,
  ]],
];

const PRIVACY = [
  ["Who we are", [
    `${TEAM} runs Accra Rental Finder and is responsible for your personal data. Contact: ${EMAIL}.`,
  ]],
  ["What we collect", [
    "- Account details: name, email address and account type. Your password is handled by Google Firebase Authentication and we never see it.",
    "- Landlords: WhatsApp number, and for verification a phone number, type of landlord, business name and a short note.",
    "- Listings: title, price, terms, amenities, location, photos and videos, and the agent details you provide.",
    "- Activity: inquiries and replies, saved listings, notifications, reports you send.",
    "- Admin records: decisions on listings, reports and verifications, kept as a log.",
  ]],
  ["How we use it", [
    "- To run the service: show listings, let people contact each other, and send in-app notifications.",
    "- To keep it safe: review listings, verify landlords, handle reports and prevent fraud.",
    "- To improve the app.",
    "We do not sell your personal data.",
  ]],
  ["Location and maps", [
    "- Location is stored as coordinates on a listing. If the landlord chooses “exact”, the exact pin is saved and visible to anyone who can see the listing. If they choose “approximate”, we move the pin 300 to 600 metres before saving and the exact spot is never stored.",
    "- Searching for a place on the map sends your search text to OpenStreetMap services, which also provide the map tiles.",
    "- “Use my location” asks your device for permission only when you press it. It is used once to place the pin and is not tracked.",
    "- Directions links open Google Maps outside our app.",
  ]],
  ["Who can see your information", [
    "- Everyone: approved listings, including photos, area, price, the landlord’s display name, whether they are verified, and who listed it (owner, manager or agent) with any agent fee.",
    "- Landlords see the name and message of tenants who contact them.",
    "- Tenants see a landlord’s WhatsApp number after sending an inquiry.",
    "- Our admins can see account details, listings, reports and verification details so they can do their review work.",
  ]],
  ["Services we use", [
    "We use Google Firebase (sign-in and database), Cloudinary (photos and videos), Vercel (hosting) and OpenStreetMap (maps). WhatsApp and Google Maps open only if you tap a link to them. These providers may process data outside Ghana.",
  ]],
  ["Keeping and deleting your data", [
    "You can delete your account in the app. This removes your profile, saved listings, inquiries sent and received, and notifications. For landlords it also removes their listings, WhatsApp number and verification.",
    `Some things remain: past reports and admin activity records are kept for safety, and photos or videos already uploaded may stay with our media host. Email ${EMAIL} and we will delete uploaded media on request.`,
  ]],
  ["Your rights", [
    `Under the Data Protection Act, 2012 (Act 843) you can ask to see, correct or delete your personal data, and object to how it is used. Email ${EMAIL}. You can also complain to the Data Protection Commission of Ghana.`,
  ]],
  ["Security", [
    "We use access rules and secure sign-in to protect data. No online service is completely secure, so please use a strong, unique password.",
  ]],
  ["Age", [
    "The service is for people 18 and older. We do not knowingly collect data from children.",
  ]],
  ["Cookies and browser storage", [
    "We use your browser’s storage to keep you signed in and to remember your light or dark theme setting. We do not use advertising cookies.",
  ]],
  ["Changes and contact", [
    `We may update this policy and will say so in the app when the change is important. Questions or requests: ${EMAIL}.`,
  ]],
];

function Body({ lines }) {
  const out = [];
  let list = [];
  const flush = () => {
    if (list.length) {
      out.push(<ul key={out.length}>{list.map((t, i) => <li key={i}>{t}</li>)}</ul>);
      list = [];
    }
  };
  lines.forEach((t) => {
    if (t.startsWith("- ")) list.push(t.slice(2));
    else { flush(); out.push(<p key={out.length}>{t}</p>); }
  });
  flush();
  return out;
}

export default function Legal({ page, onClose }) {
  const isTerms = page === "terms";
  const sections = isTerms ? TERMS : PRIVACY;
  return (
    <div className="legal">
      <button className="link" onClick={onClose}><Icon name="arrow_back" size={16} /> Back to the app</button>
      <div className="tabs" style={{ marginTop: 12 }}>
        <button className={isTerms ? "on" : ""} onClick={() => (window.location.hash = "terms")}>Terms of Use</button>
        <button className={!isTerms ? "on" : ""} onClick={() => (window.location.hash = "privacy")}>Privacy Policy</button>
      </div>
      <h1 style={{ fontSize: 26 }}>{isTerms ? "Terms of Use" : "Privacy Policy"}</h1>
      <small>Last updated {UPDATED}</small>
      {sections.map(([title, lines], i) => (
        <section key={title}>
          <h2>{i + 1}. {title}</h2>
          <Body lines={lines} />
        </section>
      ))}
    </div>
  );
}