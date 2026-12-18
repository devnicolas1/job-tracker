import type { Metadata } from 'next';

import { getServices } from '@/core/container';
import { PROFILE_SECTIONS } from '@/core/profile/schemas';
import { SectionEditor } from '@/features/profile/components/section-editor';
import { SingletonForm } from '@/features/profile/components/singleton-form';
import { sectionDescriptors } from '@/features/profile/descriptors';
import { PageHeader } from '@/ui/page-header';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage() {
  const profile = getServices().profiles.getProfile();

  const anchors = [
    { id: 'basics', label: 'Basics', count: undefined },
    { id: 'preferences', label: 'Job preferences', count: undefined },
    ...PROFILE_SECTIONS.map((section) => ({
      id: section,
      label: sectionDescriptors[section].title,
      count: profile.entries[section].length,
    })),
  ];

  return (
    <>
      <PageHeader
        title="Profile"
        description="Everything about your career, in one place. It is the only source of facts the agent may put on a résumé: the more complete it is, the better the matches."
      />
      <div className="grid gap-8 xl:grid-cols-[11rem_minmax(0,1fr)]">
        {/* Below xl: a sticky row of section chips; from xl: a sticky column beside the forms. */}
        <nav
          aria-label="Profile sections"
          className="sticky top-14 z-10 -mx-4 bg-canvas/95 px-4 py-2 backdrop-blur md:top-0 xl:static xl:mx-0 xl:bg-transparent xl:p-0 xl:backdrop-blur-none"
        >
          <ul className="flex [scrollbar-width:none] gap-1 overflow-x-auto text-sm xl:sticky xl:top-10 xl:flex-col xl:gap-0.5 xl:overflow-visible">
            {anchors.map((anchor) => (
              <li key={anchor.id}>
                <a
                  href={`#${anchor.id}`}
                  className="flex shrink-0 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 whitespace-nowrap text-muted hover:bg-surface-muted hover:text-text"
                >
                  {anchor.label}
                  {anchor.count !== undefined && (
                    <span className="text-xs text-subtle tabular-nums">{anchor.count}</span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-6">
          <SingletonForm kind="basics" values={profile.basics} />
          <SingletonForm kind="preferences" values={profile.preferences} />
          {PROFILE_SECTIONS.map((section) => (
            <SectionEditor key={section} section={section} entries={profile.entries[section]} />
          ))}
        </div>
      </div>
    </>
  );
}
