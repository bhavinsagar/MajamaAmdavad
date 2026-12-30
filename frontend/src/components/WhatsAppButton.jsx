import { siteConfig } from "../data/siteConfig.js";
import { WhatsAppIcon } from "./Icons.jsx";

export default function WhatsAppButton() {
  return (
    <a
      href={siteConfig.whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      className="whatsapp-fab"
      aria-label="Chat with Majama Amdavad on WhatsApp"
    >
      <WhatsAppIcon size={26} />
    </a>
  );
}

