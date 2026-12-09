import Hero from "@/components/home/Hero";
import { StatsBand } from "@/components/home/StatsBand";
import SoftwareMarquee from "@/components/home/SoftwareMarquee";
import FeaturedProjects from "@/components/home/FeaturedProjects";
import SkillsSection from "@/components/home/SkillsSection";
import ShowreelTeaser from "@/components/home/ShowreelTeaser";
import TestimonialsCarousel from "@/components/home/TestimonialsCarousel";
import CTABand from "@/components/home/CTABand";
import SectionDeck from "@/components/home/deck/SectionDeck";
import Footer from "@/components/layout/Footer";
import { getApprovedClientReviews, getProjects, getSkills, getTestimonials } from "@/lib/data";
import { getSiteContent, getSocials } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [content, featured, skills, testimonials] = await Promise.all([
    getSiteContent(),
    getProjects({ featured: true, take: 4 }),
    getSkills(),
    getTestimonials(),
  ]);
  // Approved client reviews (from private review links) join the carousel.
  const clientReviews = await getApprovedClientReviews();
  const allTestimonials = [...testimonials, ...clientReviews];

  const stats = [
    { label: "Years Experience", value: content["stats.years"] },
    { label: "Projects Completed", value: content["stats.projects"] },
    { label: "Happy Clients", value: content["stats.clients"] },
    { label: "Total Views", value: content["stats.views"] },
  ];

  // A section with nothing to show gets no slide (and no pager number).
  const showWork = featured.length > 0, showSkills = skills.length > 0, showReviews = allTestimonials.length > 0;
  const labels = ["start", "stats", showWork && "work", showSkills && "skills", "reel", showReviews && "reviews", "contact"]
    .filter((l): l is string => Boolean(l));

  return (
    // Each child is one full-screen slide; labels feed the numbered pager on the right.
    <SectionDeck labels={labels}>
      <Hero
        badge={content["hero.badge"]}
        heading={content["hero.heading"]}
        subheading={content["hero.subheading"]}
        description={content["hero.description"]}
        videoUrl={content["hero.videoUrl"] || undefined}
      />
      <div>
        <StatsBand stats={stats} />
        <SoftwareMarquee />
      </div>
      {showWork && <FeaturedProjects projects={featured} />}
      {showSkills && <SkillsSection skills={skills} />}
      <ShowreelTeaser
        title={content["showreel.title"]}
        description={content["showreel.description"]}
        videoUrl={content["showreel.videoUrl"] || undefined}
        poster={content["showreel.poster"] || undefined}
      />
      {showReviews && <TestimonialsCarousel testimonials={allTestimonials} />}
      {/* last slide carries the footer (the layout one is hidden while the deck is on) */}
      <div className="flex min-h-[100svh] flex-col">
        <div className="flex flex-1 items-center">
          <div className="w-full">
            <CTABand heading={content["cta.heading"]} subtext={content["cta.subtext"]} />
          </div>
        </div>
        <Footer content={content} socials={getSocials(content)} />
      </div>
    </SectionDeck>
  );
}
