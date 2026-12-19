"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { submitContact } from "@/lib/services";

const SUBJECT_OPTIONS = [
  { value: "feedback", label: "Feedback & Suggestions" },
  { value: "correction", label: "Content Correction" },
  { value: "collaboration", label: "Collaboration / Guest Post" },
  { value: "advertising", label: "Advertising Inquiry" },
  { value: "technical", label: "Technical Issue" },
  { value: "other", label: "Other" },
];

export function ContactForm() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const subject = formData.get("subject") as string;
    const message = formData.get("message") as string;

    try {
      await submitContact({ name, email, subject, message });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="p-8 rounded-lg bg-green-600/20 border border-green-600/30">
        <h2 className="text-2xl font-bold text-green-400 mb-2">Message Sent</h2>
        <p className="text-oxy-muted">Thank you for your message. We will get back to you shortly.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 rounded-lg bg-red-600/20 border border-red-600/30 text-red-300" role="alert">
          {error}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="label">Name</label>
          <Input id="name" name="name" placeholder="Your name" required />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <Input id="email" name="email" type="email" placeholder="your@email.com" required />
        </div>
      </div>
      <div>
        <label htmlFor="subject" className="label">Subject</label>
        <Select id="subject" name="subject" options={SUBJECT_OPTIONS} placeholder="Select a topic" required />
      </div>
      <div>
        <label htmlFor="message" className="label">Message</label>
        <Textarea id="message" name="message" rows={6} placeholder="Tell us more..." required />
      </div>
      <Button type="submit" className="w-full sm:w-auto" loading={loading} disabled={loading}>
        Send Message
      </Button>
    </form>
  );
}
