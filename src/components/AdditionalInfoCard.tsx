import { useMemo, useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEnvelope } from "@fortawesome/free-regular-svg-icons";
import { faLinkedinIn, faXTwitter } from "@fortawesome/free-brands-svg-icons";
import { faGlobe } from "@fortawesome/free-solid-svg-icons";
import { useIntake } from "../context/IntakeContext";
import { useGithubData, useGithubFor } from "../context/GithubDataContext";
import { enrichIntake } from "../services/portfolioService";
import type { ExperienceItem, IntakeTextField } from "../types/portfolio";

const MAX_BIO_LENGTH = 450;

const TEXT_FIELDS: ReadonlySet<string> = new Set<IntakeTextField>([
  "profileUrl",
  "name",
  "title",
  "bio",
  "email",
  "linkedin",
  "twitter",
  "website",
]);

function isTextField(name: string): name is IntakeTextField {
  return TEXT_FIELDS.has(name);
}

export default function AdditionalInfoCard() {
  const { intake, updateField, setSkills, setExperiences } = useIntake();
  const { bio, skills, experiences } = intake;
  const { updateRepositories } = useGithubData();
  const gh = useGithubFor(intake.profileUrl);

  const [newSkill, setNewSkill] = useState<string>("");
  const [role, setRole] = useState<string>("");
  const [company, setCompany] = useState<string>("");
  const [period, setPeriod] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [tagsInput, setTagsInput] = useState<string>("");
  const [expError, setExpError] = useState<string>("");
  const [enriching, setEnriching] = useState<boolean>(false);
  const [enrichNotice, setEnrichNotice] = useState<string>("");

  const repoLanguages = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const repo of gh.repositories) {
      const lang = (repo.language || "").trim();
      if (!lang || lang.toLowerCase() === "unknown") continue;
      const key = lang.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(lang);
    }
    return list;
  }, [gh.repositories]);

  const effectiveSkillsForAi = useMemo(() => {
    const merged: string[] = [];
    const seen = new Set<string>();
    for (const item of [...repoLanguages, ...skills]) {
      const trimmed = item.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(trimmed);
    }
    return merged;
  }, [repoLanguages, skills]);

  const handleField = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ): void => {
    const { name, value } = e.target;
    if (isTextField(name)) updateField(name, value);
  };

  const handleGenerateAiCopy = async (): Promise<void> => {
    if (enriching) return;
    setEnriching(true);
    setEnrichNotice("");
    try {
      const result = await enrichIntake({
        name: intake.name,
        title: intake.title,
        skills: effectiveSkillsForAi,
        repositories: gh.repositories,
      });
      if (result.bio) {
        updateField("bio", result.bio.slice(0, MAX_BIO_LENGTH));
      }
      if (
        Array.isArray(result.repositories) &&
        result.repositories.length > 0 &&
        intake.profileUrl.trim()
      ) {
        updateRepositories(intake.profileUrl, result.repositories);
      }
      setEnrichNotice("Generated detailed Bio from your repositories and project descriptions.");
    } catch {
      setEnrichNotice("Could not generate right now. You can type or edit your bio manually.");
    } finally {
      setEnriching(false);
    }
  };

  const addSkill = (skill: string): void => {
    const trimmedSkill = skill.trim();
    if (trimmedSkill) {
      setSkills((prev) =>
        prev.some((s) => s.toLowerCase() === trimmedSkill.toLowerCase())
          ? prev
          : [...prev, trimmedSkill]
      );
    }
    setNewSkill("");
  };

  const removeSkill = (skillToRemove: string): void => {
    setSkills((prev) => prev.filter((skill) => skill !== skillToRemove));
  };

  const handleSkillChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const value = e.target.value;
    if (value.includes(",")) {
      const parts = value.split(",");
      parts.slice(0, -1).forEach((skill) => addSkill(skill));
      setNewSkill(parts[parts.length - 1]);
    } else {
      setNewSkill(value);
    }
  };

  const handleSkillKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSkill(newSkill);
    }
  };

  const handleSkillSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    addSkill(newSkill);
  };

  const handleAddExperience = (): void => {
    const trimmedRole = role.trim();
    const trimmedCompany = company.trim();
    const trimmedPeriod = period.trim();
    const trimmedDesc = description.trim();
    const parsedTags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    if (!trimmedRole && !trimmedCompany) {
      setExpError("Enter at least a role/job title or company/organization.");
      return;
    }

    setExpError("");

    const entry: ExperienceItem = {
      id: `exp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      role: trimmedRole || "Role",
      company: trimmedCompany,
      period: trimmedPeriod,
      description: trimmedDesc,
      tags: parsedTags,
    };

    setExperiences((prev) => [...prev, entry]);
    setRole("");
    setCompany("");
    setPeriod("");
    setDescription("");
    setTagsInput("");
  };

  const handleRemoveExperience = (id: string): void => {
    setExperiences((prev) => prev.filter((item) => item.id !== id));
  };

  const dynamicSuggestions = repoLanguages.filter(
    (skill) => !skills.some((existing) => existing.toLowerCase() === skill.toLowerCase())
  );

  return (
    <div className="w-full max-w-[1130px] mx-auto bg-venom-card border border-venom-border backdrop-blur-md p-4 sm:p-6 rounded-2xl flex flex-col gap-5 text-venom-text transition-colors duration-300 shadow-xl">
      <div className="flex items-center gap-3">
        <span className="shrink-0 w-[30px] h-[30px] text-venom-gold font-medium text-[13px] bg-venom-gold/15 border border-venom-gold/30 rounded-lg flex justify-center items-center">
          B
        </span>
        <div className="flex flex-col min-w-0">
          <h1 className="font-bold text-lg sm:text-[21px] text-venom-text">
            Additional Information
          </h1>
          <h3 className="font-normal text-[12px] text-venom-muted">
            This is the copy your portfolio is written from.
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2 min-w-0">
          <label htmlFor="name-input" className="text-venom-secondary text-left self-start font-semibold text-[13px]">
            Full Name
          </label>
          <div className="flex items-center gap-2 px-4 w-full border border-venom-border bg-venom-input rounded-xl py-3 transition-all duration-300 focus-within:border-venom-gold focus-within:shadow-[0_0_15px_var(--gold-glow)] hover:shadow-[0_0_15px_var(--gold-glow)]">
            <input
              type="text"
              name="name"
              value={intake.name}
              onChange={handleField}
              id="name-input"
              className="w-full min-w-0 bg-transparent outline-none font-normal text-[15px] text-venom-text placeholder:text-venom-muted"
              placeholder="Enter your name"
            />
          </div>
        </div>
        <div className="flex flex-col gap-2 min-w-0">
          <label htmlFor="title-input" className="text-venom-secondary text-left self-start font-semibold text-[13px]">
            Professional title / tagline
          </label>
          <div className="flex items-center gap-2 px-4 w-full border border-venom-border bg-venom-input rounded-xl py-3 transition-all duration-300 focus-within:border-venom-gold focus-within:shadow-[0_0_15px_var(--gold-glow)] hover:shadow-[0_0_15px_var(--gold-glow)]">
            <input
              type="text"
              name="title"
              value={intake.title}
              onChange={handleField}
              id="title-input"
              className="w-full min-w-0 bg-transparent outline-none font-normal text-[15px] text-venom-text placeholder:text-venom-muted"
              placeholder="Full-Stack React & Node.js Engineer"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <label htmlFor="bio-input" className="text-venom-secondary font-semibold text-[13px]">
            Bio / About me
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleGenerateAiCopy()}
              disabled={enriching}
              className="rounded-lg border border-venom-gold/40 bg-venom-gold/15 px-3 py-1 text-xs font-semibold text-venom-gold transition hover:bg-venom-gold hover:text-slate-950 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {enriching ? "Generating..." : "AI Bio & Project Descriptions"}
            </button>
            <span className="text-venom-muted font-medium text-[13px]">
              {bio.length} / {MAX_BIO_LENGTH}
            </span>
          </div>
        </div>
        <textarea
          name="bio"
          id="bio-input"
          value={bio}
          onChange={handleField}
          maxLength={MAX_BIO_LENGTH}
          placeholder="Write or generate a clear bio based on your GitHub projects and languages. You can edit it freely anytime."
          className="w-full min-h-[140px] resize-y bg-venom-input border border-venom-border rounded-2xl outline-none px-4 py-3 text-[15px] text-venom-text placeholder:text-venom-muted transition-all duration-300 focus:border-venom-gold focus:shadow-[0_0_15px_var(--gold-glow)] hover:shadow-[0_0_15px_var(--gold-glow)]"
        ></textarea>
        {enrichNotice && (
          <p className="text-xs text-venom-gold">{enrichNotice}</p>
        )}
      </div>

      {/* Dynamic Work Experience Builder */}
      <div className="flex flex-col gap-3 rounded-2xl border border-venom-border bg-venom-card/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[13px] font-semibold text-venom-text">
              Work Experience (add one or more entries)
            </h3>
            <p className="text-[11px] text-venom-muted">
              Add your roles, companies/organizations, timeline, and description.
            </p>
          </div>
          <span className="rounded-full border border-venom-border bg-venom-input px-2.5 py-1 text-[11px] font-mono text-venom-gold">
            {experiences.length} {experiences.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="exp-role-input" className="text-[11px] text-venom-secondary">
              Role / Job Title
            </label>
            <input
              id="exp-role-input"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Mobile Developer / Backend Intern"
              className="w-full rounded-xl border border-venom-border bg-venom-input px-3 py-2 text-xs text-venom-text outline-none transition focus:border-venom-gold"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="exp-company-input" className="text-[11px] text-venom-secondary">
              Company / Organization
            </label>
            <input
              id="exp-company-input"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Studio / Freelance / Company"
              className="w-full rounded-xl border border-venom-border bg-venom-input px-3 py-2 text-xs text-venom-text outline-none transition focus:border-venom-gold"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="exp-period-input" className="text-[11px] text-venom-secondary">
              Period / Duration
            </label>
            <input
              id="exp-period-input"
              type="text"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="e.g. 2025 – Present"
              className="w-full rounded-xl border border-venom-border bg-venom-input px-3 py-2 text-xs text-venom-text outline-none transition focus:border-venom-gold"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="exp-desc-input" className="text-[11px] text-venom-secondary">
            Description & key impact
          </label>
          <textarea
            id="exp-desc-input"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what you built, owned, or improved in this role..."
            className="w-full resize-y rounded-xl border border-venom-border bg-venom-input px-3 py-2 text-xs text-venom-text outline-none transition focus:border-venom-gold"
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-1">
            <label htmlFor="exp-tags-input" className="text-[11px] text-venom-secondary">
              Tools / Highlights (optional, comma-separated)
            </label>
            <input
              id="exp-tags-input"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="e.g. Flutter, Kotlin, REST APIs"
              className="w-full rounded-xl border border-venom-border bg-venom-input px-3 py-2 text-xs text-venom-text outline-none transition focus:border-venom-gold"
            />
          </div>

          <button
            type="button"
            onClick={handleAddExperience}
            className="sm:self-end rounded-xl bg-venom-gold px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-venom-gold-hover cursor-pointer"
          >
            + Add experience
          </button>
        </div>

        {expError && (
          <p className="text-xs font-medium text-red-400">{expError}</p>
        )}

        {experiences.length > 0 && (
          <div className="mt-1 space-y-2.5">
            {experiences.map((exp) => (
              <div
                key={exp.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-venom-border bg-venom-input p-3 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-venom-text">
                      {exp.role}
                    </span>
                    {exp.company && (
                      <span className="text-xs text-venom-gold">
                        · {exp.company}
                      </span>
                    )}
                    {exp.period && (
                      <span className="text-[11px] font-mono text-venom-muted">
                        ({exp.period})
                      </span>
                    )}
                  </div>
                  {exp.description && (
                    <p className="mt-1 text-xs leading-5 text-venom-secondary">
                      {exp.description}
                    </p>
                  )}
                  {exp.tags && exp.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {exp.tags.map((tag) => (
                        <span
                          key={`${exp.id}-${tag}`}
                          className="rounded-full bg-venom-gold/15 px-2 py-0.5 text-[10px] font-mono text-venom-gold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveExperience(exp.id)}
                  className="self-start rounded-lg border border-venom-border px-2.5 py-1 text-[11px] text-venom-secondary transition hover:border-red-500/40 hover:text-red-400 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 font-['JetBrains_Mono']">
        <h3 className="text-[13px] font-semibold text-venom-text font-['Plus_Jakarta_Sans']">
          Skills & tools (populated from your GitHub repositories; press Enter or comma to add)
        </h3>

        <form
          onSubmit={handleSkillSubmit}
          className="flex min-h-[46px] w-full flex-wrap items-center gap-2 rounded-xl border border-venom-border bg-venom-input px-2.5 py-2"
        >
          {skills.map((skill) => (
            <span
              key={skill}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-venom-gold/30 bg-venom-gold/15 px-2.5 py-1 text-xs text-venom-gold"
            >
              {skill}
              <button
                type="button"
                onClick={() => removeSkill(skill)}
                aria-label={`Remove ${skill}`}
                className="text-venom-secondary hover:text-red-400 transition-colors"
              >
                ×
              </button>
            </span>
          ))}

          <input
            value={newSkill}
            onChange={handleSkillChange}
            onKeyDown={handleSkillKeyDown}
            placeholder={
              repoLanguages.length > 0
                ? "Add another skill or pick a repository language..."
                : "Fetch GitHub or type a skill..."
            }
            className="min-w-[110px] flex-1 bg-transparent px-1 py-1 text-xs text-venom-text outline-none placeholder:text-venom-muted"
          />
        </form>

        {dynamicSuggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-venom-muted">From your repos:</span>

            {dynamicSuggestions.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => addSkill(skill)}
                className="rounded-full border border-dashed border-venom-border px-3 py-1.5 text-xs text-venom-secondary hover:border-venom-gold hover:text-venom-gold transition-colors"
              >
                + {skill}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 font-['Plus_Jakarta_Sans']">
        <h3 className="text-[13px] font-semibold text-venom-text">
          Contact & Social Links
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-3 gap-y-3">
          <div className="flex flex-col gap-2 min-w-0">
            <label htmlFor="email-input" className="text-[11px] text-venom-secondary">
              Email address
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-venom-border bg-venom-input px-3 py-2.5 focus-within:border-venom-gold">
              <FontAwesomeIcon icon={faEnvelope} className="text-venom-gold text-xs" />
              <input id="email-input" name="email" value={intake.email} onChange={handleField} type="email" placeholder="alex@alexchen.dev" className="w-full min-w-0 bg-transparent text-xs text-venom-text outline-none placeholder:text-venom-muted" />
            </div>
          </div>

          <div className="flex flex-col gap-2 min-w-0">
            <label htmlFor="linkedin-input" className="text-[11px] text-venom-secondary">
              LinkedIn profile URL
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-venom-border bg-venom-input px-3 py-2.5 focus-within:border-venom-gold">
              <FontAwesomeIcon icon={faLinkedinIn} className="text-venom-gold text-xs" />
              <input id="linkedin-input" name="linkedin" value={intake.linkedin} onChange={handleField} type="url" placeholder="https://linkedin.com/in/your-profile" className="w-full min-w-0 bg-transparent text-xs text-venom-text outline-none placeholder:text-venom-muted" />
            </div>
          </div>

          <div className="flex flex-col gap-2 min-w-0">
            <label htmlFor="twitter-input" className="text-[11px] text-venom-secondary">
              Twitter / X handle
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-venom-border bg-venom-input px-3 py-2.5 focus-within:border-venom-gold">
              <FontAwesomeIcon icon={faXTwitter} className="text-venom-gold text-xs" />
              <input id="twitter-input" name="twitter" value={intake.twitter} onChange={handleField} type="text" placeholder="@alexchen_dev" className="w-full min-w-0 bg-transparent text-xs text-venom-text outline-none placeholder:text-venom-muted" />
            </div>
          </div>

          <div className="flex flex-col gap-2 min-w-0">
            <label htmlFor="website-input" className="text-[11px] text-venom-secondary">
              Personal blog or website
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-venom-border bg-venom-input px-3 py-2.5 focus-within:border-venom-gold">
              <FontAwesomeIcon icon={faGlobe} className="text-venom-gold text-xs" />
              <input id="website-input" name="website" value={intake.website} onChange={handleField} type="url" placeholder="https://alexchen.dev" className="w-full min-w-0 bg-transparent text-xs text-venom-text outline-none placeholder:text-venom-muted" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}