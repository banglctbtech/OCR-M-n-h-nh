import { CapabilitiesSection } from "@/components/site/capabilities-section";
import { ChallengesSection } from "@/components/site/challenges-section";
import { ContactRfqSection } from "@/components/site/contact-rfq-section";
import { CtaBand } from "@/components/site/cta-band";
import { HeroSection } from "@/components/site/hero-section";
import { IndustriesSection } from "@/components/site/industries-section";
import { ProcessSection } from "@/components/site/process-section";
import { ProjectsSection } from "@/components/site/projects-section";
import { SiteFooterV2 } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { SiteShell } from "@/components/site/site-shell";
import { SolutionsSection } from "@/components/site/solutions-section";
import { TrustBand } from "@/components/site/trust-band";
import { VisualStrip } from "@/components/site/visual-strip";
import { WhySection } from "@/components/site/why-section";
import { getContent } from "@/lib/content/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const content = await getContent();

  return (
    <SiteShell>
      {/* Nav must live outside hero isolate/overflow so position:fixed sticks to viewport */}
      <SiteNav />
      <main>
        <HeroSection hero={content.hero} solutions={content.solutions} />
        <ChallengesSection />
        <SolutionsSection
          solutions={content.solutions}
          projects={content.projects}
        />
        <VisualStrip solutions={content.solutions} />
        <CapabilitiesSection
          about={content.about}
          capabilities={content.capabilities}
        />
        <IndustriesSection
          industries={content.industries}
          projects={content.projects}
          solutions={content.solutions}
        />
        <WhySection />
        <ProjectsSection
          projects={content.projects}
          filters={content.projectFilters}
          industries={content.industries}
          solutions={content.solutions}
        />
        <ProcessSection />
        <TrustBand />
        <CtaBand contact={content.contact} />
        <ContactRfqSection
          contact={content.contact}
          quoteOptions={content.quoteOptions}
          industries={content.industries}
        />
        <SiteFooterV2 contact={content.contact} legal={content.legal} />
      </main>
    </SiteShell>
  );
}
