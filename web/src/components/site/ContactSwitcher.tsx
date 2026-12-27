"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Programme, PublicOptions } from "@/lib/types";
import { EnquiryForm } from "./EnquiryForm";
import { StudentApplicationForm } from "./StudentApplicationForm";

type Audience = "business" | "student";

/** Contact page: businesses send a project/team enquiry, students apply for a programme. */
export function ContactSwitcher({ options, programmes }: { options: PublicOptions; programmes: Programme[] }) {
  const initial: Audience = useSearchParams().get("type") === "student" ? "student" : "business";
  const [audience, setAudience] = useState<Audience>(initial);
  const tab = (value: Audience, text: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={audience === value}
      onClick={() => setAudience(value)}
      className={`rounded-full px-5 py-2 text-sm font-semibold transition ${audience === value ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
    >
      {text}
    </button>
  );
  return (
    <div>
      <div role="tablist" aria-label="Who is this enquiry from?" className="mb-6 inline-flex rounded-full border border-line bg-white p-1">
        {tab("business", "I'm a business")}
        {tab("student", "I'm a student")}
      </div>
      {audience === "business" ? (
        <EnquiryForm options={options} />
      ) : (
        <StudentApplicationForm programmes={programmes} options={options} />
      )}
    </div>
  );
}
