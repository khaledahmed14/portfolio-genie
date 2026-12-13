import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import Navbar2 from "../components/NavIntakePage";
import Infocard from "../components/AdditionalInfoCard";
import GithubFetcherCard from "../components/GithubFetcherCard";
import { useIntake } from "../context/IntakeContext";
import { useGithubFor } from "../context/GithubDataContext";
import { parseCvPdf } from "../services/portfolioService";
import type { Repository } from "../types/portfolio";

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 500 * 1024;
const MAX_CV_BYTES = 5 * 1024 * 1024;

function extractRepoLanguages(repositories: Repository[]): string[] {
  const seen = new Set<string>();
  const languages: string[] = [];

  for (const repo of repositories) {
    const lang = (repo.language || "").trim();
    if (!lang || lang.toLowerCase() === "unknown") continue;
    const key = lang.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    languages.push(lang);
  }

  return languages;
}

export default function IntakePage() {
  const navigate = useNavigate();
  const { intake, updateField, setSkills, setExperiences } = useIntake();
  const gh = useGithubFor(intake.profileUrl);
  const [photoError, setPhotoError] = useState<string>("");
  const [cvFileName, setCvFileName] = useState<string>("");
  const [cvParsing, setCvParsing] = useState<boolean>(false);
  const [cvStatus, setCvStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const lastAppliedGithubKeyRef = useRef<string>("");
  const lastAppliedSkillsKeyRef = useRef<string>("");

  useEffect(() => {
    if (!gh.loaded || !intake.profileUrl.trim()) return;
    const syncKey = `${intake.profileUrl.trim().toLowerCase()}|${gh.name}|${gh.avatarUrl}`;
    if (lastAppliedGithubKeyRef.current === syncKey) return;
    lastAppliedGithubKeyRef.current = syncKey;

    if (gh.name.trim()) {
      updateField("name", gh.name.trim());
    }
    if (gh.avatarUrl.trim()) {
      updateField("avatarUrl", gh.avatarUrl.trim());
    }
  }, [gh.loaded, gh.name, gh.avatarUrl, intake.profileUrl, updateField]);

  useEffect(() => {
    if (!gh.loaded || !intake.profileUrl.trim()) return;
    const repoLanguages = extractRepoLanguages(gh.repositories);
    if (repoLanguages.length === 0) return;

    const skillsSyncKey = `${intake.profileUrl.trim().toLowerCase()}|${repoLanguages.join(",")}`;
    if (lastAppliedSkillsKeyRef.current === skillsSyncKey) return;
    lastAppliedSkillsKeyRef.current = skillsSyncKey;

    setSkills((prev) => {
      const existing = new Set(prev.map((s) => s.toLowerCase()));
      const additions = repoLanguages.filter((lang) => !existing.has(lang.toLowerCase()));
      return additions.length > 0 ? [...prev, ...additions] : prev;
    });
  }, [gh.loaded, gh.repositories, intake.profileUrl, setSkills]);

  const activePhoto = intake.avatarUrl || (gh.loaded ? gh.avatarUrl : "");

  const handleAvatarUpload = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setPhotoError("");

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setPhotoError("Please select a PNG, JPG, WEBP, or GIF image.");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setPhotoError("Image size must be 500 KB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        lastAppliedGithubKeyRef.current = "custom-upload";
        updateField("avatarUrl", reader.result);
      }
    };
    reader.onerror = () => {
      setPhotoError("Could not read the selected image.");
    };
    reader.readAsDataURL(file);
  };

  const handleCvUpload = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setCvStatus(null);

    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setCvStatus({ type: "error", text: "Please upload a PDF file (.pdf)." });
      return;
    }

    if (file.size > MAX_CV_BYTES) {
      setCvStatus({ type: "error", text: "CV PDF size must be 5 MB or smaller." });
      return;
    }

    setCvFileName(file.name);
    setCvParsing(true);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result !== "string") {
          throw new Error("Could not read PDF file.");
        }
        const extracted = await parseCvPdf(reader.result);

        if (extracted.name && !intake.name.trim()) {
          updateField("name", extracted.name);
        }
        if (extracted.title && !intake.title.trim()) {
          updateField("title", extracted.title);
        }
        if (extracted.bio && !intake.bio.trim()) {
          updateField("bio", extracted.bio.slice(0, 450));
        }
        if (extracted.email && !intake.email.trim()) {
          updateField("email", extracted.email);
        }
        if (extracted.linkedin && !intake.linkedin.trim()) {
          updateField("linkedin", extracted.linkedin);
        }
        if (extracted.twitter && !intake.twitter.trim()) {
          updateField("twitter", extracted.twitter);
        }
        if (extracted.website && !intake.website.trim()) {
          updateField("website", extracted.website);
        }

        if (Array.isArray(extracted.skills) && extracted.skills.length > 0) {
          setSkills((prev) => {
            const existing = new Set(prev.map((s) => s.toLowerCase()));
            const additions = extracted.skills.filter(
              (sk) => !existing.has(sk.toLowerCase())
            );
            return additions.length > 0 ? [...prev, ...additions] : prev;
          });
        }

        if (Array.isArray(extracted.experiences) && extracted.experiences.length > 0) {
          setExperiences((prev) => {
            const existingKeys = new Set(
              prev.map(
                (item) =>
                  `${item.role.toLowerCase()}|${item.company.toLowerCase()}|${item.period.toLowerCase()}`
              )
            );
            const additions = extracted.experiences.filter((item) => {
              const key = `${item.role.toLowerCase()}|${item.company.toLowerCase()}|${item.period.toLowerCase()}`;
              return !existingKeys.has(key);
            });
            return additions.length > 0 ? [...prev, ...additions] : prev;
          });
        }

        setCvStatus({
          type: "success",
          text: `Extracted details from "${file.name}". Review and edit any field below before continuing.`,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Could not extract details from this PDF. You can still fill fields manually.";
        setCvStatus({ type: "error", text: message });
      } finally {
        setCvParsing(false);
      }
    };

    reader.onerror = () => {
      setCvParsing(false);
      setCvStatus({ type: "error", text: "Could not read the selected PDF file." });
    };

    reader.readAsDataURL(file);
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 transition-colors duration-300">
      <Navbar2 />

      <div>
        <GithubFetcherCard />
      </div>

      {/* Optional CV (PDF) Auto-Fill */}
      <section className="rounded-2xl border border-venom-border bg-venom-card/60 p-4 sm:p-5 backdrop-blur-md transition-colors duration-300 shadow-lg">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="cv-pdf-upload"
              className="text-[13px] font-semibold text-venom-text"
            >
              Upload CV (PDF){" "}
              <span className="font-normal text-venom-muted">
                (optional · max 5 MB · auto-fills available fields via AI)
              </span>
            </label>
            {cvFileName && (
              <span className="rounded-full border border-venom-border bg-venom-input px-2.5 py-0.5 text-[11px] font-mono text-venom-gold">
                {cvFileName}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-venom-border bg-venom-input px-4 py-3">
            <input
              id="cv-pdf-upload"
              type="file"
              accept="application/pdf,.pdf"
              disabled={cvParsing}
              onChange={handleCvUpload}
              className="min-w-0 flex-1 text-xs text-venom-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-venom-gold file:px-3 py-1.5 file:text-xs file:font-semibold file:text-slate-950 hover:file:bg-venom-gold-hover disabled:opacity-50 cursor-pointer"
            />
            {cvParsing && (
              <span className="text-xs font-medium text-venom-gold">
                Extracting CV data...
              </span>
            )}
          </div>

          {cvStatus && (
            <p
              className={`text-xs font-medium ${
                cvStatus.type === "success" ? "text-venom-gold" : "text-red-400"
              }`}
            >
              {cvStatus.text}
            </p>
          )}
        </div>
      </section>

      <div>
        <Infocard />
      </div>

      <section className="rounded-2xl border border-venom-border bg-venom-card/60 p-4 sm:p-5 backdrop-blur-md transition-colors duration-300">
        <div className="flex flex-col gap-2">
          <label
            htmlFor="avatar-upload"
            className="text-[13px] font-semibold text-venom-text"
          >
            Profile Photo{" "}
            <span className="font-normal text-venom-muted">
              (optional · max 500 KB)
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-venom-border bg-venom-input px-4 py-3">
            {activePhoto ? (
              <img
                src={activePhoto}
                alt="Selected profile preview"
                className="h-12 w-12 shrink-0 rounded-full border border-venom-border object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-venom-gold/15 font-mono text-xs font-bold text-venom-gold">
                IMG
              </div>
            )}

            <input
              id="avatar-upload"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleAvatarUpload}
              className="min-w-0 flex-1 text-xs text-venom-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-venom-gold file:px-3 py-1.5 file:text-xs file:font-semibold file:text-slate-950 hover:file:bg-venom-gold-hover cursor-pointer"
            />

            {activePhoto && (
              <button
                type="button"
                onClick={() => {
                  setPhotoError("");
                  lastAppliedGithubKeyRef.current = "cleared";
                  updateField("avatarUrl", "");
                }}
                className="rounded-lg border border-venom-border px-3 py-1.5 text-xs font-medium text-venom-secondary transition hover:border-red-500/40 hover:text-red-400 cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>

          {photoError && (
            <p className="text-xs font-medium text-red-400">{photoError}</p>
          )}
        </div>
      </section>

      <div className="mt-4 flex flex-col items-center justify-between gap-4 border-t border-venom-border pt-6 sm:flex-row">
        <p className="text-xs text-venom-muted">
          Section C &middot; Next, you choose which sections appear and in what
          order.
        </p>

        <button
          type="button"
          onClick={() => navigate("/customize")}
          className="flex items-center justify-center gap-2 rounded-xl bg-venom-gold px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/30 transition-all hover:bg-venom-gold-hover hover:shadow-[0_0_25px_var(--gold-glow)] active:scale-95"
        >
          <span>Proceed to Portfolio Customization</span>
          <span className="text-3xl leading-none">&rarr;</span>
        </button>
      </div>
    </div>
  );
}