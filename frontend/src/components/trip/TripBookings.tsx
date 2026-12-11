import { useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Booking } from "@/lib/types";

const BOOKING_TYPES = [
  "flight", "train", "bus", "ferry", "car", "hotel", "apartment",
  "restaurant", "tour", "activity", "event", "visa", "insurance", "other",
] as const;

const STATUSES = ["confirmed", "pending", "cancelled"] as const;

const TYPE_STYLES: Record<string, string> = {
  flight: "text-sky-600",
  train: "text-violet-500",
  bus: "text-violet-500",
  ferry: "text-cyan-600",
  car: "text-neutral-500",
  hotel: "text-amber-600",
  apartment: "text-amber-600",
  restaurant: "text-rose-600",
  tour: "text-emerald-600",
  activity: "text-emerald-600",
};

const STATUS_STYLES: Record<string, string> = {
  confirmed: "text-emerald-600",
  pending: "text-amber-600",
  cancelled: "text-red-600",
};

interface Props {
  tripId: string;
  currency: string;
  token: string | null;
}

function dateLabel(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleString("de-CH", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

export function TripBookings({ tripId, currency, token }: Props) {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const queryKey = ["bookings", tripId];

  const { data } = useQuery<Booking[]>({
    queryKey,
    queryFn: () => api.getJson(`/v1/bookings?trip_id=${tripId}`, token),
    enabled: !!token,
  });
  const bookings = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey });

  const createBooking = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.postJson("/v1/bookings", body, token),
    onSuccess: () => { invalidate(); setShowAdd(false); },
  });

  const updateBooking = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      api.patchJson(`/v1/bookings/${id}`, body, token),
    onSuccess: invalidate,
  });

  const deleteBooking = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/bookings/${id}`, token),
    onSuccess: invalidate,
  });

  const uploadAttachment = useMutation({
    mutationFn: async ({ id, file }: { id: string; file: File }) => {
      const form = new FormData();
      form.append("file", file);
      const res = await api.post(`/v1/bookings/${id}/attachments`, form, token);
      if (!res.ok) throw new Error("Upload failed");
    },
    onSuccess: invalidate,
  });

  const deleteAttachment = useMutation({
    mutationFn: ({ bookingId, attachmentId }: { bookingId: string; attachmentId: string }) =>
      api.delete(`/v1/bookings/${bookingId}/attachments/${attachmentId}`, token),
    onSuccess: invalidate,
  });

  const total = bookings.reduce((sum, b) => sum + (b.price ?? 0), 0);

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs tracking-[0.2em] text-neutral-600">BOOKINGS</h2>
        <div className="flex items-center gap-3">
          {bookings.length > 0 && (
            <p className="text-[10px] tracking-wider text-neutral-700">{total.toFixed(2)} {currency}</p>
          )}
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-400 transition-colors"
          >
            {showAdd ? "CANCEL" : "+ ADD"}
          </button>
        </div>
      </div>

      {showAdd && (
        <BookingForm
          tripId={tripId}
          currency={currency}
          pending={createBooking.isPending}
          onCancel={() => setShowAdd(false)}
          onSubmit={(body) => createBooking.mutate(body)}
        />
      )}

      {bookings.length === 0 ? (
        <p className="text-xs text-neutral-800">No bookings yet.</p>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <BookingRow
              key={booking.id}
              booking={booking}
              onStatus={(status) => updateBooking.mutate({ id: booking.id, body: { status } })}
              onDelete={() => deleteBooking.mutate(booking.id)}
              onUpload={(file) => uploadAttachment.mutate({ id: booking.id, file })}
              onDeleteAttachment={(attachmentId) =>
                deleteAttachment.mutate({ bookingId: booking.id, attachmentId })
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}

function BookingRow({
  booking,
  onStatus,
  onDelete,
  onUpload,
  onDeleteAttachment,
}: {
  booking: Booking;
  onStatus: (status: string) => void;
  onDelete: () => void;
  onUpload: (file: File) => void;
  onDeleteAttachment: (attachmentId: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="border-l-2 border-neutral-800 pl-4 py-1.5">
      <div className="group flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[9px] uppercase tracking-wider ${TYPE_STYLES[booking.booking_type] ?? "text-neutral-600"}`}>
              {booking.booking_type}
            </span>
            <p className="text-sm text-neutral-200">{booking.title}</p>
            <select
              value={booking.status}
              onChange={(e) => onStatus(e.target.value)}
              className={`bg-transparent text-[9px] uppercase tracking-wider focus:outline-none ${STATUS_STYLES[booking.status] ?? "text-neutral-600"}`}
            >
              {STATUSES.map((s) => <option key={s} value={s} className="bg-neutral-950 text-neutral-400">{s}</option>)}
            </select>
          </div>
          <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[10px] text-neutral-600">
            {booking.provider && <span>{booking.provider}</span>}
            {booking.confirmation_code && <span className="font-mono">{booking.confirmation_code}</span>}
            {booking.starts_at && <span>{dateLabel(booking.starts_at)}{booking.ends_at ? ` → ${dateLabel(booking.ends_at)}` : ""}</span>}
            {booking.from_location && <span>{booking.from_location}{booking.to_location ? ` → ${booking.to_location}` : ""}</span>}
            {booking.location && <span>{booking.location}</span>}
            {booking.price != null && <span>{booking.price.toFixed(2)} {booking.currency}</span>}
            {booking.travellers > 1 && <span>{booking.travellers} travellers</span>}
          </div>
          {booking.notes && <p className="mt-1 text-[10px] text-neutral-700">{booking.notes}</p>}

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            {booking.attachments.map((attachment) => (
              <span key={attachment.id} className="group/file inline-flex items-center gap-1 text-[10px] text-neutral-600">
                <a href={`/${attachment.file_key}`} target="_blank" rel="noreferrer" className="hover:text-neutral-300 underline-offset-2 hover:underline">
                  {attachment.filename}
                </a>
                <button
                  onClick={() => onDeleteAttachment(attachment.id)}
                  className="text-neutral-800 opacity-0 transition-opacity hover:text-red-700 group-hover/file:opacity-100"
                >
                  ×
                </button>
              </span>
            ))}
            <button
              onClick={() => fileRef.current?.click()}
              className="text-[10px] text-neutral-800 hover:text-neutral-500 transition-colors"
            >
              + file
            </button>
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUpload(file);
                e.target.value = "";
              }}
            />
          </div>
        </div>
        <button
          onClick={onDelete}
          className="text-[10px] text-neutral-800 opacity-0 transition-opacity hover:text-red-700 group-hover:opacity-100"
        >
          remove
        </button>
      </div>
    </div>
  );
}

function BookingForm({
  tripId,
  currency,
  pending,
  onCancel,
  onSubmit,
}: {
  tripId: string;
  currency: string;
  pending: boolean;
  onCancel: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
}) {
  const [bookingType, setBookingType] = useState<string>("flight");
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("confirmed");
  const [provider, setProvider] = useState("");
  const [confirmationCode, setConfirmationCode] = useState("");
  const [day, setDay] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [location, setLocation] = useState("");
  const [price, setPrice] = useState("");
  const [travellers, setTravellers] = useState("1");
  const [notes, setNotes] = useState("");

  const isTransport = ["flight", "train", "bus", "ferry", "car"].includes(bookingType);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      trip_id: tripId,
      booking_type: bookingType,
      title: title.trim(),
      status,
      provider: provider.trim() || null,
      confirmation_code: confirmationCode.trim() || null,
      day: day || null,
      starts_at: startsAt || null,
      ends_at: endsAt || null,
      from_location: fromLocation.trim() || null,
      to_location: toLocation.trim() || null,
      location: location.trim() || null,
      price: price ? parseFloat(price) : null,
      currency,
      travellers: Math.max(1, parseInt(travellers) || 1),
      notes: notes.trim() || null,
    });
  }

  const inputClass = "w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none";
  const labelClass = "mb-1 block text-[10px] tracking-[0.2em] text-neutral-700";

  return (
    <form onSubmit={submit} className="mb-4 space-y-3 border border-neutral-800 p-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className={labelClass}>TYPE</span>
          <select value={bookingType} onChange={(e) => setBookingType(e.target.value)}
            className="w-full border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none">
            {BOOKING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="block">
          <span className={labelClass}>STATUS</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            className="w-full border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none">
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>

      <label className="block">
        <span className={labelClass}>TITLE</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. LX1830 Zurich → Bali" className={inputClass} required />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className={labelClass}>PROVIDER</span>
          <input value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="Airline / hotel" className={inputClass} />
        </label>
        <label className="block">
          <span className={labelClass}>CONFIRMATION</span>
          <input value={confirmationCode} onChange={(e) => setConfirmationCode(e.target.value)} className={inputClass} />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className={labelClass}>START</span>
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className={labelClass}>END</span>
          <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={inputClass} />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {isTransport ? (
          <>
            <label className="block">
              <span className={labelClass}>FROM</span>
              <input value={fromLocation} onChange={(e) => setFromLocation(e.target.value)} className={inputClass} />
            </label>
            <label className="block">
              <span className={labelClass}>TO</span>
              <input value={toLocation} onChange={(e) => setToLocation(e.target.value)} className={inputClass} />
            </label>
          </>
        ) : (
          <label className="col-span-2 block">
            <span className={labelClass}>LOCATION</span>
            <input value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass} />
          </label>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <label className="block">
          <span className={labelClass}>PRICE</span>
          <input type="number" step="0.01" min="0" value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className={labelClass}>TRAVELLERS</span>
          <input type="number" min="1" value={travellers} onChange={(e) => setTravellers(e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className={labelClass}>DAY</span>
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className={inputClass} />
        </label>
      </div>

      <label className="block">
        <span className={labelClass}>NOTES</span>
        <input value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
      </label>

      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={pending}
          className="border border-neutral-700 bg-neutral-800 px-4 py-1.5 text-[10px] tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50">
          {pending ? "SAVING..." : "SAVE BOOKING"}
        </button>
        <button type="button" onClick={onCancel} className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-500">
          CANCEL
        </button>
      </div>
    </form>
  );
}
