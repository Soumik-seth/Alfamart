import "../componentscss/FloatingWhatsApp.css";

export default function FloatingWhatsApp() {
  const phoneNumber = "916297664139";

  const message = encodeURIComponent(
    "Hello AlfaMart! I would like to know more about your products."
  );

  const whatsappLink = `https://wa.me/${phoneNumber}?text=${message}`;

  return (
    <a
      href={whatsappLink}
      className="floating-whatsapp"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with AlfaMart on WhatsApp"
      title="Chat with us on WhatsApp"
    >
      <svg
        viewBox="0 0 32 32"
        width="32"
        height="32"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M16.02 3C8.85 3 3.02 8.82 3.02 15.99c0 2.29.6 4.52 1.74 6.49L3 29l6.68-1.75a13 13 0 0 0 6.33 1.63h.01c7.16 0 13-5.83 13-13A12.91 12.91 0 0 0 16.02 3Zm0 23.68h-.01a10.7 10.7 0 0 1-5.45-1.49l-.39-.23-3.96 1.04 1.06-3.86-.25-.4a10.65 10.65 0 0 1-1.63-5.75c0-5.87 4.77-10.64 10.65-10.64a10.58 10.58 0 0 1 7.53 3.12 10.58 10.58 0 0 1 3.11 7.53c0 5.87-4.78 10.68-10.66 10.68Zm5.85-7.99c-.32-.16-1.9-.94-2.2-1.05-.3-.11-.51-.16-.73.16-.21.32-.84 1.05-1.03 1.26-.19.22-.38.24-.7.08-.33-.16-1.38-.51-2.62-1.62-.97-.87-1.63-1.94-1.82-2.27-.19-.32-.02-.49.14-.65.15-.14.33-.38.49-.57.16-.19.21-.32.32-.54.11-.21.05-.4-.03-.56-.08-.16-.73-1.76-1-2.41-.26-.63-.53-.54-.73-.55h-.62c-.22 0-.57.08-.87.4-.3.33-1.14 1.11-1.14 2.7 0 1.6 1.16 3.15 1.32 3.37.16.21 2.28 3.48 5.52 4.88.77.33 1.37.53 1.84.68.77.24 1.47.21 2.02.13.62-.09 1.9-.78 2.17-1.54.27-.76.27-1.41.19-1.55-.08-.13-.3-.21-.62-.37Z" />
      </svg>
    </a>
  );
}