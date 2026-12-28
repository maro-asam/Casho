import type { Metadata } from "next";
import { sitePageMetadata } from "@/lib/seo/site";
import { metaText } from "@/lib/seo/store-seo";
import { notFound } from "next/navigation";
import { getPublicProgram, getPublishedStory } from "@/lib/sharks/public";
import { acceptingApplications } from "@/lib/sharks/workflow";
import StoryView from "../../_components/sharks/StoryView";

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const story = await getPublishedStory(slug).catch(() => null);
  if (!story) return { title: "Casho Sharks", robots: { index: false } };
  return sitePageMetadata({
    title: `${story.businessName} | Casho Sharks من كاشو`,
    description: metaText(story.summary),
    path: `/sharks/${story.slug}`,
    image: story.coverImageUrl || undefined,
    type: "article",
  });
}

/** Only published, consented stories resolve; everything else is a plain 404. */
export default async function SharksStoryPage({ params }: Props) {
  const { slug } = await params;
  const [story, program] = await Promise.all([getPublishedStory(slug), getPublicProgram()]);
  if (!story) notFound();

  return (
    <div className="al">
      <StoryView story={story} open={acceptingApplications(program)} />
    </div>
  );
}
