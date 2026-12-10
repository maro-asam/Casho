"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { deleteBlogPostAction } from "@/actions/blog/blog.actions";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ActionButton } from "../../_components/action-button";
import { tr, tdir } from "@/lib/i18n/dashboard";

type BlogActionsProps = { blog: { id: string; slug: string; title: string; published: boolean } };

/** Row actions: edit / view live / delete (confirmed). */
const BlogActions = ({ blog }: BlogActionsProps) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="relative z-10 flex items-center justify-end gap-1">
      <Button asChild variant="ghost" size="icon-sm" aria-label={tr("تعديل {0}", blog.title)}>
        <Link href={`/admin/blog/${blog.slug}/edit`}>
          <Pencil className="size-4" />
        </Link>
      </Button>
      <DropdownMenu dir={tdir()} modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={tr("إجراءات أكتر")}>
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {blog.published && (
            <>
              <DropdownMenuItem asChild>
                <a href={`${process.env.NEXT_PUBLIC_APP_URL || "https://casho.store"}/blog/${blog.slug}`} target="_blank" rel="noreferrer">
                  <ExternalLink />
                  {tr("شوفه على المدونة")}
                </a>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
            <Trash2 />
            {tr("حذف")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ActionButton
        action={deleteBlogPostAction.bind(null, blog.id)}
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        confirm={{ title: tr("تحذف المقال؟"), description: tr("«{0}» هيتحذف نهائيًا من المدونة ومينفعش ترجّعه.", blog.title), confirmLabel: tr("احذف"), destructive: true }}
      >
        {tr("حذف")}
      </ActionButton>
    </div>
  );
};

export default BlogActions;
