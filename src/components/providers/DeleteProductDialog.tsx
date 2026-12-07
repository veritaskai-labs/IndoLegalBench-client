"use client";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ApiError } from "@/lib/apiClient";
import { useText } from "@/lib/i18n/LocaleProvider";
import { both, fill, messages } from "@/lib/i18n/locale";
import { deleteProduct } from "@/lib/providers/providerApi";
import type { AiProduct } from "@/types/provider";

type Props = {
  product: AiProduct;
  onClose: () => void;
  onDone: () => void;
};

const COPY = messages(both({
  aria: ["Hapus produk AI", "Delete AI product"],
  title: ["Hapus {name}?", "Delete {name}?"],
  body: ["Produk ini akan hilang dari daftar Aktif maupun Nonaktif dan tidak bisa dipilih untuk pengukuran baru. Riwayat pengukuran dan laporan yang sudah memakai produk ini tetap tersimpan.", "This product will disappear from both the Active and Inactive lists and cannot be chosen for a new measurement. Measurement history and reports that already use this product stay stored."],
  pause: ["Kalau hanya ingin berhenti memakainya sementara, pilih Nonaktifkan.", "To stop using it for a while, choose Deactivate."],
  gone: ["Produk ini sudah tidak ada, mungkin sudah dihapus admin lain. Muat ulang halaman untuk melihat daftar terbaru.", "This product is already gone. Another admin may have deleted it. Reload the page to see the current list."],
  failed: ["Produk gagal dihapus. Tunggu sebentar, lalu coba lagi.", "The product could not be deleted. Wait a moment, then try again."],
  deleting: ["Menghapus…", "Deleting…"],
  confirm: ["Hapus produk", "Delete product"],
}));

/** Konfirmasi hapus produk AI (SCRUM-134 #2). Soft delete: riwayat pengukuran tetap ada. */
export function DeleteProductDialog({ product, onClose, onDone }: Readonly<Props>) {
  const copy = useText(COPY);
  return (
    <ConfirmDialog
      ariaLabel={copy.aria}
      title={fill(copy.title, { name: product.name })}
      confirmLabel={copy.confirm}
      busyLabel={copy.deleting}
      destructive
      onConfirm={() => deleteProduct(product.id)}
      errorMessage={(error) => error instanceof ApiError && error.status === 404 ? copy.gone : copy.failed}
      onClose={onClose}
      onDone={onDone}
    >
      <p className="mt-3 text-sm text-slate-600">{copy.body}</p>
      <p className="mt-2 text-sm text-slate-600">{copy.pause}</p>
    </ConfirmDialog>
  );
}
