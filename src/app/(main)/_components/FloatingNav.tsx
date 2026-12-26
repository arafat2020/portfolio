"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronsDown } from "lucide-react";
export default function FloatingNav() {
  const path = usePathname();
  return (
    <header>
      <Link className="brand" href="/">
        <ChevronsDown /> Titan Protocol
      </Link>
      <nav>
        {["Home", "Expertise", "Projects", "About", "GitHub"].map(
          (label, i) => {
            const href = ["/", "/services", "/project", "/about", "/github"][i];
            return (
              <Link
                key={href}
                aria-current={path === href ? "page" : undefined}
                href={href}
              >
                {label}
              </Link>
            );
          },
        )}
      </nav>
      <Link className="talk" href="/contacts">
        Contact <ArrowUpRight size={17} />
      </Link>
    </header>
  );
}
