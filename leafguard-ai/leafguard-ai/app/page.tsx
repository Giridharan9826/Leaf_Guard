import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Analyzer from "@/components/Analyzer";
import Technology from "@/components/Technology";
import Library from "@/components/Library";
import History from "@/components/History";
import About from "@/components/About";
import FAQ from "@/components/FAQ";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";

export default function Page() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Analyzer />
        <Technology />
        <Library />
        <History />
        <About />
        <FAQ />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
