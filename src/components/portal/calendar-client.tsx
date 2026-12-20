"use client";

import { Modal } from "@/components/ui/modal";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, MapPin, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface CalendarEventRow {
  id: string;
  title: string;
  description: string;
  eventType: string;
  unit: string;
  startsAt: string;
  location: string;
  createdByName: string;
}

export function CalendarClient({
  events,
  canCreate,
}: {
  events: CalendarEventRow[];
  canCreate: boolean;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [eventType, setEventType] = useState("QMS_AUDIT");
  const [unit, setUnit] = useState("QMS");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");

  const filtered = events.filter(
    (e) => filter === "ALL" || e.eventType === filter,
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/calendar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        eventType,
        unit,
        startsAt,
        endsAt: startsAt,
        location,
        description,
      }),
    });
    if (res.ok) {
      setModalOpen(false);
      setTitle("");
      setDescription("");
      router.refresh();
    }
  }

  return (
    <div className="calendar-workspace space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
            Shared Institutional Calendar
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Coordinate QMS audits, safety tabletop drills, and mandatory
            training cohorts.
          </p>
        </div>

        {canCreate && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Schedule Event
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "ALL", label: "All Events" },
          { key: "QMS_AUDIT", label: "QMS Audits" },
          { key: "SAFETY_DRILL", label: "Safety Drills" },
          { key: "TRAINING_COHORT", label: "Training Cohorts" },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              filter === f.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-foreground-muted hover:bg-surface-muted"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="calendar-agenda">
        {filtered.map((ev) => (
          <div key={ev.id} className="card-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="info">{ev.eventType.replace(/_/g, " ")}</Badge>
              <Badge variant="neutral">{ev.unit}</Badge>
            </div>
            <h2 className="mt-3 text-base font-semibold text-foreground">
              {ev.title}
            </h2>
            <p className="mt-1.5 text-xs text-foreground-muted">
              {ev.description}
            </p>
            <div className="mt-4 space-y-1 border-t border-border pt-3 text-xs text-foreground-subtle">
              <div className="flex items-center gap-1.5 tabular-nums">
                <CalendarDays className="h-3.5 w-3.5 text-secondary" />
                {formatDate(ev.startsAt)}
              </div>
              {ev.location && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-foreground-subtle" />
                  {ev.location}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <Modal
          onClose={() => setModalOpen(false)}
          label="Create or update calendar"
        >
          <div className="w-full max-w-md rounded-lg border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold">Schedule Event</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close dialog"
                className="cursor-pointer"
              >
                <X className="h-4 w-4 text-foreground-subtle" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4 p-5">
              <div className="space-y-1.5">
                <Label htmlFor="calendar-title">Title</Label>
                <Input
                  id="calendar-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="calendar-type">Type</Label>
                  <Select
                    id="calendar-type"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                  >
                    <option value="QMS_AUDIT">QMS Audit</option>
                    <option value="SAFETY_DRILL">Safety Drill</option>
                    <option value="TRAINING_COHORT">Training Cohort</option>
                    <option value="GENERAL">General</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="calendar-unit">Unit</Label>
                  <Select
                    id="calendar-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  >
                    <option value="QMS">QMS</option>
                    <option value="SAFETY">Safety</option>
                    <option value="GENERAL">General</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="calendar-date">Date</Label>
                <Input
                  id="calendar-date"
                  required
                  type="date"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="calendar-location">Location</Label>
                <Input
                  id="calendar-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="calendar-description">Description</Label>
                <Textarea
                  id="calendar-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close dialog"
                >
                  Cancel
                </Button>
                <Button type="submit">Create Event</Button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
