import matter from "gray-matter";
import { marked } from "marked";

export type Contact = {
  label: string;
  href?: string;
};

export type CvItem = {
  title: string;
  titleHtml: string;
  html: string;
};

export type CvSection = {
  title: string;
  items: CvItem[];
};

export type CvData = {
  identity: {
    name: string;
    headline: string[];
    contacts: Contact[];
    portrait: string;
  };
  profileHtml: string;
  educations: CvSection;
  skills: CvSection;
  experiences: CvSection;
};

type RawSection = {
  title: string;
  intro: string[];
  items: Array<{ title: string; lines: string[] }>;
};

function keyFor(title: string) {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function renderMarkdown(lines: string[]) {
  const source = lines.join("\n").trim();
  return source ? marked.parse(source, { async: false }) : "";
}

function parseSections(body: string) {
  const sections = new Map<string, RawSection>();
  let currentSection: RawSection | undefined;
  let currentItem: RawSection["items"][number] | undefined;

  for (const line of body.replace(/\r\n/g, "\n").split("\n")) {
    const sectionMatch = line.match(/^#\s+(.+)$/);
    if (sectionMatch) {
      currentSection = { title: sectionMatch[1].trim(), intro: [], items: [] };
      sections.set(keyFor(currentSection.title), currentSection);
      currentItem = undefined;
      continue;
    }

    const itemMatch = line.match(/^##\s+(.+)$/);
    if (itemMatch) {
      if (!currentSection) {
        throw new Error(`A level-two heading appears before any section: ${line}`);
      }
      currentItem = { title: itemMatch[1].trim(), lines: [] };
      currentSection.items.push(currentItem);
      continue;
    }

    if (!currentSection) {
      if (line.trim()) {
        throw new Error("Content must be placed under a level-one heading (# Section). ");
      }
      continue;
    }

    (currentItem?.lines ?? currentSection.intro).push(line);
  }

  return sections;
}

function findSection(sections: Map<string, RawSection>, aliases: string[]) {
  for (const alias of aliases) {
    const section = sections.get(keyFor(alias));
    if (section) return section;
  }
  throw new Error(`Missing required section: # ${aliases[0]}`);
}

function toSection(section: RawSection): CvSection {
  return {
    title: section.title,
    items: section.items.map((item) => ({
      title: item.title,
      titleHtml: marked.parseInline(item.title, { async: false }),
      html: renderMarkdown(item.lines),
    })),
  };
}

function stringArray(value: unknown, field: string) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`Front matter field '${field}' must be a list of strings.`);
  }
  return value as string[];
}

function contacts(value: unknown): Contact[] {
  if (!Array.isArray(value)) {
    throw new Error("Front matter field 'contacts' must be a list.");
  }

  return value.map((item, index) => {
    if (!item || typeof item !== "object" || !("label" in item) || typeof item.label !== "string") {
      throw new Error(`Contact ${index + 1} must have a text label.`);
    }
    if ("href" in item && item.href !== undefined && typeof item.href !== "string") {
      throw new Error(`Contact ${index + 1} has an invalid href.`);
    }
    return { label: item.label, href: "href" in item ? item.href : undefined };
  });
}

export function parseCv(source: string, sourcePath = "cv.md"): CvData {
  const { data, content } = matter(source);
  const sections = parseSections(content);
  const profile = findSection(sections, ["Profile", "Profil"]);
  const education = findSection(sections, ["Educations", "Education", "Formation"]);
  const skills = findSection(sections, ["Skills", "Compétences", "Competences"]);
  const experiences = findSection(sections, ["Experiences", "Expériences"]);

  if (typeof data.name !== "string" || !data.name.trim()) {
    throw new Error(`Missing 'name' in front matter (${sourcePath}).`);
  }

  return {
    identity: {
      name: data.name,
      headline: stringArray(data.headline, "headline"),
      contacts: contacts(data.contacts),
      portrait: typeof data.portrait === "string" ? data.portrait : "/portrait.png",
    },
    profileHtml: renderMarkdown(profile.intro),
    educations: toSection(education),
    skills: toSection(skills),
    experiences: toSection(experiences),
  };
}
