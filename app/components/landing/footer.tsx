"use client";

import Image from "next/image";
import { resolveMarketingHref } from "../../lib/urls";
import Link from "next/link";
import { FaLinkedin } from "react-icons/fa";
import { SiFacebook, SiInstagram, SiTiktok, SiX } from "react-icons/si";

const footerSections = [
  {
    title: "About",
    links: [
      ["Contact us", "/contact-us"],
      ["Company", "/about-us"],
      ["News", "/news"],
    ],
  },
  {
    title: "Solutions",
    links: [
      ["For Businesses", "/businesses"],
      ["For Schools", "/schools"],
      ["For Practice", "/practice"],
    ],
  },
  {
    title: "Resources",
    links: [
      ["Help Center", "/help-center"],
      ["Webinars", "/webinars"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["Terms", "/terms-and-conditions"],
      ["Privacy", "/privacy-policy"],
      ["Cookies", "/cookie-policy"],
    ],
  },
] as const;

const socials = [
  { name: "TikTok", href: "https://www.tiktok.com/@greenlightquiz", icon: SiTiktok },
  { name: "Twitter / X", href: "https://twitter.com/greenlightquiz", icon: SiX },
  { name: "Facebook", href: "https://www.facebook.com/greenlightquiz", icon: SiFacebook },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/green-light-quiz", icon: FaLinkedin },
  { name: "Instagram", href: "https://www.instagram.com/greenlightquiz", icon: SiInstagram },
] as const;

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer id="site-footer" className="landing-footer">
      <div className="landing-footer__inner">
        <div className="landing-footer__links">
          {footerSections.map((section) => (
            <div key={section.title}>
              <h3>{section.title}</h3>
              <ul>
                {section.links.map(([name, href]) => (
                  <li key={name}>
                    <Link href={resolveMarketingHref(href)}>{name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="landing-footer__social-row">
          <div className="landing-footer__socials">
            <span>Follow us</span>
            {socials.map((social) => {
              const Icon = social.icon;
              return (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.name}
                  title={social.name}
                >
                  <Icon size={17} aria-hidden="true" />
                </a>
              );
            })}
          </div>

          <div className="landing-footer__downloads">
            <a
              href="https://apps.apple.com/app/greenlight/id1234567890"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Download on the App Store"
            >
              <span>Download on the</span>
              <strong>App Store</strong>
            </a>
            <a
              href="https://play.google.com/store/apps/details?id=com.greenlightquiz"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Get it on Google Play"
            >
              <span>GET IT ON</span>
              <strong>Google Play</strong>
            </a>
          </div>
        </div>

        <div className="landing-footer__bottom">
          <p>Copyright © {currentYear} Green Light Quiz. All Rights Reserved.</p>
          <Link href={resolveMarketingHref("/")}>
            <Image src="/greenlight.png" alt="" width={22} height={22} />
            <span>
              Green <b>Light Quiz</b>
            </span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
