import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { founderPerson, organizationNode } from "@/lib/founder";
import { BIO_PATH, FOUNDER_ALT_NAMES, FOUNDER_GITHUB, FOUNDER_NAME, SITE_DESCRIPTION, getSiteUrl } from "@/lib/site";

const SHORT = "Shamaryah Udeakpu";
const TITLE = `${SHORT} (${FOUNDER_NAME}): engineer, developer and writer`;
const DESCRIPTION = `${SHORT}, also written ${FOUNDER_NAME} or Shamaryah Rephan, is a Nigerian mechatronics engineering student, software developer, emerging researcher and creative writer working across AI, robotics, embedded systems and biomedical technology.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: BIO_PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: BIO_PATH, type: "profile", images: [{ url: "/ceo.jpg", width: 800, height: 800, alt: FOUNDER_NAME }] },
};

const label = "font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground";
const h2 = "mt-12 text-2xl font-semibold tracking-tight sm:text-3xl";
const p = "mt-3 text-[15px] leading-relaxed text-muted-foreground sm:text-base";

export default function ShamaryahPage() {
  const siteUrl = getSiteUrl();
  const graph = [
    { "@context": "https://schema.org", "@type": "ProfilePage", "@id": `${siteUrl}${BIO_PATH}#webpage`, url: `${siteUrl}${BIO_PATH}`, name: TITLE, description: DESCRIPTION, mainEntity: { "@id": `${siteUrl}/#founder` } },
    { "@context": "https://schema.org", ...founderPerson(siteUrl) },
    { "@context": "https://schema.org", ...organizationNode(siteUrl, SITE_DESCRIPTION) },
  ];
  return (
    <div className="min-h-screen bg-background text-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-[820px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Sunroot</Link>
          <Link href="/founder" className="text-sm font-medium text-muted-foreground hover:text-foreground">Founder profile</Link>
        </div>
      </header>
      <main className="mx-auto max-w-[820px] px-5 py-12 sm:px-8 lg:py-16">
        <section className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="relative h-40 w-40 shrink-0 overflow-hidden rounded-2xl border border-border">
            <Image src="/ceo.jpg" alt={`${FOUNDER_NAME}`} fill className="object-cover object-top" priority />
          </div>
          <div>
            <p className={label}>Biography</p>
            <h1 className="mt-2 text-3xl font-medium tracking-tight sm:text-5xl">{SHORT}</h1>
            <p className="mt-2 text-sm text-muted-foreground">Full name: {FOUNDER_NAME}. Also written {FOUNDER_ALT_NAMES.filter((n) => n !== SHORT).slice(0, 2).join(", ")}.</p>
            <p className={p}>
              <strong>{FOUNDER_NAME}</strong> is a Nigerian engineering student, software developer, emerging researcher and creative writer. He studies Mechatronic Engineering at the
              Federal University of Technology, Owerri (FUTO), and works across artificial intelligence, robotics, embedded systems and biomedical technology. He also writes, and he
              founded the learning platform Sunroot (Sunrootlearn).
            </p>
          </div>
        </section>

        <h2 className={h2}>In his own words</h2>
        <p className={p}>
          I like understanding how things work and building things that do not exist yet. Some of that is circuits and code. Some of it is words. I study mechatronics because it lets me
          work across hardware and software, and I care most about practical, low-cost technology that people in Nigeria and across Africa can actually use.
        </p>

        <h2 className={h2}>Education and engineering</h2>
        <p className={p}>
          He is in his fourth year (400 level) of a B.Eng. in Mechatronic Engineering at the Federal University of Technology, Owerri, with graduation expected in 2027 to 2028. His
          engineering interests include robotics and autonomous systems, embedded systems and microcontrollers, electronics and circuit design, control systems and automation, 3D printing and
          prototyping, computer vision and renewable energy. He likes working across hardware and software rather than inside one discipline.
        </p>

        <h2 className={h2}>AI, machine learning and software</h2>
        <p className={p}>
          He builds with JavaScript, TypeScript, Python, React, Next.js and Firebase, and works with large language models, computer vision (including OpenCV), edge AI and adaptive learning
          systems. His approach is to pair intelligent software with practical, real-world systems.
        </p>

        <h2 className={h2}>Robotics and physical computing</h2>
        <ul className="mt-3 space-y-3 text-[15px] leading-relaxed text-muted-foreground sm:text-base [&_li]:ml-5 [&_li]:list-disc">
          <li><strong className="text-foreground">Ratty Robot:</strong> a low-cost pipe-inspection robot exploring mobile robots in hard-to-reach places.</li>
          <li><strong className="text-foreground">SARYX:</strong> a campus rover exploring affordable autonomous systems, embedded computing and computer vision.</li>
          <li><strong className="text-foreground">DEXT:</strong> a handheld embedded computer with voice assistance, built around an ESP32-S3.</li>
        </ul>
        <p className={p}>These are builds and explorations in progress, not finished commercial products.</p>

        <h2 className={h2}>Biomedical engineering and medical robotics</h2>
        <p className={p}>
          He is interested in where engineering meets healthcare: medical robotics, assistive technology, low-cost health devices and AI in healthcare. He has spoken on robotics in the medical field under the IEEE Engineering in Medicine and Biology Society (EMBS) Region 8 chapter, including at the inaugural
          Healthcare &amp; Engineering event of the IEEE FUTO student branch in 2026. He is a speaker on robotics and teaches robotics at outreach programmes for students.{" "}
          <a className="font-medium text-brand-700 hover:underline dark:text-brand-300" href="https://www.linkedin.com/posts/chijioke-destiny-6308a8258_excited-to-be-speaking-at-the-inaugural-healthcare-activity-7492277529140027392-mgPf" target="_blank" rel="noopener noreferrer">Event post</a>.
          He is an engineering student, not a medical practitioner.
        </p>

        <h2 className={h2}>Community and leadership</h2>
        <ul className="mt-3 space-y-3 text-[15px] leading-relaxed text-muted-foreground sm:text-base [&_li]:ml-5 [&_li]:list-disc">
          <li><strong className="text-foreground">Google Developer Groups on Campus, FUTO:</strong> Embedded Systems and Robotics Lead for GDG Owerri, a role he currently holds. <a className="font-medium text-brand-700 hover:underline dark:text-brand-300" href="https://gdg.community.dev/gdg-on-campus-federal-university-of-technology-owerri-nigeria/" target="_blank" rel="noopener noreferrer">Chapter page</a></li>
          <li><strong className="text-foreground">IEEE (FUTO Student Branch and EMBS Region 8):</strong> speaker on robotics in medicine, and robotics teacher at STEM and electronics outreach programmes.</li>
          <li>Student engineering and developer communities, including the Robotics and Automation Club FUTO.</li>
        </ul>

        <h2 className={h2}>Ventures</h2>
        <p className={p}>
          He is the founder and CEO of <Link className="font-medium text-brand-700 hover:underline dark:text-brand-300" href="/">Sunroot (Sunrootlearn)</Link>, an AI tutor that learns how each
          student studies and adapts lessons, practice and explanations to them. It is one of his projects, not the whole of what he does. He was a Top 10 finalist at the AI Builders Pitch
          Party H2, organised by the Centre for Entrepreneurship Studies (CES), FUTO. More on the <Link className="font-medium text-brand-700 hover:underline dark:text-brand-300" href="/founder">founder profile</Link>.
        </p>

        <h2 className={h2}>Beyond the circuits: the art of being human</h2>
        <p className={p}>
          Not everything I build has a circuit board, and not everything I think can be expressed in code. There is another side of me that finds meaning in words, emotion, imagination and
          the little things people often overlook. I write, reflect, imagine and create.
        </p>
        <p className={p}>
          He has written a great deal of poetry, and he wrote music while growing up. His writing and reflective pieces are about love and human connection, fate and coincidence, new beginnings, identity, time and the questions that sit between science and feeling. He
          is also drawn to visual design, branding, motion graphics and visual storytelling. Original writing and creative work will be added to this page as it is published.
        </p>

        <h2 className={h2}>Where he is heading</h2>
        <p className={p}>
          He wants to become a stronger robotics and AI researcher, explore medical robotics, build useful technology products, contribute to African engineering and manufacturing, and help
          young people learn and build. He sees this as an evolving path across engineering, science, entrepreneurship and creative expression, not a fixed career.
        </p>

        <h2 className={h2}>Find him online</h2>
        <p className={p}>
          <a className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline dark:text-brand-300" href={FOUNDER_GITHUB} rel="me noopener" target="_blank">GitHub: shamzrepha <ExternalLink className="h-3.5 w-3.5" /></a>
        </p>
      </main>
    </div>
  );
}
