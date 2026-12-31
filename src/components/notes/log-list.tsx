"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bug, Check, Plus, Search } from "lucide-react";
import { PageIcon } from "@/components/notes/page-icon";
import { Chip } from "@/components/notes/table-options";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { bugLog, filterLogs, tagPalette, toLogs } from "@/lib/bug-log";
import { usePages } from "@/lib/pages-store";

export function LogList() {
  const { pages, create, setBlocks } = usePages();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [chosenTags, setChosenTags] = useState<string[]>([]);

  const logs = toLogs(pages);
  const palette = tagPalette(logs);
  const allTags = palette.options!.map((option) => option.name);
  // Tag vừa bị xóa khỏi mọi log thì không được tiếp tục lọc ngầm
  const selectedTags = chosenTags.filter((tag) => allTags.includes(tag));
  const found = filterLogs(logs, query, selectedTags);

  const createLog = () => {
    const page = create(null);
    setBlocks(page.id, bugLog());
    router.push(`/ghi-chu/${page.id}`);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Log lỗi</h1>
        <Button className="h-9 gap-1.5 px-3" onClick={createLog}>
          <Plus data-icon="inline-start" /> Log mới
        </Button>
      </div>

      {logs.length === 0 ? (
        <Empty className="mt-10">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Bug />
            </EmptyMedia>
            <EmptyTitle>Chưa có log nào</EmptyTitle>
            <EmptyDescription>Bấm &quot;Log mới&quot;, hoặc gõ &quot;Tags:&quot; vào ghi chú đã viết.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="relative mt-6">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm theo tiêu đề hoặc tag" aria-label="Tìm log lỗi" autoComplete="off" className="h-10 pl-9" />
          </div>
          {allTags.length > 0 && (
            <ToggleGroup multiple variant="outline" size="sm" value={selectedTags} onValueChange={setChosenTags} aria-label="Lọc theo tag" className="mt-3 w-full flex-wrap">
              {allTags.map((tag) => (
                <ToggleGroupItem key={tag} value={tag}>
                  {selectedTags.includes(tag) && <Check data-icon="inline-start" />}
                  <Chip col={palette} name={tag} />
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          <ul className="mt-4 flex flex-col divide-y border-y">
            {found.map(({ page, tags }) => (
              <li key={page.id}>
                <Link href={`/ghi-chu/${page.id}`} prefetch className="flex items-start gap-3 px-2 py-3 outline-none transition-colors hover:bg-muted focus-visible:bg-muted">
                  <PageIcon icon={page.icon} className="mt-0.5 size-[18px] shrink-0" />
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="font-medium">{page.title || "Chưa đặt tên"}</span>
                    {tags.length > 0 && (
                      <span className="flex flex-wrap gap-1">
                        {tags.map((tag) => <Chip key={tag} col={palette} name={tag} />)}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {found.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Không có log nào khớp.</p>}
        </>
      )}
    </div>
  );
}
