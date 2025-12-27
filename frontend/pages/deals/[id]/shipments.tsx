import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR, { mutate } from 'swr';
import { apiFetch } from '../../../lib/fetcher';

type ShipmentEvent = { id: string; status: string; ts: string; location?: string; note?: string };
type Shipment = {
  id: string;
  mode?: string;
  carrier?: string;
  booking_ref?: string;
  eta?: string;
  origin?: string;
  destination?: string;
  status: string;
  events: ShipmentEvent[];
};

export default function ShipmentsPage() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const { data } = useSWR<Shipment[]>(id ? `/deals/${id}/shipments` : null, apiFetch);

  const [mode, setMode] = useState('sea');
  const [carrier, setCarrier] = useState('');
  const [bookingRef, setBookingRef] = useState('');
  const [eta, setEta] = useState('');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    await apiFetch(`/deals/${id}/shipments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, carrier, booking_ref: bookingRef, eta: eta || undefined, origin, destination }),
    });
    mutate(`/deals/${id}/shipments`);
  };

  const addEvent = async (shipmentId: string, status: string, location?: string, note?: string) => {
    await apiFetch(`/deals/${id}/shipments/${shipmentId}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, location, note }),
    });
    mutate(`/deals/${id}/shipments`);
  };

  return (
    <div>
      <div className="card">
        <h2>Логистика</h2>
        <form onSubmit={create} className="stack" style={{ flexWrap: 'wrap' }}>
          <select value={mode} onChange={(e) => setMode(e.target.value)} style={{ padding: 8 }}>
            <option value="sea">sea</option>
            <option value="air">air</option>
            <option value="rail">rail</option>
            <option value="truck">truck</option>
          </select>
          <input style={{ padding: 8 }} value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="carrier" />
          <input style={{ padding: 8 }} value={bookingRef} onChange={(e) => setBookingRef(e.target.value)} placeholder="booking_ref" />
          <input style={{ padding: 8 }} value={eta} onChange={(e) => setEta(e.target.value)} placeholder="eta (ISO, опц.)" />
          <input style={{ padding: 8 }} value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="origin" />
          <input style={{ padding: 8 }} value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="destination" />
          <button className="btn" type="submit">
            Создать перевозку
          </button>
        </form>
      </div>

      {(data || []).map((s) => (
        <div className="card" key={s.id}>
          <div>
            <strong>{s.id}</strong>
          </div>
          <div style={{ color: '#475569' }}>
            {s.mode} • {s.carrier} • {s.booking_ref} • ETA: {s.eta ? new Date(s.eta).toLocaleString() : '—'} • {s.status}
          </div>
          <div style={{ marginTop: 10 }}>
            <h4 style={{ margin: '8px 0' }}>События</h4>
            {(s.events || []).map((e) => (
              <div key={e.id} className="stack" style={{ marginBottom: 6 }}>
                <div style={{ width: 160 }}>{e.status}</div>
                <div style={{ color: '#64748b' }}>{new Date(e.ts).toLocaleString()}</div>
                <div style={{ color: '#64748b' }}>{e.location || ''}</div>
                <div style={{ color: '#64748b' }}>{e.note || ''}</div>
              </div>
            ))}
            <ShipmentEventForm onAdd={(st, loc, note) => addEvent(s.id, st, loc, note)} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ShipmentEventForm({ onAdd }: { onAdd: (status: string, location?: string, note?: string) => void }) {
  const [status, setStatus] = useState('InTransit');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!status) return;
    onAdd(status, location || undefined, note || undefined);
    setLocation('');
    setNote('');
  };
  return (
    <form onSubmit={submit} className="stack" style={{ marginTop: 10, flexWrap: 'wrap' }}>
      <input style={{ padding: 8 }} value={status} onChange={(e) => setStatus(e.target.value)} placeholder="status" />
      <input style={{ padding: 8 }} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="location" />
      <input style={{ padding: 8 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="note" />
      <button className="btn" type="submit">
        Добавить событие
      </button>
    </form>
  );
}

