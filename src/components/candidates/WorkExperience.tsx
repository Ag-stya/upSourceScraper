import type { ReactNode } from 'react';
import { Briefcase, Code2, GraduationCap, Languages, UserRound, Target, FileText } from 'lucide-react';

interface Props {
  candidate: any;
  editing?: boolean;
  editForm?: any;
  setEditForm?: (value: any) => void;
}

function hasItems(value: any) {
  return Array.isArray(value) && value.length > 0;
}

function hasObjectValue(value: any) {
  if (!value || typeof value !== 'object') return false;
  return Object.values(value).some((v) => {
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === 'object' && v !== null) return hasObjectValue(v);
    return Boolean(String(v || '').trim());
  });
}

function EmptyLine({ label }: { label: string }) {
  return <p className="text-sm text-ink-400">No {label} captured yet.</p>;
}

function SectionShell({ icon: Icon, title, children }: { icon: any; title: string; children: ReactNode }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-ink-400" />
        <h3 className="text-sm font-semibold text-ink-700">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function KeyValueGrid({ data }: { data: Record<string, any> }) {
  const entries = Object.entries(data || {}).filter(([key, value]) => {
    if (key === 'raw') return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'object' && value !== null) return hasObjectValue(value);
    return Boolean(String(value || '').trim());
  });

  if (entries.length === 0) {
    return data?.raw ? <p className="text-sm text-ink-700 whitespace-pre-wrap">{data.raw}</p> : <EmptyLine label="details" />;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {entries.map(([key, value]) => (
        <div key={key} className="rounded-xl bg-surface-50 border border-surface-100 px-3 py-2">
          <p className="text-xs text-ink-400 capitalize">{key.replace(/([A-Z])/g, ' $1')}</p>
          <p className="text-sm text-ink-800 break-words">
            {typeof value === 'object' ? JSON.stringify(value) : String(value)}
          </p>
        </div>
      ))}
    </div>
  );
}

export default function WorkExperienceSection({ candidate }: Props) {
  const hasWork = hasItems(candidate.workExperience);
  const hasIT = hasItems(candidate.itSkills);
  const hasLanguages = hasItems(candidate.languages);
  const hasEducation = hasItems(candidate.educationHistory);
  const hasPersonal = hasObjectValue(candidate.personalDetails);
  const hasDesired = hasObjectValue(candidate.desiredJobDetails);
  const hasSummary = Boolean(candidate.profileSummary);

  if (!hasWork && !hasIT && !hasLanguages && !hasEducation && !hasPersonal && !hasDesired && !hasSummary) {
    return null;
  }

  return (
    <div className="space-y-4">
      {hasSummary && (
        <SectionShell icon={FileText} title="Profile Summary">
          <p className="text-sm text-ink-700 whitespace-pre-wrap leading-6">{candidate.profileSummary}</p>
        </SectionShell>
      )}

      <SectionShell icon={Briefcase} title="Detailed Work Experience">
        {hasWork ? (
          <div className="space-y-4">
            {candidate.workExperience.map((work: any, index: number) => (
              <div key={`${work.title}-${work.company}-${index}`} className="rounded-2xl border border-surface-100 bg-surface-50 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-ink-800">{work.title || 'Untitled role'}</p>
                    <p className="text-sm text-ink-600">{work.company || 'Company not captured'}</p>
                  </div>
                  {work.isCurrent && <span className="badge badge-green">Current</span>}
                </div>
                {(work.period || work.duration) && (
                  <p className="text-xs text-ink-400 mt-2">
                    {[work.period, work.duration].filter(Boolean).join(' · ')}
                  </p>
                )}
                {Array.isArray(work.description) && work.description.length > 0 && (
                  <ul className="mt-3 space-y-1 list-disc list-inside text-sm text-ink-700">
                    {work.description.slice(0, 8).map((point: string, i: number) => (
                      <li key={i}>{point}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        ) : <EmptyLine label="work experience" />}
      </SectionShell>

      {hasIT && (
        <SectionShell icon={Code2} title="IT Skills / Tool Experience">
          <div className="overflow-hidden rounded-2xl border border-surface-100">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-50 text-left text-xs text-ink-400">
                  <th className="px-3 py-2">Skill</th>
                  <th className="px-3 py-2">Version</th>
                  <th className="px-3 py-2">Last Used</th>
                  <th className="px-3 py-2">Experience</th>
                </tr>
              </thead>
              <tbody>
                {candidate.itSkills.map((skill: any, index: number) => (
                  <tr key={`${skill.skill}-${index}`} className="border-t border-surface-100">
                    <td className="px-3 py-2 text-ink-800 font-medium">{skill.skill || '—'}</td>
                    <td className="px-3 py-2 text-ink-600">{skill.version || '—'}</td>
                    <td className="px-3 py-2 text-ink-600">{skill.lastUsed || '—'}</td>
                    <td className="px-3 py-2 text-ink-600">{skill.experience || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionShell>
      )}

      {hasEducation && (
        <SectionShell icon={GraduationCap} title="Education History">
          <div className="space-y-3">
            {candidate.educationHistory.map((edu: any, index: number) => (
              <div key={`${edu.degree}-${index}`} className="rounded-xl bg-surface-50 border border-surface-100 px-3 py-2">
                <p className="text-sm font-medium text-ink-800">{edu.degree || 'Degree not captured'}</p>
                {(edu.institute || edu.year) && <p className="text-xs text-ink-500">{[edu.institute, edu.year].filter(Boolean).join(' · ')}</p>}
              </div>
            ))}
          </div>
        </SectionShell>
      )}

      {hasLanguages && (
        <SectionShell icon={Languages} title="Languages Known">
          <div className="flex flex-wrap gap-2">
            {candidate.languages.map((lang: any, index: number) => (
              <span key={`${lang.language}-${index}`} className="badge badge-gray">
                {lang.language} {lang.proficiency ? `- ${lang.proficiency}` : ''}
                {(lang.canRead || lang.canWrite || lang.canSpeak) && ` (${[
                  lang.canRead ? 'Read' : '',
                  lang.canWrite ? 'Write' : '',
                  lang.canSpeak ? 'Speak' : '',
                ].filter(Boolean).join(', ')})`}
              </span>
            ))}
          </div>
        </SectionShell>
      )}

      {hasPersonal && (
        <SectionShell icon={UserRound} title="Personal Details">
          <KeyValueGrid data={candidate.personalDetails} />
        </SectionShell>
      )}

      {hasDesired && (
        <SectionShell icon={Target} title="Desired Job Details">
          <KeyValueGrid data={candidate.desiredJobDetails} />
        </SectionShell>
      )}
    </div>
  );
}
