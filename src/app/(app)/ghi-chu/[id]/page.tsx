import { PageView } from "@/components/notes/page-view";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PageView id={id} />;
}
