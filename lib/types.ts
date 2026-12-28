export type RsvpStatus = "attending" | "not_attending";

export type Rsvp = { status: RsvpStatus; count: number | null };

export type EventInfo = {
  event_name: string;
  celebrant_name: string;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  timezone: string;
  venue_name: string;
  venue_address: string;
  google_maps_url: string | null;
  invitation_message: string;
  is_published: boolean;
};

export type EventSettings = EventInfo & { default_max_attendees: number };

export type Invitation = {
  guest_name: string;
  max_attendees: number;
  rsvp: Rsvp | null;
  event: EventInfo;
};

export type GuestRow = {
  id: string;
  invitation_token: string;
  guest_name: string;
  guest_group: string | null;
  max_attendees: number;
  is_active: boolean;
  created_at: string;
  rsvps: {
    attendance_status: RsvpStatus;
    attendee_count: number | null;
    submitted_at: string;
    updated_at: string;
  } | null;
};

export type ActionResult = { ok: true } | { ok: false; error: string };
