import { FOUNDER_ALT_NAMES, FOUNDER_KNOWS_ABOUT, FOUNDER_NAME, BIO_PATH, FOUNDER_SAME_AS, FOUNDER_TITLE, SITE_ALIASES } from "@/lib/site";

/** Projects shown on the founder page and in structured data. Add a project here and it appears in both. Facts only. */
export interface FounderProject {
  name: string;
  url: string;
  summary: string;
  role: string;
}
export const FOUNDER_PROJECTS: FounderProject[] = [
  {
    name: "Sunroot (Sunrootlearn)",
    url: "https://sunrootlearn.com",
    summary: "An AI tutor and virtual STEM lab: study notes, interactive lessons, adaptive practice and simulators from a student's own material.",
    role: "Founder and CEO; designs and builds the product",
  },
];

/** One Person description, reused by every page so the same facts and the same @id are repeated everywhere. */
export function founderPerson(siteUrl: string) {
  return {
    "@type": "Person",
    "@id": `${siteUrl}/#founder`,
    name: FOUNDER_NAME,
    alternateName: FOUNDER_ALT_NAMES,
    jobTitle: ["Mechatronics engineering student", "Software developer", FOUNDER_TITLE],
    nationality: { "@type": "Country", name: "Nigeria" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Federal University of Technology, Owerri (FUTO)" },
    affiliation: [
      { "@type": "EducationalOrganization", name: "Federal University of Technology, Owerri (FUTO)", url: "https://www.futo.edu.ng" },
      { "@type": "Organization", name: "Google Developer Groups on Campus, FUTO", url: "https://gdg.community.dev/gdg-on-campus-federal-university-of-technology-owerri-nigeria/" },
      { "@type": "Organization", name: "IEEE FUTO Student Branch" },
      { "@type": "Organization", name: "IEEE Engineering in Medicine and Biology Society (EMBS), Region 8" },
    ],
    description: `${FOUNDER_NAME}, also written Shamaryah Udeakpu, is a Nigerian mechatronics engineering student, software developer, emerging researcher and creative writer. He works across AI, robotics and embedded systems, and founded Sunroot (Sunrootlearn).`,
    image: `${siteUrl}/ceo.jpg`,
    url: `${siteUrl}${BIO_PATH}`,
    mainEntityOfPage: `${siteUrl}${BIO_PATH}`,
    sameAs: FOUNDER_SAME_AS,
    knowsAbout: FOUNDER_KNOWS_ABOUT,
    award: "Top 10 Finalist, AI Builders Pitch Party H2, Centre for Entrepreneurship Studies (CES), FUTO",
    worksFor: { "@id": `${siteUrl}/#organization` },
    owns: { "@id": `${siteUrl}/#organization` },
  };
}

export function organizationNode(siteUrl: string, description: string) {
  return {
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: "Sunroot",
    alternateName: SITE_ALIASES,
    url: `${siteUrl}/`,
    logo: `${siteUrl}/logo-mark.svg`,
    description,
    founder: { "@id": `${siteUrl}/#founder` },
  };
}
