"use client";

import { useRouter } from "next/navigation";

import { RubricVersionForm } from "@/components/rubrics/RubricVersionForm";
import { useToast } from "@/components/ui/Toast";
import { useRubricVersions } from "@/hooks/useRubricVersions";
import { nextVersionNo } from "@/lib/rubrics/rubricVersion";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";

const LIST = "/admin/rubrics";

const COPY = messages(
  both({ created: ["Versi {n} berhasil dibuat.", "Version {n} was created."] }),
);

/**
 * Buat versi baru rubrik (SCRUM-375 B), halaman sendiri seperti prototipe. Daftar versi hanya dibaca
 * untuk judul "Akan disimpan sebagai Versi N"; bila gagal dimuat, form tetap bisa dipakai tanpa nomor.
 * Setelah tersimpan Admin kembali ke daftar, dan pesannya memakai nomor dari jawaban server.
 */
export default function NewRubricVersionPage() {
  const copy = useText(COPY);
  const router = useRouter();
  const { showToast } = useToast();
  const versions = useRubricVersions();

  return (
    <RubricVersionForm
      nextVersionNo={versions.status === "ready" ? nextVersionNo(versions.data) : null}
      onCreated={(created) => {
        showToast(fill(copy.created, { n: created.version_no }));
        router.push(LIST);
      }}
      onCancel={() => router.push(LIST)}
    />
  );
}
