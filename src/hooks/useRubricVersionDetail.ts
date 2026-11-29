"use client";

import { detailErrorMessage } from "@/lib/rubrics/rubricErrors";
import { httpRubricsGateway, type RubricsGateway } from "@/lib/rubrics/rubricsApi";
import { useAsyncResource } from "./useAsyncResource";

/**
 * Isi lengkap satu versi rubrik untuk sidebar detail (SCRUM-389). Kunci permintaannya adalah id versi,
 * jadi berpindah ke versi lain membuang balasan versi sebelumnya yang datang terlambat. Gateway
 * disuntikkan seperti di useRubricVersions, jadi test tidak memakai jaringan.
 */
export function useRubricVersionDetail(versionId: string, gateway: RubricsGateway = httpRubricsGateway) {
  return useAsyncResource(`rubric-version-${versionId}`, () => gateway.getVersion(versionId), detailErrorMessage);
}
