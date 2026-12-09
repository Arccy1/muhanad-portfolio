import Link from "next/link";
import { Metadata } from "next";
import { ArrowUpRight, Instagram, Linkedin, Mail, MessageCircle } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import CopyEmail from "@/components/contact/CopyEmail";
import WhatsAppLink from "@/components/contact/WhatsAppLink";

const linkCls =
  "mt-2 block truncate font-display text-2xl tracking-wide text-white after:absolute after:inset-0 after:rounded-3xl sm:text-[1.7rem]";
import { getSiteContent, getSocials } from "@/lib/content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with Muhanad Wael El-Mahdy for video editing and motion design projects — email, WhatsApp, Instagram and LinkedIn.",
};

/** Last path segment of a profile URL, e.g. instagram.com/name?x → "name". */
function handleFrom(url: string | undefined): string {
  try {
    return new URL(url ?? "").pathname.split("/").filter(Boolean).pop() ?? "";
  } catch {
    return "";
  }
}

export default async function ContactPage() {
  const content = await getSiteContent();
  const socials = getSocials(content);
  const waNumber = socials.whatsapp.startsWith("https://wa.me/") ? `+${handleFrom(socials.whatsapp)}` : "";
  const igHandle = handleFrom(socials.instagram);

  // Platform colours on the icon tiles make each channel recognisable at a glance.
  const channels = [
    {
      label: "WhatsApp",
      value: waNumber || "Chat with me directly",
      action: "Start a chat",
      href: socials.whatsapp,
      icon: MessageCircle,
      tile: "bg-[#25D366]/15 text-[#25D366] group-hover:bg-[#25D366] group-hover:text-white",
    },
    {
      label: "Email",
      value: socials.email,
      action: "Send an email",
      href: `mailto:${socials.email}`,
      icon: Mail,
      tile: "bg-brand-600/15 text-brand-400 group-hover:bg-brand-600 group-hover:text-white",
    },
    {
      label: "Instagram",
      value: igHandle ? `@${igHandle}` : "Follow my work",
      action: "Open profile",
      href: socials.instagram,
      icon: Instagram,
      tile: "bg-[#E1306C]/15 text-[#E1306C] group-hover:bg-gradient-to-br group-hover:from-[#F58529] group-hover:via-[#DD2A7B] group-hover:to-[#8134AF] group-hover:text-white",
    },
    {
      label: "LinkedIn",
      value: "Muhanad Wael El-Mahdy",
      action: "Connect",
      href: socials.linkedin,
      icon: Linkedin,
      tile: "bg-[#0A66C2]/15 text-[#3B8FE0] group-hover:bg-[#0A66C2] group-hover:text-white",
    },
  ].filter((ch) => ch.href && ch.href !== "mailto:");

  return (
    <section className="relative overflow-hidden pb-24 pt-40 lg:pb-32">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/3 h-[460px] w-[820px] rounded-full bg-brand-900/30 blur-[160px]"
      />
      <span
        aria-hidden
        className="text-stroke pointer-events-none absolute -right-8 top-24 hidden select-none font-display text-[10rem] leading-none opacity-30 xl:block"
      >
        LET'S TALK
      </span>

      <div className="relative mx-auto max-w-5xl px-5 sm:px-8">
        <Reveal className="max-w-2xl">
          <p className="section-kicker">Contact</p>
          <h1 className="heading-display mt-5 text-5xl text-white sm:text-6xl lg:text-7xl">
            LET&apos;S CREATE <span className="text-gradient">SOMETHING GREAT</span>
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-zinc-400">{content["cta.subtext"]}</p>
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2">
          {channels.map((ch, i) => (
            <Reveal key={ch.label} delay={0.06 * i}>
              <div className="group relative flex h-full flex-col gap-6 rounded-3xl border border-white/8 bg-white/[0.02] p-6 transition duration-300 hover:-translate-y-1 hover:border-brand-500/50 hover:bg-white/[0.04] hover:shadow-glow-sm sm:p-7">
                <div className="flex items-start justify-between">
                  <span className={`flex h-14 w-14 items-center justify-center rounded-2xl transition duration-300 ${ch.tile}`}>
                    <ch.icon size={26} />
                  </span>
                  <ArrowUpRight
                    size={22}
                    className="text-zinc-600 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">{ch.label}</p>
                  {/* the link's ::after covers the whole card, so the full card is clickable */}
                  {ch.label === "WhatsApp" ? (
                    <WhatsAppLink href={ch.href} className={linkCls}>
                      {ch.value}
                    </WhatsAppLink>
                  ) : (
                    <a
                      href={ch.href}
                      target={ch.href.startsWith("mailto:") ? undefined : "_blank"}
                      rel="noopener noreferrer"
                      className={linkCls}
                      dir="ltr"
                    >
                      {ch.value}
                    </a>
                  )}
                </div>
                <div className="mt-auto flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-brand-400">{ch.action} →</span>
                  {ch.label === "Email" && <CopyEmail email={socials.email} />}
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.3}>
          <p className="mt-10 text-center text-sm text-zinc-500">
            Want a more guided experience?{" "}
            <Link href="/start" className="font-medium text-brand-400 hover:underline">
              Start a project →
            </Link>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
