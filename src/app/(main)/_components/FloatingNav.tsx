"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Box } from "lucide-react";
export default function FloatingNav() {
  const path = usePathname();
  return (
    <header>
      <Link className="brand" href="/">
        <Box /> Arafat<span>.</span>
      </Link>
      <nav>
        {["Home", "Projects", "About", "Services", "GitHub"].map((label, i) => {
          const href = ["/", "/project", "/about", "/services", "/github"][i];
          return (
            <Link
              key={href}
              aria-current={path === href ? "page" : undefined}
              href={href}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      <Link className="talk" href="/contacts">
        Let’s talk <ArrowUpRight size={17} />
      </Link>
    </header>
  );
}
