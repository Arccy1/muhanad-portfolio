"use client";

/**
 * Desktop browsers show WhatsApp's "download the app" page for wa.me links.
 * Open the installed desktop app via whatsapp://, and fall back to WhatsApp Web
 * if the app didn't take focus. Phones keep the wa.me link (it opens the app directly).
 */
export default function WhatsAppLink({
  href,
  className,
  label,
  children,
}: {
  href: string;
  className?: string;
  label?: string;
  children: React.ReactNode;
}) {
  const phone = href.startsWith("https://wa.me/") ? href.slice("https://wa.me/".length).replace(/\D/g, "") : "";

  function open(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!phone || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)) return;
    e.preventDefault();
    let left = false;
    const onBlur = () => (left = true);
    window.addEventListener("blur", onBlur, { once: true });
    window.location.href = `whatsapp://send?phone=${phone}`;
    setTimeout(() => {
      window.removeEventListener("blur", onBlur);
      if (!left && document.visibilityState === "visible") {
        window.open(`https://web.whatsapp.com/send?phone=${phone}`, "_blank", "noopener");
      }
    }, 2000);
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={open} className={className} aria-label={label} title={label} dir="ltr">
      {children}
    </a>
  );
}
