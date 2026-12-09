import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

const DELAI_D_UN_ECRAN_QUI_PREPARE_UN_DOCUMENT_EN_MS = 10_000;

afterEach(cleanup);

configure({ asyncUtilTimeout: DELAI_D_UN_ECRAN_QUI_PREPARE_UN_DOCUMENT_EN_MS });
