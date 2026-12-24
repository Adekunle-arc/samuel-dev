import React, { useEffect, useState } from 'react';
import { CheckCircle2, Github, Linkedin, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { isSafeHttpUrl, submitContactMessage, trackAnalyticsEvent } from '../services/portfolioService';

export function ContactPage() {
  const { profile } = usePortfolio();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  useEffect(() => {
    void trackAnalyticsEvent('page_view', '/contact');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (name.trim().length < 2) {
      setStatusMessage({ type: 'error', text: 'Please enter your full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatusMessage({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (subject.trim().length < 2) {
      setStatusMessage({ type: 'error', text: 'Please add a short subject line.' });
      return;
    }
    if (message.trim().length < 5) {
      setStatusMessage({ type: 'error', text: 'Please write a short message detailing your inquiry.' });
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        _gotcha: honeypot,
      });
      void trackAnalyticsEvent('contact_submit', '/contact');
      setStatusMessage({
        type: 'success',
        text: 'Your message has been delivered securely. Thank you for reaching out — I will respond shortly.',
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send your message right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const cleanWhatsapp = (profile.whatsapp || '+22942502201').replace(/[^\d+]/g, '');
  const whatsappHref = `https://wa.me/${cleanWhatsapp.replace(/^\+/, '')}`;

  return (
    <div>
      {/* Header */}
      <section className="border-b border-[#38BDF8]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-3">
          <p className="text-xs font-mono-tabular text-[#38BDF8]">Direct Inquiries</p>
          <h1 className="font-display text-4xl sm:text-6xl font-bold leading-[1.02] text-balance headline-sky-gradient">
            Let's Discuss a Role or Project
          </h1>
          <p className="text-base text-[#94A3B8] leading-relaxed max-w-2xl">
            Reach out regarding junior front-end developer roles, freelance website development, or collaborative digital projects.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Direct Channels */}
          <aside className="lg:col-span-5 space-y-4">
            <div className="bg-[#0A1B33]/90 p-6 rounded-2xl border border-[#38BDF8]/20 space-y-5">
              <h2 className="font-display text-xl font-bold text-[#F0F6FC]">Direct Contact Channels</h2>

              <div className="space-y-3 text-sm">
                <a
                  href={`mailto:${profile.email}`}
                  onClick={() => void trackAnalyticsEvent('contact_click', '/contact-email')}
                  className="flex items-start gap-3 p-3 rounded-xl hover:bg-[#0F2544] transition-colors"
                >
                  <Mail className="w-5 h-5 text-[#38BDF8] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-mono-tabular text-[#94A3B8]">Email</p>
                    <p className="font-semibold text-[#F0F6FC] break-all">{profile.email}</p>
                  </div>
                </a>

                <a
                  href={`tel:${profile.phone}`}
                  onClick={() => void trackAnalyticsEvent('contact_click', '/contact-phone')}
                  className="flex items-start gap-3 p-3 rounded-xl hover:bg-[#0F2544] transition-colors"
                >
                  <Phone className="w-5 h-5 text-[#38BDF8] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-mono-tabular text-[#94A3B8]">Phone Call</p>
                    <p className="font-semibold text-[#F0F6FC]">{profile.phone}</p>
                  </div>
                </a>

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void trackAnalyticsEvent('contact_click', '/contact-whatsapp')}
                  className="flex items-start gap-3 p-3 rounded-xl hover:bg-[#0F2544] transition-colors"
                >
                  <MessageCircle className="w-5 h-5 text-[#38BDF8] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-mono-tabular text-[#94A3B8]">WhatsApp</p>
                    <p className="font-semibold text-[#F0F6FC]">{profile.whatsapp || '+22942502201'}</p>
                  </div>
                </a>

                <div className="flex items-start gap-3 p-3 rounded-xl">
                  <MapPin className="w-5 h-5 text-[#38BDF8] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-mono-tabular text-[#94A3B8]">Location</p>
                    <p className="font-semibold text-[#F0F6FC]">{profile.location}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Professional Links Card */}
            <div className="bg-[#0F2544]/85 p-6 rounded-2xl border border-[#38BDF8]/18 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#F0F6FC]">Professional Profiles</h2>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3 py-2 border-b border-[#38BDF8]/12">
                  <span className="inline-flex items-center gap-2 font-medium text-[#CBD5E1]">
                    <Github className="w-4 h-4 text-[#38BDF8]" />
                    GitHub
                  </span>
                  {profile.githubUrl && isSafeHttpUrl(profile.githubUrl) ? (
                    <a
                      href={profile.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#7DD3FC] hover:underline"
                    >
                      Open Profile
                    </a>
                  ) : (
                    <span className="text-xs font-mono-tabular text-[#94A3B8]">Placeholder (not yet linked)</span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 py-2">
                  <span className="inline-flex items-center gap-2 font-medium text-[#CBD5E1]">
                    <Linkedin className="w-4 h-4 text-[#38BDF8]" />
                    LinkedIn
                  </span>
                  {profile.linkedinUrl && isSafeHttpUrl(profile.linkedinUrl) ? (
                    <a
                      href={profile.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#7DD3FC] hover:underline"
                    >
                      Open Profile
                    </a>
                  ) : (
                    <span className="text-xs font-mono-tabular text-[#94A3B8]">Placeholder (not yet linked)</span>
                  )}
                </div>
              </div>
            </div>
          </aside>

          {/* Validated Contact Form */}
          <div className="lg:col-span-7 bg-[#0A1B33]/90 p-6 sm:p-10 rounded-2xl border border-[#38BDF8]/20">
            <h2 className="font-display text-2xl font-bold text-[#F0F6FC] mb-2">Send a Direct Message</h2>
            <p className="text-sm text-[#94A3B8] mb-6">
              All inquiries are saved directly to my private inbox for prompt follow-up.
            </p>

            {statusMessage && (
              <div
                role="status"
                className={`mb-6 p-4 rounded-xl text-sm flex items-start gap-3 border ${
                  statusMessage.type === 'success'
                    ? 'bg-[#0F2544] text-[#F0F6FC] border-[#38BDF8]/40'
                    : 'bg-red-950/60 text-red-100 border-red-400/40'
                }`}
              >
                {statusMessage.type === 'success' && (
                  <CheckCircle2 className="w-5 h-5 text-[#38BDF8] shrink-0 mt-0.5" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <input
                type="text"
                name="_gotcha"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name or recruiter name"
                    className="w-full px-4 py-3 text-sm bg-[#071426] border border-[#38BDF8]/20 rounded-xl text-[#F0F6FC] placeholder:text-[#64748B]"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={140}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-4 py-3 text-sm bg-[#071426] border border-[#38BDF8]/20 rounded-xl text-[#F0F6FC] placeholder:text-[#64748B]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Subject *
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  maxLength={160}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Role inquiry, front-end project, or collaboration"
                  className="w-full px-4 py-3 text-sm bg-[#071426] border border-[#38BDF8]/20 rounded-xl text-[#F0F6FC] placeholder:text-[#64748B]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="contact-message" className="block text-xs font-semibold text-[#CBD5E1]">
                    Message *
                  </label>
                  <span className="text-xs font-mono-tabular text-[#64748B]">{message.length}/3000</span>
                </div>
                <textarea
                  id="contact-message"
                  required
                  rows={5}
                  maxLength={3000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details about the opportunity, timeline, or how I can help."
                  className="w-full px-4 py-3 text-sm bg-[#071426] border border-[#38BDF8]/20 rounded-xl text-[#F0F6FC] placeholder:text-[#64748B]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full hover:bg-[#7DD3FC] disabled:opacity-60 transition-colors"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending Message...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
