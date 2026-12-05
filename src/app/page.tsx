import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { Projects } from "@/components/sections/Projects";
import { Skills } from "@/components/sections/Skills";
import { Journey } from "@/components/sections/Journey";
import { Awards } from "@/components/sections/Awards";
import { Contact } from "@/components/sections/Contact";
import { Horizon } from "@/components/sections/Horizon";
import { Marquee } from "@/components/fx/Marquee";

/** One long page. Order = the scroll story (see PLAN.md §4). Marquees are decorative breathers. */
export default function Home() {
  return (
    <>
      <Nav />
      <main className="relative z-10">
        <Hero />
        <About />
        <Marquee items={["Artificial Intelligence", "Cyber Security", "AI Agents", "Network Defense"]} tilt={-2} />
        <Projects />
        <Skills />
        <Journey />
        <Marquee items={["Build", "Secure", "Learn", "Repeat"]} direction={-1} tilt={2} />
        <Awards />
        <Contact />
        <Horizon />
      </main>
      <Footer />
    </>
  );
}
