import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { BusinessAd, BusinessProfile, Listing, Profile } from '../types'
import { uploadImageToSupabase } from '../features/marketplace/ImageUploader'

type AdCreationPageProps = {
    businessProfile: BusinessProfile | null
    myListings: Listing[]
    profile?: Profile | null
    onSaveAd: (newAd: BusinessAd) => Promise<void> | void
    onBack: () => void
}

const MAX_MEDIA = 3
const MAX_HEADLINE = 25
const MAX_TEXT = 300
const BUTTON_LABELS = ['Visit store', 'View listing', 'Shop now', 'Learn more', 'Contact us']
const FALLBACK_IMAGE = '/banners/store_banner_electronics.png'

const cardStyle = { padding: '20px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--panel)' } as const
const fieldStyle = { width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.9rem' } as const
const labelStyle = { display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: '6px' } as const

export function AdCreationPage({ businessProfile, myListings, profile, onSaveAd, onBack }: AdCreationPageProps) {
    const navigate = useNavigate()
    const storeImage = businessProfile?.cover || businessProfile?.logo || FALLBACK_IMAGE
    const storeText = (businessProfile?.description || `Welcome to ${businessProfile?.shopName || 'our store'}.`).slice(0, MAX_TEXT)
    const storeHeadline = (businessProfile?.shopName || 'Our store').slice(0, MAX_HEADLINE)

    const [selectedListingId, setSelectedListingId] = useState(0)
    const selectedListing = useMemo(
        () => (selectedListingId ? myListings.find(l => l.id === selectedListingId) || null : null),
        [myListings, selectedListingId],
    )
    const [adText, setAdText] = useState(storeText)
    const [headline, setHeadline] = useState(storeHeadline)
    const [mediaList, setMediaList] = useState<string[]>([storeImage])
    const [activeMediaIndex, setActiveMediaIndex] = useState(0)
    const [buttonLabel, setButtonLabel] = useState('Visit store')
    const [hasEndDate, setHasEndDate] = useState(false)
    const [endDate, setEndDate] = useState('')
    const [uploading, setUploading] = useState(false)
    const [isPublishing, setIsPublishing] = useState(false)
    const [publishSuccess, setPublishSuccess] = useState(false)
    const [error, setError] = useState('')

    const today = new Date().toISOString().slice(0, 10)

    const handleSelectListing = (listingId: number) => {
        setSelectedListingId(listingId)
        const item = listingId ? myListings.find(l => l.id === listingId) : undefined
        if (!item) {
            setAdText(storeText)
            setHeadline(storeHeadline)
            setButtonLabel('Visit store')
            setMediaList([storeImage])
        } else {
            setAdText((item.description || '').slice(0, MAX_TEXT))
            setHeadline(item.title.slice(0, MAX_HEADLINE))
            setButtonLabel('View listing')
            setMediaList(item.images?.length ? item.images.slice(0, MAX_MEDIA) : [storeImage])
        }
        setActiveMediaIndex(0)
    }

    const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        if (mediaList.length >= MAX_MEDIA) {
            setError(`An ad can have up to ${MAX_MEDIA} images.`)
            return
        }
        if (!file.type.startsWith('image/')) {
            setError('Please choose an image.')
            return
        }
        setError('')
        setUploading(true)
        try {
            const url = await uploadImageToSupabase(file, 'marketspace-media', 'ad-creatives')
            setMediaList(prev => [...prev, url])
        } catch (err) {
            setError(err instanceof Error ? err.message : 'The image could not be uploaded.')
        } finally {
            setUploading(false)
        }
    }

    const handleRemoveMedia = (index: number) => {
        if (mediaList.length <= 1) return
        setMediaList(prev => prev.filter((_, i) => i !== index))
        setActiveMediaIndex(0)
    }

    const handlePublish = async () => {
        if (!headline.trim() || headline.trim().length > MAX_HEADLINE) {
            setError(`Enter a headline of 1 to ${MAX_HEADLINE} characters.`)
            return
        }
        if (!adText.trim() || adText.length > MAX_TEXT) {
            setError(`Enter ad text of 1 to ${MAX_TEXT} characters.`)
            return
        }
        if (!mediaList.length || mediaList.length > MAX_MEDIA) {
            setError(`Add between 1 and ${MAX_MEDIA} images.`)
            return
        }
        if (hasEndDate && (!endDate || endDate <= today)) {
            setError('Choose an end date after today, or turn the end date off.')
            return
        }
        setError('')
        setIsPublishing(true)
        const targetType: 'store' | 'listing' = selectedListing ? 'listing' : 'store'
        const newAd: BusinessAd = {
            id: `ad-${Date.now()}`,
            targetType,
            storeId: businessProfile?.userId,
            listingId: selectedListing?.id,
            adTitle: headline.trim(),
            headline: headline.trim(),
            adText: adText.trim(),
            media: mediaList,
            buttonLabel,
            destinationUrl: selectedListing
                ? `/listings/${selectedListing.id}`
                : (businessProfile?.userId ? `/store/${businessProfile.userId}` : '/'),
            scheduleType: hasEndDate ? 'end_date' : 'continuous',
            startDate: today,
            endDate: hasEndDate ? endDate : undefined,
            status: 'Active',
            createdAt: new Date().toISOString(),
        }
        try {
            await onSaveAd(newAd)
            setPublishSuccess(true)
            setTimeout(() => navigate('/profile/store-dashboard'), 1500)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'The ad could not be saved. Please try again.')
        } finally {
            setIsPublishing(false)
        }
    }

    const displayName = businessProfile?.shopName || profile?.username || 'Your store'
    const avatarUrl = businessProfile?.logo || profile?.avatar_url

    return (
        <div className="ad-creation-page" style={{ padding: '24px 0', maxWidth: '1100px', margin: '0 auto', color: 'var(--text)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                <button type="button" className="ghost-btn" onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span className="material-icons">arrow_back</span>
                    <span>Back</span>
                </button>
                <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>Create an ad</h2>
            </div>

            {publishSuccess && (
                <div role="status" style={{ backgroundColor: '#10b981', color: '#ffffff', padding: '14px 20px', borderRadius: '10px', marginBottom: '20px', fontWeight: 600 }}>
                    Your ad was submitted. It will appear after a moderator approves it.
                </div>
            )}
            {error && (
                <div role="alert" style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '12px 16px', borderRadius: '10px', marginBottom: '20px', fontWeight: 600 }}>
                    {error}
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)', gap: '28px', alignItems: 'flex-start' }} className="ad-creation-grid">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div className="section-card" style={cardStyle}>
                        <h3 style={{ margin: '0 0 8px 0', fontSize: '1.05rem', fontWeight: 700 }}>What are you promoting?</h3>
                        <select value={selectedListingId} onChange={e => handleSelectListing(Number(e.target.value))} style={fieldStyle} aria-label="What are you promoting?">
                            <option value={0}>My store</option>
                            {myListings.map(l => <option key={l.id} value={l.id}>{l.title} — ZMW {l.price}</option>)}
                        </select>
                        <p style={{ margin: '8px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            Shoppers who tap the ad go to your store, or to the listing you choose.
                        </p>
                    </div>

                    <div className="section-card" style={cardStyle}>
                        <h3 style={{ margin: '0 0 14px 0', fontSize: '1.05rem', fontWeight: 700 }}>Your ad</h3>

                        <label htmlFor="ad-headline" style={labelStyle}>Headline ({headline.length}/{MAX_HEADLINE})</label>
                        <input id="ad-headline" value={headline} maxLength={MAX_HEADLINE} onChange={e => setHeadline(e.target.value)} style={{ ...fieldStyle, marginBottom: '14px' }} />

                        <label htmlFor="ad-text" style={labelStyle}>Text ({adText.length}/{MAX_TEXT})</label>
                        <textarea id="ad-text" value={adText} maxLength={MAX_TEXT} rows={4} onChange={e => setAdText(e.target.value)} style={{ ...fieldStyle, marginBottom: '14px', resize: 'vertical' }} />

                        <span style={labelStyle}>Images (up to {MAX_MEDIA})</span>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '14px' }}>
                            {mediaList.map((src, index) => (
                                <div key={`${src}-${index}`} style={{ position: 'relative' }}>
                                    <button type="button" onClick={() => setActiveMediaIndex(index)} aria-label={`Show image ${index + 1}`}
                                        style={{ padding: 0, border: activeMediaIndex === index ? '2px solid #2563eb' : '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', width: '72px', height: '72px', cursor: 'pointer', background: 'none' }}>
                                        <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    </button>
                                    {mediaList.length > 1 && (
                                        <button type="button" onClick={() => handleRemoveMedia(index)} aria-label={`Remove image ${index + 1}`}
                                            style={{ position: 'absolute', top: '-8px', right: '-8px', width: '22px', height: '22px', borderRadius: '50%', border: 'none', background: '#ef4444', color: '#fff', cursor: 'pointer', lineHeight: 1 }}>×</button>
                                    )}
                                </div>
                            ))}
                            {mediaList.length < MAX_MEDIA && (
                                <label className="secondary-btn compact-btn" style={{ cursor: uploading ? 'wait' : 'pointer', margin: 0 }}>
                                    {uploading ? 'Uploading…' : 'Add image'}
                                    <input type="file" accept="image/*" onChange={handleMediaUpload} disabled={uploading} style={{ display: 'none' }} />
                                </label>
                            )}
                        </div>

                        <label htmlFor="ad-button" style={labelStyle}>Button</label>
                        <select id="ad-button" value={buttonLabel} onChange={e => setButtonLabel(e.target.value)} style={fieldStyle}>
                            {BUTTON_LABELS.map(label => <option key={label} value={label}>{label}</option>)}
                        </select>
                    </div>

                    <div className="section-card" style={cardStyle}>
                        <h3 style={{ margin: '0 0 10px 0', fontSize: '1.05rem', fontWeight: 700 }}>How long should it run?</h3>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem' }}>
                            <input type="checkbox" checked={hasEndDate} onChange={e => setHasEndDate(e.target.checked)} />
                            Stop the ad on a date
                        </label>
                        {hasEndDate && (
                            <input type="date" aria-label="End date" min={today} value={endDate} onChange={e => setEndDate(e.target.value)} style={{ ...fieldStyle, marginTop: '10px', maxWidth: '220px' }} />
                        )}
                        {!hasEndDate && <p style={{ margin: '8px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Without an end date the ad runs until you pause it.</p>}
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: 'sticky', top: '20px' }}>
                    <div className="section-card" style={cardStyle}>
                        <strong style={{ display: 'block', marginBottom: '12px' }}>Preview</strong>
                        <div style={{ background: '#1a1a1a', borderRadius: '12px', overflow: 'hidden', border: '1px solid #2e2e2e' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px' }}>
                                {avatarUrl
                                    ? <img src={avatarUrl} alt="" style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }} />
                                    : <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#2563eb', display: 'grid', placeItems: 'center', fontWeight: 700, color: '#fff' }}>{displayName.slice(0, 1).toUpperCase()}</div>}
                                <div>
                                    <strong style={{ display: 'block', fontSize: '0.9rem', color: '#ffffff' }}>{displayName}</strong>
                                    <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>Sponsored</span>
                                </div>
                            </div>
                            <div style={{ padding: '0 14px 10px', fontSize: '0.88rem', color: '#f1f5f9', lineHeight: 1.4, whiteSpace: 'pre-wrap' }}>{adText || 'Your text appears here.'}</div>
                            <img src={mediaList[activeMediaIndex] || storeImage} alt="Ad preview" style={{ width: '100%', height: '220px', objectFit: 'cover', display: 'block' }} />
                            <div style={{ padding: '12px 14px', background: '#262626', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                                <strong style={{ fontSize: '0.94rem', color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{headline || 'Your headline'}</strong>
                                <span style={{ padding: '8px 16px', backgroundColor: '#3b82f6', color: '#ffffff', borderRadius: '6px', fontWeight: 700, fontSize: '0.84rem', whiteSpace: 'nowrap' }}>{buttonLabel}</span>
                            </div>
                        </div>
                    </div>

                    <button type="button" className="primary-btn" disabled={isPublishing || uploading || publishSuccess} onClick={handlePublish}
                        style={{ padding: '14px', fontSize: '1rem', fontWeight: 700, borderRadius: '8px' }}>
                        {isPublishing ? 'Submitting…' : 'Submit ad for approval'}
                    </button>
                    <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                        A moderator reviews every ad before it is shown. Ads are free.
                    </p>
                </div>
            </div>
        </div>
    )
}
