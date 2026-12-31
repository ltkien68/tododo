"use client";

import { useId, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { prepareImageUpload } from "@/app/gym-admin-actions";
import { Figure } from "@/components/gym/exercise-media";
import { Button, buttonVariants } from "@/components/ui/button";

const MAX_BYTES = 10 * 1024 * 1024; // mức tối đa mỗi ảnh của gói Cloudinary miễn phí

async function upload(exerciseId: string, file: File) {
  const { url, fields, publicId } = await prepareImageUpload(exerciseId);
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.append(name, value);
  body.append("file", file);
  const response = await fetch(url, { method: "POST", body });
  if (!response.ok) throw new Error(`Cloudinary trả về ${response.status}`);
  return publicId;
}

type Props = { exerciseId: string; image: string | null; label: string; onChange: (image: string | null) => void; onBusy: (busy: boolean) => void };

export function ImageField({ exerciseId, image, label, onChange, onBusy }: Props) {
  const inputId = useId();
  const [isUploading, setUploading] = useState(false);

  const pick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_BYTES) return void toast.error("Ảnh lớn hơn 10 MB");
    setUploading(true);
    onBusy(true);
    try {
      onChange(await upload(exerciseId, file));
    } catch (error) {
      console.error(error);
      toast.error("Không tải được ảnh. Kiểm tra CLOUDINARY_URL rồi thử lại");
    } finally {
      setUploading(false);
      onBusy(false);
    }
  };

  return (
    <div className="grid w-32 shrink-0 content-start gap-1">
      <Figure image={image} label={label} alt={label} />
      <div className="flex gap-1">
        <input id={inputId} type="file" accept="image/*" className="peer sr-only" disabled={isUploading} onChange={pick} />
        <label htmlFor={inputId} className={buttonVariants({ variant: "outline", size: "sm", className: "flex-1 cursor-pointer peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50" })}>
          <ImagePlus />
          {isUploading ? "Đang tải" : "Chọn ảnh"}
        </label>
        {image && (
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Xóa ${label.toLowerCase()}`} onClick={() => onChange(null)}>
            <Trash2 />
          </Button>
        )}
      </div>
    </div>
  );
}
