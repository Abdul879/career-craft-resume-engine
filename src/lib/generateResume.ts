// Lightweight AI-like generator: parses free-text personal info and job description
// to produce a structured, ATS-friendly resume in Markdown.

export function generateResume(
  personalInfo: string,
  jobDescription: string,
  template: string = "professional"
): string {
  const raw = (personalInfo || "").replace(/\r/g, "");
  const jd = (jobDescription || "").replace(/\r/g, "");

  const nameTitle = deriveNameAndTitle(raw);
  const contact = extractContacts(raw);

  const summary = pickSection(raw, [
    "professional summary",
    "summary",
    "about",
    "objective",
  ]) || makeFallbackSummary(nameTitle.title);

  const skillsSection = pickSection(raw, [
    "technical skills",
    "core skills",
    "skills",
  ]);
  const skills = parseSkills(skillsSection);

  const expSection = pickSection(raw, [
    "work experience",
    "professional experience",
    "experience",
  ]);
  const experience = parseExperience(expSection);

  const eduSection = pickSection(raw, ["education"]);
  const education = parseEducation(eduSection);

  const certsSection = pickSection(raw, [
    "certifications",
    "licenses",
    "certification",
  ]);
  const certifications = parseCertifications(certsSection);

  const ats = computeAtsMatch(jd, skills, raw);

  return renderMarkdown(
    {
      name: nameTitle.name,
      title: nameTitle.title,
      contact,
      summary,
      skills,
      experience,
      education,
      certifications,
      ats,
    },
    template
  );
}

// ---------- Parsing helpers ----------

function deriveNameAndTitle(text: string): { name: string; title: string } {
  const firstNonEmpty = (text.split(/\n+/).map(s => s.trim()).find(Boolean) || "");
  // Patterns like "John Doe, Software Engineer" or "John Doe - Software Engineer"
  const m = firstNonEmpty.match(/^([^,\-\|]+)[,\-|]\s*(.+)$/);
  const name = m ? m[1].trim() : firstNonEmpty.replace(/\s{2,}/g, " ").trim();
  let title = m ? m[2].trim() : "Professional";
  // If title looks like an email/phone, ignore
  if (/\b@|\d{3}[\)\-\.\s]?\d{3}/.test(title)) title = "Professional";
  // Keep name as Title Case
  const cleanName = name
    .replace(/[^A-Za-z\s'.-]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return { name: cleanName || "Your Name", title: title || "Professional" };
}

function extractContacts(text: string) {
  const email = (text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i) || [""])[0];
  const phone = (text.match(/\+?\d?[\s.-]?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}/) || [""])[0];
  const linkedin = (text.match(/(https?:\/\/)?(www\.)?linkedin\.com\/[A-Za-z0-9_\-\/]+/i) || [""])[0];
  const github = (text.match(/(https?:\/\/)?(www\.)?github\.com\/[A-Za-z0-9_\-\/]+/i) || [""])[0];
  const website = (text.match(/(https?:\/\/)[^\s]+\.[^\s]+/i) || [""])[0];
  let location = "";
  const locLine = text
    .split(/\n+/)
    .map(s => s.trim())
    .find(l => /^location\s*:/i.test(l) || /\b(Ave|St\.|Street|Road|Rd\.|CA|NY|TX|UK|USA|City)\b/i.test(l));
  if (locLine) {
    const m = locLine.match(/location\s*:\s*(.+)$/i);
    location = m ? m[1].trim() : locLine.replace(/^location\s*:\s*/i, "").trim();
  }
  return { email, phone, linkedin, github, website, location };
}

function pickSection(text: string, keys: string[]): string {
  const lower = text.toLowerCase();
  let bestStart = -1;
  let bestKey = "";
  for (const k of keys) {
    const idx = lower.indexOf("\n" + k + ":") !== -1
      ? lower.indexOf("\n" + k + ":")
      : lower.indexOf("\n" + k + "\n");
    const idxTop = lower.indexOf(k + ":") !== -1 ? lower.indexOf(k + ":") : lower.indexOf(k + "\n");
    const start = idx >= 0 ? idx : idxTop;
    if (start >= 0 && (bestStart === -1 || start < bestStart)) {
      bestStart = start;
      bestKey = k;
    }
  }
  if (bestStart === -1) return "";
  const startPos = lower.indexOf(bestKey, bestStart);
  const after = text.slice(startPos + bestKey.length);
  // end at next all-caps or keyword heading
  const endMatch = after.match(/\n\s*(?:[A-Z][A-Z\s]{2,}|Skills|Experience|Education|Certifications|Projects)\s*:?(?=\n)/);
  const sectionText = endMatch ? after.slice(0, endMatch.index || undefined) : after;
  return sectionText.replace(/^\s*[:\-]?\s*/i, "").trim();
}

function parseSkills(section: string): string[] {
  if (!section) return [];
  const body = section.replace(/^(skills|technical skills)\s*:?/i, "");
  const tokens = body
    .split(/\n|,|•|\u2022|\||\/|;|\\t/)
    .map(s => s.trim())
    .filter(Boolean);
  const unique = Array.from(new Set(tokens.map(normalizeSkill))).filter(Boolean);
  return unique;
}

function normalizeSkill(s: string): string {
  return s.replace(/^[-*•\u2022]\s*/, "").replace(/\s{2,}/g, " ").trim();
}

function parseExperience(section: string): Array<{
  role?: string;
  company?: string;
  start?: string;
  end?: string;
  bullets: string[];
}> {
  if (!section) return [];
  const lines = section.split(/\n+/).map(l => l.trim()).filter(Boolean);
  const items: Array<{ role?: string; company?: string; start?: string; end?: string; bullets: string[] }> = [];

  let current: any = null;

  const dateRe = /(?:(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*\d{4}|\d{4})(?:\s*[–-]\s*|\s*to\s*)(?:Present|\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*\d{4})/i;

  for (const line of lines) {
    // Role at Company (Dates)
    const headerMatch = line.match(/^(.*?)(?:\s*\||\s+at\s+)(.*?)(?:\s*[\-–]\s*|\s*\(|\s+)(Present|\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*\d{4})([^)]*\))?/i);
    const dateOnly = line.match(dateRe);

    if (headerMatch) {
      if (current) items.push(current);
      const role = sanitize(headerMatch[1]);
      const company = sanitize(headerMatch[2]);
      const dates = line.match(dateRe)?.[0] || "";
      const { start, end } = splitDates(dates);
      current = { role, company, start, end, bullets: [] };
      continue;
    }

    if (/^[-*•\u2022]\s+/.test(line)) {
      if (!current) current = { bullets: [] };
      current.bullets.push(line.replace(/^[-*•\u2022]\s+/, "").trim());
      continue;
    }

    // Fallback: if a new paragraph without bullet and we have a current item, treat as bullet
    if (current && line.length > 6 && !/^(education|skills|certifications)/i.test(line)) {
      current.bullets.push(line);
    }
  }
  if (current) items.push(current);

  return items;
}

function splitDates(s: string): { start?: string; end?: string } {
  if (!s) return {};
  const parts = s.split(/\s*(?:–|-|to)\s*/i);
  return { start: parts[0]?.trim(), end: parts[1]?.trim() };
}

function parseEducation(section: string): Array<{ degree?: string; school?: string; start?: string; end?: string }>{
  if (!section) return [];
  const lines = section.split(/\n+/).map(l => l.trim()).filter(Boolean);
  const out: Array<{ degree?: string; school?: string; start?: string; end?: string }> = [];

  for (const l of lines) {
    const degreeMatch = l.match(/(Bachelor|Master|B\.?Sc\.?|M\.?Sc\.?|B\.Tech|M\.Tech|Ph\.?D\.?|BA|MA)[^|,\-()]*?/i);
    const schoolMatch = l.match(/(?:at|\||,|\s{2,})([^,\-()]+)$/i);
    const dates = l.match(/\d{4}\s*(?:–|-|to)\s*(Present|\d{4})/i)?.[0] || "";
    const { start, end } = splitDates(dates);
    if (degreeMatch || schoolMatch) {
      out.push({ degree: degreeMatch?.[0]?.trim(), school: schoolMatch?.[1]?.trim(), start, end });
    }
  }
  return out;
}

function parseCertifications(section: string): string[] {
  if (!section) return [];
  return section
    .split(/\n+/)
    .map(s => s.replace(/^[-*•\u2022]\s*/, "").trim())
    .filter(Boolean);
}

function sanitize(s: string | undefined): string {
  return (s || "").replace(/\s{2,}/g, " ").trim();
}

function computeAtsMatch(jobDescription: string, skills: string[], corpus: string) {
  if (!jobDescription) return { percentage: 0, matched: [] as string[] };
  const words = tokenize(jobDescription);
  const unique = Array.from(new Set(words));
  const textTokens = new Set(tokenize(corpus + "\n" + skills.join(", ")));
  const matched = unique.filter(w => textTokens.has(w)).slice(0, 20);
  const pct = Math.round((matched.length / Math.max(unique.length, 1)) * 100);
  return { percentage: pct, matched };
}

function tokenize(s: string): string[] {
  const stop = new Set([
    "the","and","for","with","this","that","from","your","you","are","our","will","have","has","had","a","an","of","to","in","on","as","by","we","be","is","or","at","their","they","them","us","using","use","used","over","more","than","each","any","all","plus","years","year","based","within","such","etc","into","per","out","up","down","across"
  ]);
  return s
    .toLowerCase()
    .replace(/[^a-z0-9+.#\s]/g, " ")
    .split(/\s+/)
    .filter(t => t && !stop.has(t) && t.length > 2);
}

// ---------- Rendering ----------

function renderMarkdown(data: any, template: string): string {
  const header = `# ${data.name}\n**${data.title}**`;
  const contacts = [
    data.contact?.email && `${data.contact.email}`,
    data.contact?.phone && `${data.contact.phone}`,
    data.contact?.location && `${data.contact.location}`,
    data.contact?.linkedin && `LinkedIn: ${data.contact.linkedin}`,
    data.contact?.github && `GitHub: ${data.contact.github}`,
    data.contact?.website && `${data.contact.website}`,
  ]
    .filter(Boolean)
    .join(" | ");

  const atsBlock = data.ats?.percentage
    ? `\n\n> ATS Match: ${data.ats.percentage}%\n> Matched Keywords: ${data.ats.matched.join(", ")}`
    : "";

  const summary = data.summary ? `\n\n## Professional Summary\n${data.summary}` : "";

  const skills = data.skills?.length
    ? `\n\n## Technical Skills\n- ${data.skills.join("\n- ")}`
    : "";

  const exp = data.experience?.length
    ? `\n\n## Work Experience\n${data.experience
        .map((it: any) => {
          const titleLine = [it.role, it.company].filter(Boolean).join(" | ") || "Experience";
          const dateLine = it.start || it.end ? `\n*${[it.start, it.end].filter(Boolean).join(" – ") || ""}*` : "";
          const bullets = it.bullets?.length ? `\n- ${it.bullets.join("\n- ")}` : "";
          return `### ${titleLine}${dateLine}${bullets}`;
        })
        .join("\n\n")}`
    : "";

  const edu = data.education?.length
    ? `\n\n## Education\n${data.education
        .map((e: any) => {
          const line = [e.degree, e.school].filter(Boolean).join(" | ") || "Education";
          const dates = e.start || e.end ? `\n*${[e.start, e.end].filter(Boolean).join(" – ") || ""}*` : "";
          return `### ${line}${dates}`;
        })
        .join("\n\n")}`
    : "";

  const certs = data.certifications?.length
    ? `\n\n## Certifications\n- ${data.certifications.join("\n- ")}`
    : "";

  // Slight variations per template (headline style only for now)
  const variantNote = templateVariantNote(template);

  return [
    header,
    contacts ? contacts : "",
    variantNote,
    atsBlock,
    summary,
    skills,
    exp,
    edu,
    certs,
  ]
    .filter(Boolean)
    .join("\n");
}

function templateVariantNote(template: string) {
  switch (template) {
    case "creative":
      return "\n> Template: Creative (bold headings)";
    case "technical":
      return "\n> Template: Technical (structured, concise)";
    case "minimal":
      return "\n> Template: Minimal (clean spacing)";
    default:
      return "\n> Template: Professional";
  }
}

function makeFallbackSummary(title: string) {
  return `Results-driven ${title || "professional"} with proven experience delivering high-quality outcomes. Strong collaborator with a focus on impact, clarity, and continuous improvement.`;
}
