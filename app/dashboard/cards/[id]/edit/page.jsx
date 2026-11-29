import CardEditor from '@/features/cards/editor/CardEditor';

export const metadata = { title: 'Edit card - Avanti Cards' };

export default async function EditCardPage({ params }) {
  const { id } = await params;
  const cardId = id || 'new';
  // TODO: fetch the card by id and pass it in as the editor's initial state.
  return <CardEditor cardId={cardId} />;
}
