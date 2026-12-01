'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createCard, updateCard, getCard, uploadCardPhoto, removeCardPhoto } from '@/features/cards/actions';
import { initialsOf } from '@/features/cards/card';
import { C, GRADIENT, CARD_THEMES, CARD_FONTS } from '@/lib/theme';
import CardPreview from './CardPreview';
import Field from './Field';
import resizeImage from './resizeImage';

export default function CardEditor({ cardId }) {
  const router = useRouter();
  const [state, setState] = useState({
    firstName: '',
    lastName: '',
    jobTitle: '',
    company: '',
    email: '',
    bio: '',
    phone: '',
    website: '',
    location: '',
    linkedin: '',
    twitter: '',
    instagram: '',
    themeIndex: 0,
    fontIndex: 0,
    photoUrl: '',
    bannerUrl: '',
  });

  const [saved, setSaved] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(cardId !== 'new');
  const [photoBusy, setPhotoBusy] = useState(false);

  // Load card data if editing
  useEffect(() => {
    if (cardId !== 'new') {
      loadCard();
    } else {
      setIsLoading(false);
    }
  }, [cardId]);

  async function loadCard() {
    try {
      const result = await getCard(cardId);
      if (result.success) {
        setState(result.card);
        setSaved(true);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to load card');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSave() {
    setIsSaving(true);
    setError('');

    try {
      // Generate slug from name if not set
      const slug = state.slug || `${state.firstName}-${state.lastName}`.toLowerCase().replace(/\s+/g, '-');
      
      const result = cardId === 'new'
        ? await createCard({ ...state, slug })
        : await updateCard(cardId, state);

      if (result.success) {
        if (cardId === 'new' && result.card) {
          router.replace(`/dashboard/cards/${result.card.id}/edit`);
          return;
        }
        setSaved(true);
        setError('');
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to save card');
    } finally {
      setIsSaving(false);
    }
  }

  const handleChange = (field, value) => {
    setState((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  async function handlePhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || cardId === 'new') return;

    setPhotoBusy(true);
    setError('');
    try {
      const dataUrl = await resizeImage(file, 512);
      const result = await uploadCardPhoto(cardId, dataUrl);
      if (result.success) {
        setState((prev) => ({ ...prev, photoUrl: result.photoUrl }));
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError(err.message || 'Could not upload the photo');
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleRemovePhoto() {
    setPhotoBusy(true);
    setError('');
    const result = await removeCardPhoto(cardId);
    if (result.success) {
      setState((prev) => ({ ...prev, photoUrl: null }));
    } else {
      setError(result.error);
    }
    setPhotoBusy(false);
  }

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '400px' }}>
        <p style={{ color: C.slate }}>Loading card...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', padding: '32px', minHeight: '100vh' }}>
      {/* Form Panel */}
      <div style={{ overflowY: 'auto', paddingRight: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: C.navy, margin: 0 }}>
            {cardId === 'new' ? 'Create Card' : 'Edit Card'}
          </h1>
          <span style={{ fontSize: '13px', color: saved ? '#4a7c59' : '#c33', fontWeight: 500 }}>
            {saved ? '✓ Saved' : '◯ Unsaved changes'}
          </span>
        </div>

        {error && (
          <div style={{ background: '#fee', color: '#c33', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
          <div
            aria-hidden="true"
            style={{
              flex: '0 0 72px',
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              overflow: 'hidden',
              background: '#dfe6ea',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '22px',
              color: '#5c7480',
            }}
          >
            {state.photoUrl ? (
              <img src={state.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              initialsOf(state)
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: C.navy }}>Photo</span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <label
                style={{
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1px solid ' + C.lineStrong,
                  background: C.white,
                  color: C.navy,
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: cardId === 'new' || photoBusy ? 'not-allowed' : 'pointer',
                  opacity: cardId === 'new' || photoBusy ? 0.5 : 1,
                }}
              >
                {photoBusy ? 'Working...' : 'Upload photo'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhoto}
                  disabled={cardId === 'new' || photoBusy}
                  style={{ display: 'none' }}
                />
              </label>
              {state.photoUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  disabled={photoBusy}
                  style={{
                    padding: '9px 14px',
                    borderRadius: '8px',
                    border: '1px solid ' + C.lineStrong,
                    background: C.white,
                    color: C.navy,
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: photoBusy ? 'not-allowed' : 'pointer',
                  }}
                >
                  Remove
                </button>
              )}
            </div>
            <span style={{ fontSize: '12.5px', color: C.body }}>
              {cardId === 'new' ? 'Save the card first, then add a photo.' : 'JPEG, PNG or WebP. Resized automatically.'}
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          <Field label="First Name" value={state.firstName} onChange={(v) => handleChange('firstName', v)} />
          <Field label="Last Name" value={state.lastName} onChange={(v) => handleChange('lastName', v)} />
        </div>

        <Field label="Job Title" value={state.jobTitle} onChange={(v) => handleChange('jobTitle', v)} />
        <Field label="Company" value={state.company} onChange={(v) => handleChange('company', v)} />
        <Field label="Email" type="email" value={state.email} onChange={(v) => handleChange('email', v)} />

        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: C.navy, marginBottom: '8px' }}>
            Bio <span style={{ fontSize: '12px', color: C.slate }}>({state.bio?.length || 0}/150)</span>
          </label>
          <textarea
            value={state.bio || ''}
            onChange={(e) => handleChange('bio', e.target.value.slice(0, 150))}
            style={{
              width: '100%',
              padding: '12px',
              border: `1px solid ${C.slate}`,
              borderRadius: '8px',
              fontSize: '14px',
              fontFamily: 'inherit',
              minHeight: '80px',
            }}
            placeholder="Tell us about yourself..."
          />
        </div>

        <Field label="Phone" type="tel" value={state.phone} onChange={(v) => handleChange('phone', v)} />
        <Field label="Website" type="url" value={state.website} onChange={(v) => handleChange('website', v)} />
        <Field label="Location" value={state.location} onChange={(v) => handleChange('location', v)} />

        <div style={{ marginTop: '28px', paddingTop: '20px', borderTop: `1px solid ${C.slate}` }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: C.navy, marginBottom: '16px' }}>Social Links</h3>
          <Field label="LinkedIn URL" type="url" value={state.linkedin} onChange={(v) => handleChange('linkedin', v)} />
          <Field label="Twitter URL" type="url" value={state.twitter} onChange={(v) => handleChange('twitter', v)} />
          <Field label="Instagram URL" type="url" value={state.instagram} onChange={(v) => handleChange('instagram', v)} />
        </div>

        <div style={{ marginTop: '28px', paddingTop: '20px', borderTop: `1px solid ${C.slate}` }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: C.navy, marginBottom: '16px' }}>Design</h3>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: C.navy, marginBottom: '10px' }}>
              Color Theme
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px' }}>
              {CARD_THEMES.map((theme, idx) => (
                <button
                  key={idx}
                  onClick={() => handleChange('themeIndex', idx)}
                  style={{
                    width: '100%',
                    height: '50px',
                    borderRadius: '8px',
                    background: theme.gradient,
                    border: state.themeIndex === idx ? `3px solid ${C.navy}` : '1px solid ' + C.slate,
                    cursor: 'pointer',
                  }}
                  aria-label={`Theme ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: C.navy, marginBottom: '10px' }}>
              Font Style
            </label>
            <div style={{ display: 'grid', gap: '8px' }}>
              {CARD_FONTS.map((font, idx) => (
                <button
                  key={idx}
                  onClick={() => handleChange('fontIndex', idx)}
                  style={{
                    padding: '12px',
                    textAlign: 'left',
                    background: state.fontIndex === idx ? C.tintBg : 'white',
                    border: `1px solid ${state.fontIndex === idx ? C.navy : C.slate}`,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: state.fontIndex === idx ? 600 : 400,
                    color: C.navy,
                  }}
                >
                  {font.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          style={{
            width: '100%',
            marginTop: '32px',
            padding: '14px',
            background: isSaving ? '#ccc' : GRADIENT,
            color: 'white',
            border: 'none',
            borderRadius: '10px',
            fontWeight: 600,
            fontSize: '16px',
            cursor: isSaving ? 'not-allowed' : 'pointer',
          }}
        >
          {isSaving ? 'Saving...' : 'Save Card'}
        </button>
      </div>

      {/* Preview Panel */}
      <div style={{ position: 'sticky', top: 0, height: '100vh', display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 1, overflowY: 'auto', paddingLeft: '16px' }}>
          <CardPreview card={state} />
        </div>
      </div>
    </div>
  );
}
