import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { api, useQuery, useMutation } from '~/lib/api-client'
import type { Settings } from '@open-kyc/contracts'
export const Route = createFileRoute('/_app/customization')({
  component: Customization,
})
function Customization() {
  const settings = useQuery(api.settings.get, {}),
    save = useMutation(api.settings.update)
  const [form, setForm] = useState<Settings>({}),
    [message, setMessage] = useState('')
  useEffect(() => {
    if (settings) setForm(settings)
  }, [settings])
  return (
    <form
      className="max-w-xl space-y-5"
      onSubmit={async (e) => {
        e.preventDefault()
        await save(form)
        setMessage('Customization saved')
      }}
    >
      <h1 className="text-3xl font-semibold">Customization</h1>
      <p>Branding appears on your public document collection pages.</p>
      {[
        ['publicName', 'Public organization name'],
        ['logoUrl', 'Logo URL'],
        ['privacyPolicyUrl', 'Privacy policy URL'],
      ].map(([key, label]) => (
        <label className="block" key={key}>
          {label}
          <input
            className="border rounded p-2 block w-full mt-2"
            type={key === 'publicName' ? 'text' : 'url'}
            value={String(form[key as keyof Settings] || '')}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
        </label>
      ))}
      <label className="block">
        Accent color
        <input
          aria-label="Accent color"
          className="block mt-2"
          type="color"
          value={form.accentColor || '#111111'}
          onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
        />
      </label>
      <button className="bg-black text-white rounded px-4 py-2">
        Save customization
      </button>
      <p role="status">{message}</p>
    </form>
  )
}
