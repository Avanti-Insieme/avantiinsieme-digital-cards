import CardFace, { actionStyle } from '@/features/cards/CardFace';

function PreviewActions() {
  return (
    <>
      <button type="button" style={actionStyle('apple')}>
        <i className="fa-brands fa-apple" aria-hidden="true" />
        Add to Apple Wallet
      </button>
      <button type="button" style={actionStyle('google')}>
        <i className="fa-brands fa-google" aria-hidden="true" />
        Add to Google Wallet
      </button>
      <button type="button" style={actionStyle('contacts')}>
        <i className="fa-solid fa-address-book" aria-hidden="true" />
        Save to Contacts
      </button>
    </>
  );
}

export default function CardPreview({ card }) {
  return (
    <div style={{ width: '100%', maxWidth: '420px', margin: '0 auto' }}>
      <CardFace card={card} actions={<PreviewActions />} />
    </div>
  );
}
