import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, RefreshControl, ScrollView, Text, View } from "react-native";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatDateTime, formatINR, MENTOR_BOOKING_STATUS } from "@/lib/format";
import { type Booking, isStaff } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { Button, C, Card, confirmAsync, ErrorText, Eyebrow, H2, Input, Loading, P } from "@/ui/kit";
import { Avatar, DateTimePicker, InfoRow, StarInput, StatusPill } from "@/ui/mentorship";

type Audience = "student" | "mentor" | "staff";
const BASE: Record<Audience, string> = { student: "/app/bookings", mentor: "/mentor/bookings", staff: "/bookings" };

export default function BookingScreen() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const { user } = useAuth();
  const audience: Audience = isStaff(user) ? "staff" : user?.role === "mentor" ? "mentor" : "student";
  const path = `${BASE[audience]}/${id}`;
  const { data: b, setData, error, refreshing, refresh } = useLoad(() => api<Booking>(path), path);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  if (!user) return <View style={{ padding: 20 }}><P>Sign in to see this session.</P></View>;
  if (!b) return <View style={{ padding: 20 }}><ErrorText error={error} />{!error && <Loading />}</View>;

  /** Run an action that returns the updated booking. */
  async function act(name: string, sub: string, body: unknown = {}, method = "POST") {
    setBusy(name);
    setActionError(null);
    try {
      setData(await api<Booking>(`${BASE[audience]}/${b!.id}${sub}`, { method, body }));
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  }

  const ctx = { b, act, busy };

  return (
    <ScrollView
      contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 48 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      keyboardShouldPersistTaps="handled"
    >
      {fresh === "1" && b.status === "requested" && (
        <Card style={{ backgroundColor: "#e3f8f2", borderColor: "#e3f8f2" }}>
          <Text style={{ color: "#0b7a62", fontWeight: "700" }}>Request sent ✓</Text>
          <Text style={{ color: "#0b7a62", fontSize: 13 }}>We&apos;ll show the mentor&apos;s reply here. Pull down to refresh.</Text>
        </Card>
      )}

      <View style={{ gap: 6 }}>
        <StatusPill status={b.status} label={audience === "student" ? undefined : MENTOR_BOOKING_STATUS[b.status]} />
        <Text style={{ fontSize: 22, fontWeight: "800", color: C.ink }}>{b.topic}</Text>
        <Text style={{ color: C.muted }}>{b.service_name} · {b.code}</Text>
      </View>

      <Card>
        <InfoRow label="When" value={b.scheduled_at ? `${formatDateTime(b.scheduled_at)} (${b.duration_min} min)` : b.preferred_time ? `Student suggested: ${b.preferred_time}` : "To be set"} />
        <InfoRow label="Fee" value={`${formatINR(b.fee_inr)} · ${b.payment_status === "paid" ? "paid" : b.payment_status === "refunded" ? "refunded" : "not paid yet"}`} />
        {audience !== "student" && b.mentor_payout_inr != null && (
          <InfoRow label="Mentor share" value={`${formatINR(b.mentor_payout_inr)} · ${b.payout_status === "paid" ? `paid ${formatDate(b.payout_paid_on)}` : "pending"}`} />
        )}
        <InfoRow label="Requested" value={formatDate(b.created_at)} />
      </Card>

      {audience !== "mentor" && (
        <PersonCard title="Mentor" name={b.mentor.name} sub={[b.mentor.title, b.mentor.company].filter(Boolean).join(" · ")} photo={b.mentor.photo_url}
          onPress={audience === "student" && b.mentor.id ? () => router.push({ pathname: "/mentor/[id]", params: { id: String(b.mentor.id) } }) : undefined} />
      )}
      {audience !== "student" && <StudentCard b={b} />}

      {b.details ? (
        <Card>
          <Eyebrow>{audience === "student" ? "Your details" : "Details from the student"}</Eyebrow>
          <P muted={false}>{b.details}</P>
        </Card>
      ) : null}

      <ErrorText error={actionError} />
      {audience === "student" && <StudentActions {...ctx} />}
      {audience === "mentor" && <MentorActions {...ctx} />}
      {audience === "staff" && <StaffActions {...ctx} />}
    </ScrollView>
  );
}

type Ctx = { b: Booking; act: (name: string, sub: string, body?: unknown, method?: string) => Promise<void>; busy: string | null };

function PersonCard({ title, name, sub, photo, onPress }: { title: string; name: string; sub?: string; photo?: string | null; onPress?: () => void }) {
  return (
    <Card>
      <Eyebrow>{title}</Eyebrow>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <Avatar name={name} url={photo} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "700", color: C.ink, fontSize: 16 }}>{name}</Text>
          {sub ? <Text style={{ color: C.muted, fontSize: 13 }}>{sub}</Text> : null}
        </View>
        {onPress && <Text style={{ color: C.brand, fontWeight: "600" }} onPress={onPress}>Profile</Text>}
      </View>
    </Card>
  );
}

function StudentCard({ b }: { b: Booking }) {
  const st = b.student;
  return (
    <Card>
      <Eyebrow>Student</Eyebrow>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <Avatar name={st.name} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "700", color: C.ink, fontSize: 16 }}>{st.name}</Text>
          <Text style={{ color: C.muted, fontSize: 13 }}>{[st.course, st.year_of_study].filter(Boolean).join(" · ")}</Text>
        </View>
      </View>
      <InfoRow label="College" value={st.college} />
      <InfoRow label="Level" value={st.skill_level} />
      <InfoRow label="Interests" value={st.interests.join(", ")} />
      <InfoRow label="Goals" value={st.goals} />
      <InfoRow label="GitHub" value={st.github_url} />
      <InfoRow label="LinkedIn" value={st.linkedin_url} />
      <InfoRow label="Email" value={st.email} />
      <InfoRow label="Phone" value={st.phone} />
    </Card>
  );
}

function JoinCard({ b }: { b: Booking }) {
  return (
    <Card dark>
      <Text style={{ color: C.white, fontWeight: "700", fontSize: 16 }}>{formatDateTime(b.scheduled_at)}</Text>
      {b.meeting_link ? (
        <>
          <Text style={{ color: "#dccbd5", fontSize: 13 }} selectable>{b.meeting_link}</Text>
          <Button title="Join meeting" variant="secondary" onPress={() => Linking.openURL(b.meeting_link!)} />
        </>
      ) : (
        <Text style={{ color: "#dccbd5", fontSize: 13 }}>The meeting link will appear here before the session.</Text>
      )}
    </Card>
  );
}

// ---------- Student ----------

function StudentActions({ b, act, busy }: Ctx) {
  const [rating, setRating] = useState(b.student_rating ?? 0);
  const [feedback, setFeedback] = useState(b.student_feedback ?? "");
  const cancel = async () => {
    if (await confirmAsync("Cancel this request?", "The mentor will be told and the time freed up.", "Cancel request")) act("cancel", "/cancel");
  };

  return (
    <View style={{ gap: 16 }}>
      {b.status === "requested" && (
        <Card>
          <H2>Waiting for {b.mentor.name.split(" ")[0]}</H2>
          <P>Mentors usually reply within a day. You&apos;ll pay only after they accept.</P>
          <Button title="Cancel request" variant="danger" onPress={cancel} loading={busy === "cancel"} />
        </Card>
      )}
      {b.status === "accepted" && b.payment_status === "unpaid" && (
        <Card>
          <H2>Accepted! Pay to confirm</H2>
          <P>
            Pay {formatINR(b.fee_inr)} to confirm your session. Add your session code {b.code} in the payment note. ZOTO confirms payments within a
            few working hours, and the meeting link then appears here.
          </P>
          {b.payment_link ? (
            <Button title={`Pay ${formatINR(b.fee_inr)}`} onPress={() => Linking.openURL(b.payment_link!)} />
          ) : (
            <P muted={false}>ZOTO will send you a payment link on WhatsApp or email.</P>
          )}
          <Button title="Cancel request" variant="danger" onPress={cancel} loading={busy === "cancel"} />
        </Card>
      )}
      {b.status === "requested" && b.payment_status === "paid" && <P>Payment received. Waiting for the mentor to confirm the time.</P>}
      {b.status === "confirmed" && <JoinCard b={b} />}
      {b.status === "confirmed" && (
        <P>Need to reschedule or cancel a paid session? Email hello@zoto.com with your code {b.code}. Programme terms and refund policy apply.</P>
      )}
      {b.status === "declined" && (
        <Card>
          <H2>The mentor couldn&apos;t take this one</H2>
          {b.decline_reason ? <P>&ldquo;{b.decline_reason}&rdquo;</P> : null}
          <Button title="Find another mentor" onPress={() => router.navigate("/")} />
        </Card>
      )}
      {b.status === "completed" && (
        <>
          {b.mentor_notes ? (
            <Card>
              <Eyebrow>Notes from your mentor</Eyebrow>
              <P muted={false}>{b.mentor_notes}</P>
            </Card>
          ) : null}
          <Card>
            <H2>{b.student_rating ? "Your rating" : "How was the session?"}</H2>
            <StarInput value={rating} onChange={setRating} />
            <Input label="Feedback (optional)" value={feedback} onChangeText={setFeedback} multiline maxLength={2000} />
            <Button
              title={b.student_rating ? "Update rating" : "Submit rating"}
              disabled={rating < 1}
              loading={busy === "rate"}
              onPress={() => act("rate", "/feedback", { rating, feedback: feedback.trim() || null })}
            />
          </Card>
        </>
      )}
    </View>
  );
}

// ---------- Mentor ----------

function MentorActions({ b, act, busy }: Ctx) {
  const [when, setWhen] = useState<string | null>(b.scheduled_at);
  const [link, setLink] = useState(b.meeting_link ?? "");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState(b.mentor_notes ?? "");
  const [editTime, setEditTime] = useState(false);
  const linkBody = link.trim() ? link.trim() : null;
  const [openedAt] = useState(() => Date.now());
  const started = !b.scheduled_at || new Date(b.scheduled_at).getTime() <= openedAt;

  if (b.status === "requested") {
    return (
      <View style={{ gap: 16 }}>
        <Card>
          <H2>Accept this request?</H2>
          {!b.scheduled_at || editTime ? (
            <DateTimePicker label="Session time" value={when} onChange={setWhen} />
          ) : (
            <Text style={{ color: C.inkSoft }}>
              {formatDateTime(b.scheduled_at)} (the time the student picked) ·{" "}
              <Text style={{ color: C.brand }} onPress={() => setEditTime(true)}>change</Text>
            </Text>
          )}
          <Input label="Meeting link (Google Meet / Zoom), optional now" value={link} onChangeText={setLink} autoCapitalize="none" keyboardType="url" placeholder="https://meet.google.com/..." />
          <Button
            title="Accept"
            disabled={!when}
            loading={busy === "accept"}
            onPress={() => act("accept", "/accept", { scheduled_at: when !== b.scheduled_at ? when : null, meeting_link: linkBody })}
          />
          <P>The student pays after you accept. The meeting link is shared with them only after payment.</P>
        </Card>
        <Card>
          <Input label="Reason (optional, shown to the student)" value={reason} onChangeText={setReason} placeholder="e.g. I'm travelling that week" />
          <Button
            title="Decline"
            variant="danger"
            loading={busy === "decline"}
            onPress={async () => {
              if (await confirmAsync("Decline this request?", "The student will be told and can book someone else.", "Decline"))
                act("decline", "/decline", { reason: reason.trim() || null });
            }}
          />
        </Card>
      </View>
    );
  }

  if (b.status === "accepted" || b.status === "confirmed") {
    return (
      <View style={{ gap: 16 }}>
        {b.status === "accepted" && <P>Waiting for the student&apos;s payment. You&apos;ll see “Confirmed” once ZOTO receives it.</P>}
        <Card>
          <H2>Session details</H2>
          <DateTimePicker label="Time" value={when} onChange={setWhen} />
          <Input label="Meeting link" value={link} onChangeText={setLink} autoCapitalize="none" keyboardType="url" placeholder="https://meet.google.com/..." />
          <Button
            title="Save changes"
            variant="secondary"
            loading={busy === "save"}
            disabled={when === b.scheduled_at && (linkBody ?? null) === (b.meeting_link ?? null)}
            onPress={() => act("save", "", { scheduled_at: when !== b.scheduled_at ? when : null, meeting_link: linkBody }, "PATCH")}
          />
          {b.meeting_link && <Button title="Open meeting" variant="secondary" onPress={() => Linking.openURL(b.meeting_link!)} />}
        </Card>
        {b.status === "confirmed" && (
          <Card>
            <H2>After the session</H2>
            <Input label="Notes for the student (next steps, resources)" value={notes} onChangeText={setNotes} multiline maxLength={3000} />
            <Button
              title="Mark as completed"
              disabled={!started}
              loading={busy === "complete"}
              onPress={() => act("complete", "/complete", { notes: notes.trim() || null })}
            />
            {!started && <P>You can mark it completed once the session has started.</P>}
          </Card>
        )}
      </View>
    );
  }

  return (
    <View style={{ gap: 16 }}>
      {b.decline_reason && <P>You declined: “{b.decline_reason}”</P>}
      {b.mentor_notes ? (
        <Card>
          <Eyebrow>Your notes</Eyebrow>
          <P muted={false}>{b.mentor_notes}</P>
        </Card>
      ) : null}
      {b.student_rating ? (
        <Card>
          <Eyebrow>Student rating</Eyebrow>
          <Text style={{ color: C.warn, fontSize: 20 }}>{"★".repeat(b.student_rating)}</Text>
          {b.student_feedback ? <P muted={false}>{b.student_feedback}</P> : null}
        </Card>
      ) : null}
    </View>
  );
}

// ---------- ZOTO team ----------

function StaffActions({ b, act, busy }: Ctx) {
  const today = new Date().toISOString().slice(0, 10);
  const [amount, setAmount] = useState(String(b.fee_inr));
  const [ref, setRef] = useState("");
  const [link, setLink] = useState(b.meeting_link ?? "");
  const [when, setWhen] = useState<string | null>(b.scheduled_at);
  const [notes, setNotes] = useState(b.admin_notes ?? "");
  const open = ["requested", "accepted", "confirmed"].includes(b.status);

  return (
    <View style={{ gap: 16 }}>
      {b.payment_status === "unpaid" && open && (
        <Card>
          <H2>Record payment</H2>
          <P>Check the payment arrived (Razorpay / UPI / bank), then record it. Accepted sessions become confirmed.</P>
          <Input label="Amount received (₹)" value={amount} onChangeText={setAmount} keyboardType="numeric" />
          <Input label="Payment reference" value={ref} onChangeText={setRef} autoCapitalize="none" placeholder="pay_... / UPI ref" />
          <Button
            title="Record payment"
            loading={busy === "pay"}
            disabled={!(Number(amount) > 0)}
            onPress={() => act("pay", "/payment", { amount_inr: Number(amount), paid_on: today, reference: ref.trim() || null })}
          />
        </Card>
      )}

      {b.status === "completed" && b.payment_status === "paid" && b.payout_status === "pending" && (
        <Card>
          <H2>Pay the mentor</H2>
          <P>Transfer {formatINR(b.mentor_payout_inr)} to {b.mentor.name}, then mark it paid.</P>
          <Button title="Mark mentor paid" loading={busy === "payout"} onPress={() => act("payout", "/payout", { paid_on: today })} />
        </Card>
      )}

      {open && (
        <Card>
          <H2>Schedule</H2>
          <DateTimePicker label="Time" value={when} onChange={setWhen} />
          <Input label="Meeting link" value={link} onChangeText={setLink} autoCapitalize="none" keyboardType="url" />
          <Button
            title="Save"
            variant="secondary"
            loading={busy === "save"}
            disabled={when === b.scheduled_at && (link.trim() || null) === (b.meeting_link ?? null)}
            onPress={() => {
              const body: Record<string, string> = {};
              if (when && when !== b.scheduled_at) body.scheduled_at = when;
              if (link.trim() && link.trim() !== b.meeting_link) body.meeting_link = link.trim();
              act("save", "", body, "PATCH");
            }}
          />
        </Card>
      )}

      <Card>
        <Input label="Internal notes" value={notes} onChangeText={setNotes} multiline />
        <Button title="Save notes" variant="secondary" loading={busy === "notes"} onPress={() => act("notes", "", { admin_notes: notes }, "PATCH")} />
      </Card>

      {b.payment_status === "paid" && b.payout_status !== "paid" && (
        <Button
          title={`Refund ${formatINR(b.amount_paid_inr)} and cancel`}
          variant="danger"
          loading={busy === "refund"}
          onPress={async () => {
            if (await confirmAsync("Record a full refund?", "Only do this after the money has been sent back.", "Record refund"))
              act("refund", "/refund", { amount_inr: b.amount_paid_inr, refunded_on: today });
          }}
        />
      )}
      {open && b.payment_status === "unpaid" && (
        <Button
          title="Cancel session"
          variant="danger"
          loading={busy === "cancel"}
          onPress={async () => {
            if (await confirmAsync("Cancel this session?", "The time slot is released.", "Cancel session")) act("cancel", "", { status: "cancelled" }, "PATCH");
          }}
        />
      )}
      {b.paid_on && <P>Paid {formatDate(b.paid_on)}{b.payment_ref ? ` · ref ${b.payment_ref}` : ""}</P>}
    </View>
  );
}
